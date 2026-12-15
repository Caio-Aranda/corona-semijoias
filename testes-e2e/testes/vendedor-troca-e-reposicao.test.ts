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

// Troca e Reposição do consignado no Corona Vendas (do começo ao envio ao servidor) e a Reposição de maleta no Corona
// Gestão, chegando depois ao computador da representante.
//
// Contas (à mão): Colar R$ 100,00 e Pulseira R$ 60,00, 5 de cada na maleta. Pedido: 2 colares (R$ 200,00). Troca: 1 colar
// volta e 1 pulseira entra: a nota fica em R$ 160,00. Reposição: mais 1 pulseira: 3 peças, R$ 220,00. Depois a dona repõe
// a maleta com 1 colar: a loja tinha 5 e fica com 4.
test.describe.configure({ mode: 'serial' });

const SEMANA = 67;
const NOTA = '0000067-01';

let m: MassaDoVendas;
let vendas: VendasAberto;
let rede: RedeDoVendas;
let gestao: ElectronApplication;
let dona: Page;

/** [peças, valor] da nota da representante, como o servidor diz. */
const notaNoServidor = async () =>
  (await notasNaDona(m)).map((n) => [n.numero, n.itensDx, n.valorDx]);

/** Quantas de cada peça estão com a cliente, como o servidor diz: [colares, pulseiras]. */
async function comClientes(): Promise<[number, number]> {
  const situacao = await chamarApi<{ pecasComEle: { produtoId: string; quantidade: number }[] }>(
    'GET',
    `/api/consignado/clientes/${m.clienteId}/situacao`,
    m.token,
  );
  const de = (id: string) =>
    situacao.pecasComEle
      .filter((p) => p.produtoId === id)
      .reduce((soma, p) => soma + p.quantidade, 0);
  return [de(m.colarId), de(m.pulseiraId)];
}

const nomes = () => [
  m.nomeDoColar,
  m.nomeDaPulseira,
  m.nomeDaRepresentante,
  m.nomeDaCliente,
  'Troca registrada. A nota ficou em',
  // Aviso escrito antes de trocar o idioma: fica como foi escrito.
  'Peça lida:',
];

const conferirOVendas = (onde: string) =>
  conferirEmEspanhol(vendas.janela, 'vendas', onde, nomes());

async function enviado(): Promise<void> {
  await expect(indicadorDeEnvio(vendas.janela)).toContainText('Tudo enviado', { timeout: 30_000 });
}

async function paraAPrincipal(): Promise<void> {
  await vendas.janela.getByRole('button', { name: 'Voltar' }).first().click();
}

test.beforeAll(async () => {
  rede = await RedeDoVendas.ligar();
  m = await criarMassaDoVendas('Troca');
  vendas = await abrirOVendas();
  await entrarComoRepresentante(vendas.janela, m.login, m.senhaTemporaria, REPRESENTANTE.senhaNova);
  await comecarASemana(vendas.janela, SEMANA);
});

test.afterAll(async () => {
  await gestao?.close();
  await vendas?.app.close();
  await rede?.desligar();
});

