import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, digitarData, entrar, irPara, novoId } from '../apoio';
import { tokenDaDonaPronta } from '../massa-do-acerto';

// Cadastros e ajustes do dia a dia, feitos na tela e conferidos na API: representante, cliente dele, semana e o ajuste
// de estoque pela ficha da peça.
test.describe.configure({ mode: 'serial' });

const marca = Date.now().toString(36);
const REPRESENTANTE = `Representante Cadastro ${marca}`;
const CLIENTE = `Cliente Cadastro ${marca}`;
const SEMANA = 2900;
const PECA = { nome: `Brinco Ajuste ${marca}`, codigo: `AJ-${marca}` };
/** um quadrado de 8 x 8 pontos: serve de foto do cliente e do documento. */
const FOTO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4scABK2IYWhIAjS9qAalxjpsAAAAASUVORK5CYII=',
  'base64',
);

let app: ElectronApplication;
let janela: Page;
let token: string;
let pecaId: string;

test.beforeAll(async () => {
  // Antes de abrir: rodando só este arquivo, é aqui que a senha temporária da dona é trocada.
  token = await tokenDaDonaPronta();
  ({ app, janela } = await abrirOApp());
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
  const categoria = await chamarApi<{ id: string }>('POST', '/api/dona/categorias', token, {
    id: novoId(),
    nome: `Categoria Ajuste ${marca}`,
  });
  pecaId = (
    await chamarApi<{ id: string }>('POST', '/api/dona/produtos', token, {
      id: novoId(),
      nome: PECA.nome,
      categoriaId: categoria.id,
      precoVenda: '40.00',
      precoCusto: '10.00',
      codigos: [{ codigo: PECA.codigo, tipo: 'LOJA', principal: true }],
    })
  ).id;
  await chamarApi('POST', '/api/dona/estoque/movimentacoes', token, {
    id: novoId(),
    produtoId: pecaId,
    tipo: 'ENTRADA',
    quantidade: 7,
    motivo: 'Entrada do teste',
  });
});

test.afterAll(async () => {
  await app?.close();
});

const naApi = async <T>(caminho: string) =>
  (await chamarApi<{ itens: T[] }>('GET', caminho, token)).itens;

test('cadastrar um representante', async () => {
  await irPara(janela, 'pessoas/vendedores');
  await janela.getByRole('button', { name: 'Novo representante' }).click();
  await janela.getByLabel('Nome do representante').fill(REPRESENTANTE);
  await janela.getByLabel('Sem limite').check();
  await janela.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(
    janela.getByText(`${REPRESENTANTE} foi cadastrado.`, { exact: false }),
  ).toBeVisible();

  const achados = await naApi<{ nome: string; semLimite: boolean }>(
    `/api/dona/vendedores?busca=${encodeURIComponent(REPRESENTANTE)}`,
  );
  expect(achados.map((v) => [v.nome, v.semLimite])).toEqual([[REPRESENTANTE, true]]);
});

test('cadastrar um cliente do representante, com as três fotos', async () => {
  const foto = join(tmpdir(), `corona-e2e-foto-${marca}.png`);
  writeFileSync(foto, FOTO);
  await irPara(janela, 'consignado/clientes');
  await janela.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await janela.getByLabel('Representante *').selectOption({ label: REPRESENTANTE });
  for (const [rotulo, valor] of [
    ['Nome completo *', CLIENTE],
    ['Telefone ou WhatsApp *', '11 90000-0000'],
    ['Rua *', 'Rua do Teste'],
    ['Número *', '10'],
    ['Bairro *', 'Centro'],
    ['Cidade *', 'Cidade do Teste'],
    ['Estado *', 'PR'],
  ] as const) {
    await janela.getByLabel(rotulo, { exact: true }).fill(valor);
  }
  for (const rotulo of [
    'Foto do cliente *',
    'Foto do documento (frente) *',
    'Foto do documento (verso) *',
  ]) {
    await janela.getByLabel(rotulo, { exact: true }).setInputFiles(foto);
  }
  await expect(janela.getByText('Foto escolhida.')).toHaveCount(3);
  await janela.getByRole('button', { name: 'Salvar o cliente' }).click();
  await expect(janela.getByText('Cliente cadastrado.', { exact: false })).toBeVisible();

  const achados = await naApi<{ nome: string; vendedor?: string }>(
    `/api/dona/clientes?busca=${encodeURIComponent(CLIENTE)}`,
  );
  expect(achados.map((c) => c.nome)).toEqual([CLIENTE]);
});

test('cadastrar uma semana digitando as datas tecla a tecla', async () => {
  await irPara(janela, 'cadastros/semanas');
  await janela.getByRole('button', { name: 'Nova semana' }).click();
  await janela.getByLabel('Número da semana').fill(String(SEMANA));
  await digitarData(janela, janela.getByLabel('Primeiro dia'), '2450-01-07');
  await digitarData(janela, janela.getByLabel('Último dia'), '2450-01-13');
  await janela.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(janela.getByRole('cell', { name: String(SEMANA), exact: true })).toBeVisible();

  const semanas = await naApi<{ numero: number; inicio: string; fim: string; situacao: string }>(
    '/api/dona/semanas?tamanho=100',
  );
  expect(semanas.filter((s) => s.numero === SEMANA)).toMatchObject([
    { inicio: '2450-01-07', fim: '2450-01-13', situacao: 'ABERTA' },
  ]);
});

test('ajustar o estoque pela ficha da peça: contando e pela diferença', async () => {
  const saldo = async () =>
    (await chamarApi<{ saldo: number }>('GET', `/api/dona/estoque/produtos/${pecaId}`, token))
      .saldo;
  await irPara(janela, 'estoque/posicao');
  await janela.getByLabel('Nome, referência ou código').fill(PECA.codigo);
  await janela.getByRole('button', { name: 'Buscar', exact: true }).click();
  await janela.getByRole('button', { name: `Abrir ${PECA.nome}` }).click();
  await expect(janela.getByRole('heading', { name: PECA.nome })).toBeVisible();

  await janela.getByRole('button', { name: 'Ajustar o estoque' }).click();
  const dialogo = janela.getByRole('dialog');
  await dialogo.getByLabel('Quantas peças você contou?').fill('4');
  await dialogo.getByLabel('Motivo do ajuste').fill('Contei na prateleira');
  await dialogo.getByRole('button', { name: 'Ajustar o estoque' }).click();
  await expect(janela.getByText('Pronto. O estoque desta peça foi atualizado.')).toBeVisible();
  await expect(janela.getByRole('definition').filter({ hasText: /^4 peças$/ })).toBeVisible();
  expect(await saldo()).toBe(4);

  await janela.getByRole('button', { name: 'Ajustar o estoque' }).click();
  await dialogo.getByLabel('Quero dizer a diferença').check();
  await dialogo.getByLabel('Diferença (3 para mais, -3 para menos)').fill('-3');
  await dialogo.getByLabel('Motivo do ajuste').fill('Três estavam com defeito');
  await dialogo.getByRole('button', { name: 'Ajustar o estoque' }).click();
  await expect(janela.getByRole('definition').filter({ hasText: /^1 peça$/ })).toBeVisible();
  expect(await saldo()).toBe(1);
});
