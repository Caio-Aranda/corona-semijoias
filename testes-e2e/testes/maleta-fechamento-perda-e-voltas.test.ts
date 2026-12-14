import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { DONA, REPRESENTANTE } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara } from '../apoio';
import {
  abrirOVendas,
  comecarASemana,
  entrarComoRepresentante,
  indicadorDeEnvio,
  lerCodigo,
  type VendasAberto,
} from '../apoio-do-vendas';
import { conferirEmEspanhol } from '../conferencias';
import { criarMassaDoVendas, notasNaDona, type MassaDoVendas } from '../massa-do-vendas';
import { RedeDoVendas } from '../rede-do-vendas';

// Fechamento com "Perda da loja", o pagamento da cobrança (e desfazer) e as peças que voltam depois da maleta fechada,
// com os dois programas: a representante faz o pedido e o acerto no Corona Vendas, a dona fecha no Corona Gestão.
//
// Contas (à mão): saem 5 colares (R$ 100,00) e 5 pulseiras (R$ 60,00) de 10 de cada: a loja fica com 5 de cada. A cliente
// leva 2 colares. Voltam na maleta 2 colares (a maleta devia ter 3: falta 1, perda da loja) e 4 pulseiras (falta 1,
// cobrada: R$ 60,00). Fechada a maleta, a loja tem 7 colares e 9 pulseiras. Depois a cliente devolve 1 colar: loja 8.
test.describe.configure({ mode: 'serial' });

const SEMANA = 66;
const MOTIVO = 'Sumiu na feira';

let m: MassaDoVendas;
let gestao: ElectronApplication;
let dona: Page;
let vendas: VendasAberto;
let rede: RedeDoVendas;
let codigoDaNota: string;
let saldoAntes: number;

async function estoque(produtoId: string): Promise<{ loja: number; emMaletas: number }> {
  const f = await chamarApi<{ saldo: number; emMaletas: number }>(
    'GET',
    `/api/dona/estoque/produtos/${produtoId}`,
    m.token,
  );
  return { loja: f.saldo, emMaletas: f.emMaletas };
}

const caixa = async () =>
  Number((await chamarApi<{ saldo: number }>('GET', '/api/dona/caixa/saldo', m.token)).saldo);

interface Leitura {
  pecas: { produtoId: string; comClientes: number; paraLerDepois: number }[];
  pendencias: {
    decisao: string;
    quantidade: number;
    valor: number;
    motivo: string | null;
    pago: number;
    faltaPagar: number;
  }[];
  cobranca: { nestaMaleta: number; pagoNestaMaleta: number; faltaPagarNestaMaleta: number };
}

const lerFechamento = () =>
  chamarApi<Leitura>('GET', `/api/maletas/${m.maletaId}/fechamento`, m.token);

/** [pago, falta] da cobrança desta maleta, como o servidor diz. */
async function cobranca(): Promise<[number, number]> {
  const c = (await lerFechamento()).cobranca;
  return [Number(c.pagoNestaMaleta), Number(c.faltaPagarNestaMaleta)];
}

async function abrirOFechamento(): Promise<void> {
  await irPara(dona, 'maletas/montar');
  await irPara(dona, 'maletas/fechamento');
  await dona.getByLabel('Maleta que voltou').selectOption(m.maletaId);
  await dona.getByRole('button', { name: 'Abrir o fechamento' }).click();
}

/** A mesma tela nos dois idiomas, com os nomes em espanhol (trocar de idioma recarrega o Corona Gestão). */
async function reabrirOFechamento(): Promise<void> {
  await irPara(dona, 'maletas/montar');
  await irPara(dona, 'maletas/fechamento');
  await dona.locator('select').first().selectOption(m.maletaId);
  await dona.getByRole('button', { name: /^(Abrir o fechamento|Abrir el cierre)$/ }).click();
}

const conferirADona = (onde: string) =>
  conferirEmEspanhol(
    dona,
    'gestao',
    onde,
    [m.nomeDoColar, m.nomeDaPulseira, m.nomeDaRepresentante, m.nomeDaCliente, MOTIVO],
    reabrirOFechamento,
  );

async function ler(codigo: string): Promise<void> {
  const campo = dona.getByLabel('Código da peça ou nome');
  await campo.fill(codigo);
  await campo.press('Enter');
}