test('o pedido que vai receber a troca e a reposição', async () => {
  const { janela } = vendas;
  await conferirOVendas('tela-principal');
  await janela.getByRole('button', { name: 'Novo Pedido' }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await janela.getByLabel('Maleta', { exact: true }).selectOption({ index: 1 });
  for (const vez of [1, 2]) {
    await lerCodigo(janela, 'Ler o código da peça', m.codigoDoColar);
    await expect(janela.getByText(`Total de itens: ${vez}`, { exact: false })).toBeVisible();
  }
  await conferirOVendas('novo-pedido');
  await janela.getByRole('button', { name: 'Finalizar pedido' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(janela.getByText(`Pedido ${NOTA} finalizado.`)).toBeVisible();
  await enviado();
  await expect.poll(notaNoServidor).toEqual([[NOTA, 2, '200.00']]);
});

test('Troca: a peça que volta, a nova e o valor da nota, até o servidor', async () => {
  const { janela } = vendas;
  await paraAPrincipal();
  await janela.getByRole('button', { name: 'Troca', exact: true }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await janela.getByLabel('Peça que volta').selectOption({ index: 1 });
  await janela.getByLabel('Maleta da peça nova').selectOption({ index: 1 });
  await lerCodigo(janela, 'Ler o código da peça nova', m.codigoDaPulseira);
  await expect(janela.getByText('A peça que volta vale R$ 100,00.')).toBeVisible();
  await expect(janela.getByText('A peça nova vale R$ 60,00.')).toBeVisible();
  await expect(janela.getByText(/R\$ 40,00.*R\$ 160,00/)).toBeVisible();
  await conferirOVendas('troca');

  await janela.getByRole('button', { name: 'Trocar a peça' }).click();
  const dialogo = janela.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await conferirOVendas('troca-confirmar');
  await dialogo.getByRole('button', { name: 'Trocar a peça' }).click();
  await expect(janela.getByText('Troca registrada. A nota ficou em R$ 160,00.')).toBeVisible();
  await enviado();
  await expect.poll(notaNoServidor).toEqual([[NOTA, 2, '160.00']]);
  expect(await comClientes()).toEqual([1, 1]);
});

test('Reposição do consignado: mais uma peça no mesmo pedido, até o servidor', async () => {
  const { janela } = vendas;
  await paraAPrincipal();
  await janela.getByRole('button', { name: 'Reposição', exact: true }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await janela.getByLabel('Maleta', { exact: true }).selectOption({ index: 1 });
  await lerCodigo(janela, 'Ler o código da peça', m.codigoDaPulseira);
  await expect(janela.getByRole('cell', { name: m.nomeDaPulseira }).first()).toBeVisible();
  await conferirOVendas('reposicao');
  await janela.getByRole('button', { name: 'Registrar a reposição' }).click();
  await expect(
    janela.getByText(`Reposição registrada. Peças acrescentadas ao pedido ${NOTA}.`),
  ).toBeVisible();
  await enviado();
  await expect.poll(notaNoServidor).toEqual([[NOTA, 3, '220.00']]);
  expect(await comClientes()).toEqual([1, 2]);
});

test('Cliente não veio: a janela da nova data do retorno, em espanhol', async () => {
  const { janela } = vendas;
  await paraAPrincipal();
  await janela.getByRole('button', { name: 'Cobrança', exact: true }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await conferirOVendas('cobranca-itens');
  await janela.getByRole('button', { name: 'Cliente não veio' }).click();
  await expect(janela.getByRole('dialog')).toBeVisible();
  await conferirOVendas('cliente-nao-veio');
  await janela
    .getByRole('dialog')
    .getByRole('button', { name: /Voltar|Cancelar/ })
    .click();
  await janela.getByRole('tab', { name: 'Forma de Pagamento' }).click();
  await conferirOVendas('cobranca-pagamento');
});

test('Reposição de maleta no Corona Gestão: sai do estoque e chega à representante', async () => {
  // O Corona Vendas busca de minuto em minuto (agenda.ts): esperar a maleta pode levar até 90 s, mais que o limite padrão de 60 s.
  test.setTimeout(180_000);
  const aberto = await abrirOApp();
  gestao = aberto.app;
  dona = aberto.janela;
  await entrar(dona, DONA.senhaNova);
  await expect(botaoDaConta(dona)).toBeVisible();

  await irPara(dona, 'maletas/montar');
  await irPara(dona, 'maletas/lista');
  await dona
    .getByRole('button', { name: new RegExp(`^Abrir a maleta de ${m.nomeDaRepresentante},`) })
    .click();
  await dona.getByRole('button', { name: 'Repor esta maleta' }).click();
  await dona.getByRole('button', { name: 'Começar a repor' }).click();
  const campo = dona.getByLabel('Código da peça ou nome');
  await campo.fill(m.codigoDoColar);
  await campo.press('Enter');
  await expect(dona.getByLabel(`Quantidade de ${m.nomeDoColar}`)).toHaveValue('1');
  await dona.getByRole('button', { name: 'Enviar maleta' }).click();
  await dona.getByRole('dialog').getByRole('button', { name: 'Enviar maleta' }).click();
  await expect(dona.getByText('Maleta enviada', { exact: false }).first()).toBeVisible();

  const maletas = (
    await chamarApi<{ itens: { status: string; totalPecas: number; totalValor: number }[] }>(
      'GET',
      `/api/dona/remessas?vendedorId=${m.vendedorId}`,
      m.token,
    )
  ).itens;
  expect(maletas.map((r) => [r.status, r.totalPecas, Number(r.totalValor)]).sort()).toEqual([
    ['ENVIADA', 1, 100],
    ['ENVIADA', 10, 800],
  ]);
  const colar = await chamarApi<{ saldo: number }>(
    'GET',
    `/api/dona/estoque/produtos/${m.colarId}`,
    m.token,
  );
  expect(colar.saldo).toBe(4);

  // No computador da representante a maleta nova chega sozinha (o programa busca de minuto em minuto).
  const { janela } = vendas;
  await paraAPrincipal();
  await janela.getByRole('button', { name: 'Maletas', exact: true }).click();
  await expect(async () => {
    await paraAPrincipal();
    await janela.getByRole('button', { name: 'Maletas', exact: true }).click();
    await expect(janela.getByRole('table')).toHaveCount(2, { timeout: 2_000 });
  }).toPass({ timeout: 90_000, intervals: [5_000] });
  await conferirOVendas('maletas');
});