test.beforeAll(async () => {
  rede = await RedeDoVendas.ligar();
  m = await criarMassaDoVendas('Perda');
  vendas = await abrirOVendas();
  await entrarComoRepresentante(vendas.janela, m.login, m.senhaTemporaria, REPRESENTANTE.senhaNova);
  await comecarASemana(vendas.janela, SEMANA);
  const aberto = await abrirOApp();
  gestao = aberto.app;
  dona = aberto.janela;
  await entrar(dona, DONA.senhaNova);
  await expect(botaoDaConta(dona)).toBeVisible();
});

test.afterAll(async () => {
  await gestao?.close();
  await vendas?.app.close();
  await rede?.desligar();
});

test('a representante entrega 2 colares à cliente e o pedido chega ao servidor', async () => {
  const { janela } = vendas;
  await janela.getByRole('button', { name: 'Novo Pedido' }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await janela.getByLabel('Maleta', { exact: true }).selectOption({ index: 1 });
  for (const vez of [1, 2]) {
    await lerCodigo(janela, 'Ler o código da peça', m.codigoDoColar);
    await expect(janela.getByText(`Total de itens: ${vez}`, { exact: false })).toBeVisible();
  }
  await janela.getByRole('button', { name: 'Finalizar pedido' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(janela.getByText(/Pedido 0000066-01 finalizado/)).toBeVisible();
  await expect(indicadorDeEnvio(janela)).toContainText('Tudo enviado', { timeout: 30_000 });
  await expect.poll(async () => (await notasNaDona(m)).map((n) => n.itensDx)).toEqual([2]);
  codigoDaNota = (await notasNaDona(m))[0]?.numero ?? '';
});

test('fechar com perda da loja: pede o motivo e não cobra a representante por ela', async () => {
  await abrirOFechamento();
  await dona.getByRole('button', { name: 'Começar o fechamento' }).click();
  const falta = (nome: string, n: number) =>
    dona.getByRole('listitem').filter({ hasText: `${nome}: ${n === 1 ? '1 peça' : `${n} peças`}` });
  await expect(falta(m.nomeDoColar, 3)).toBeVisible();
  await ler(m.codigoDoColar);
  await expect(falta(m.nomeDoColar, 2)).toBeVisible();
  await ler(m.codigoDoColar);
  await expect(falta(m.nomeDoColar, 1)).toBeVisible();
  for (const resta of [4, 3, 2, 1]) {
    await ler(m.codigoDaPulseira);
    await expect(falta(m.nomeDaPulseira, resta)).toBeVisible();
  }

  const escolhas = dona.getByRole('radio', { name: 'Perda da loja' });
  await expect(escolhas).toHaveCount(2);
  // As duas faltas, na ordem da tela: uma é do colar e outra da pulseira.
  const grupo = (nome: string) => dona.getByRole('radiogroup', { name: `${nome}: falta 1 peça` });
  await grupo(m.nomeDoColar).getByRole('radio', { name: 'Perda da loja' }).check();
  await grupo(m.nomeDaPulseira).getByRole('radio', { name: 'Cobrar do representante' }).check();
  await dona.getByRole('button', { name: 'Concluir o fechamento' }).click();
  await expect(dona.getByText('Diga o motivo da perda da loja.')).toBeVisible();
  await expect(dona.getByRole('dialog')).toBeHidden();
  expect(await estoque(m.colarId)).toMatchObject({ loja: 5 });

  await grupo(m.nomeDoColar).getByLabel('Motivo da perda').fill(MOTIVO);
  await dona.getByRole('button', { name: 'Concluir o fechamento' }).click();
  await dona.getByRole('dialog').getByRole('button', { name: 'Concluir', exact: true }).click();
  await expect(dona.getByText(/Fechamento concluído/).first()).toBeVisible();
  await expect(
    dona.getByText(`A cobrar de ${m.nomeDaRepresentante} nesta maleta: R$ 60,00.`, {
      exact: false,
    }),
  ).toBeVisible();

  const leitura = await lerFechamento();
  const porDecisao = leitura.pendencias
    .map((p) => [p.decisao, p.quantidade, Number(p.valor), p.motivo ?? ''])
    .sort();
  expect(porDecisao).toEqual([
    ['COBRAR_DO_REPRESENTANTE', 1, 60, ''],
    ['PERDA_DA_LOJA', 1, 100, MOTIVO],
  ]);
  expect(await cobranca()).toEqual([0, 60]);
  expect((await estoque(m.colarId)).loja).toBe(7);
  expect(await estoque(m.pulseiraId)).toEqual({ loja: 9, emMaletas: 0 });
  await conferirADona('fechamento-concluido');
});

test('pagar parte da cobrança entra no caixa; desfazer tira e volta a faltar', async () => {
  saldoAntes = await caixa();
  await abrirOFechamento();
  await dona.getByRole('button', { name: /^Registrar pagamento de / }).click();
  await dona.getByLabel('Valor pago').fill('40,00');
  await dona.getByLabel('Como pagou').selectOption('PIX');
  await dona.getByRole('button', { name: 'Registrar', exact: true }).click();
  await expect(dona.getByText('Pagamento registrado. Ele entrou no caixa.')).toBeVisible();
  await expect(dona.getByText(/pago: R\$ 40,00; falta pagar: R\$ 20,00/)).toBeVisible();
  expect(await cobranca()).toEqual([40, 20]);
  expect(await caixa()).toBeCloseTo(saldoAntes + 40, 2);
  await conferirADona('cobranca-paga-em-parte');

  await dona.getByRole('button', { name: /^Desfazer pagamento: / }).click();
  const dialogo = dona.getByRole('dialog');
  await dialogo.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await expect(dialogo.getByText('Diga o motivo de desfazer o pagamento.')).toBeVisible();
  expect(await cobranca()).toEqual([40, 20]);
  await dialogo.getByLabel('Motivo').fill(MOTIVO);
  await dialogo.getByRole('button', { name: 'Desfazer', exact: true }).click();
  await expect(dona.getByText('Pagamento desfeito. Ele saiu do caixa.')).toBeVisible();
  await expect(dona.getByText(/pago: R\$ 0,00; falta pagar: R\$ 60,00/)).toBeVisible();
  expect(await cobranca()).toEqual([0, 60]);
  expect(await caixa()).toBeCloseTo(saldoAntes, 2);
  await conferirADona('cobranca-desfeita');
});

test('peça que ainda está com a cliente é recusada depois da maleta fechada', async () => {
  await abrirOFechamento();
  await expect(dona.getByText('Ainda com clientes: 2 peças.')).toBeVisible();
  await ler(m.codigoDoColar);
  await expect(
    dona.getByText('Esta peça ainda está com a cliente. Faça o acerto da nota antes de ler.'),
  ).toBeVisible();
  expect((await estoque(m.colarId)).loja).toBe(7);
});

test('a cliente devolve no acerto, a dona lê a peça que voltou e o estoque sobe', async () => {
  const { janela } = vendas;
  await janela.getByRole('button', { name: 'Voltar' }).first().click();
  await janela.getByRole('button', { name: 'Cobrança', exact: true }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await expect(
    janela.getByText(`Pedido ${codigoDaNota} · ${m.nomeDaCliente}`).first(),
  ).toBeVisible();
  await lerCodigo(janela, 'Ler o código da peça devolvida', m.codigoDoColar);
  await janela.getByRole('button', { name: 'Concluir devolução' }).first().click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Concluir devolução' }).click();
  await janela.getByRole('tab', { name: 'Forma de Pagamento' }).click();
  await janela.getByRole('button', { name: 'Salvar acerto' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Salvar acerto' }).click();
  await expect(janela.getByText('Acerto salvo.')).toBeVisible();
  await expect(indicadorDeEnvio(janela)).toContainText('Tudo enviado', { timeout: 30_000 });
  await expect
    .poll(async () => (await lerFechamento()).pecas.map((p) => p.paraLerDepois).sort())
    .toEqual([0, 1]);
  expect((await estoque(m.colarId)).loja).toBe(7);

  await abrirOFechamento();
  await expect(dona.getByText('Peças que voltaram depois: 1 peça para ler.')).toBeVisible();
  await conferirADona('pecas-que-voltaram-depois');
  await ler(m.codigoDoColar);
  await expect(dona.getByText(`Lida: ${m.nomeDoColar}. Voltou 1 peça ao estoque.`)).toBeVisible();
  await expect.poll(async () => (await estoque(m.colarId)).loja).toBe(8);
  // Uma segunda leitura não devolve outra: não há mais o que ler.
  await expect(dona.getByRole('button', { name: 'Devolver ao estoque' })).toBeHidden();
  expect(await estoque(m.colarId)).toMatchObject({ loja: 8 });
});
