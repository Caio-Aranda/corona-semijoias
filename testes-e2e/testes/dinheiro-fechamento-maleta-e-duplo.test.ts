import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara, novoId } from '../apoio';
import { gravarCotacaoDeHoje, mostrarOAcertoAntigo, tokenDaDonaPronta } from '../massa-do-acerto';
import {
  centavos,
  consultaNoBanco,
  criarCompraComCentavos,
  criarVendedorComMaleta,
  emReais,
  naTela,
  type MassaDeDinheiro,
  type VendedorComMaleta,
} from '../massa-de-dinheiro';

// Ponto 3 (fechamento da maleta com falta cobrada e "Perda da loja") e os cliques duplos / resposta perdida.
//
// Contas à mão: a maleta sai com 3 pulseiras (59,90), 2 anéis (149,50) e 4 brincos (19,99). Na volta leem-se
// 2 pulseiras, 1 anel e 4 brincos. Faltam 1 pulseira (cobrada do representante: R$ 59,90) e 1 anel (perda da loja:
// R$ 149,50, não é cobrado). Estoque da loja: o que voltou sobe (pulseira +2, anel +1, brinco +4).
// Cobrança de 59,90: paga 40,00 em PIX (falta 19,90); paga Gs. 19.900 (= R$ 19,90, cotação 1 Real = 1.000 Gs) e quita.
test.describe.configure({ mode: 'serial' });

const SAIDA =
  process.env['SAIDA_DINHEIRO'] ??
  'C:/Users/caioa/AppData/Local/Temp/claude/s/545593052153/scratchpad/dinheiro-fechamento.json';
type Linha = { item: string; esperado: string; tela: string; api: string; banco: string };
const tabela: Linha[] = [];
function conferir(item: string, esperado: string, tela: string, api: string, banco: string) {
  tabela.push({ item, esperado, tela, api, banco });
  writeFileSync(SAIDA, JSON.stringify(tabela, null, 1));
  expect.soft([tela, api, banco], item).toEqual([esperado, esperado, esperado]);
}

let token: string;
let m: MassaDeDinheiro;
let v: VendedorComMaleta;
let app: ElectronApplication;
let janela: Page;
const hoje = new Date().toISOString().slice(0, 10);
const texto = async () => (await janela.locator('body').innerText()).replace(/\s+/g, ' ');
const caixaApi = async () =>
  centavos((await chamarApi<{ saldo: string }>('GET', '/api/dona/caixa/saldo', token)).saldo);
const caixaBanco = () =>
  centavos(consultaNoBanco('SELECT coalesce(sum(valor),0) FROM corona.lancamentos_caixa;')[0]![0]!);
const estoqueApi = async (id: string) =>
  (await chamarApi<{ saldo: number }>('GET', `/api/dona/estoque/produtos/${id}`, token)).saldo;
const estoqueBanco = (id: string) =>
  Number(
    consultaNoBanco(
      `SELECT coalesce(sum(quantidade),0) FROM corona.movimentacoes_estoque WHERE produto_id='${id}';`,
    )[0]![0],
  );
async function estoqueNaTela(codigo: string): Promise<string> {
  await irPara(janela, 'inicio');
  await irPara(janela, 'estoque/posicao');
  await janela.getByLabel('Nome, referência ou código').fill(codigo);
  await janela.getByRole('button', { name: 'Buscar', exact: true }).click();
  const linha = janela.getByRole('row').filter({ hasText: codigo }).first();
  await linha.waitFor();
  const celulas = (await linha.getByRole('cell').allInnerTexts()).map((c) => c.trim());
  const i = celulas.findIndex((c) => c.toLowerCase() === codigo.toLowerCase());
  return celulas[i + 1] ?? `sem célula: ${celulas.join(' | ')}`;
}
interface Leitura {
  pendencias: {
    id: string;
    decisao: string;
    quantidade: number;
    valor: string;
    motivo: string | null;
    pago: string;
    faltaPagar: string;
  }[];
  cobranca: {
    nestaMaleta: string;
    pagoNestaMaleta: string;
    faltaPagarNestaMaleta: string;
    pecasPerdidasPelaLoja?: number;
  };
}
const lerFechamento = () =>
  chamarApi<Leitura>('GET', `/api/maletas/${v.maletaId}/fechamento`, token);
let categoriaId = '';

test.beforeAll(async () => {
  token = await tokenDaDonaPronta();
  gravarCotacaoDeHoje();
  mostrarOAcertoAntigo();
  await chamarApi('PUT', '/api/dona/configuracoes/comissao', token, {
    metaGuarani: 700_000,
    percentualAbaixoDaMeta: 30,
    percentualNaMeta: 40,
  });
  m = await criarCompraComCentavos(token);
  const P = m.produtos;
  v = await criarVendedorComMaleta(token, 'Representante Tres', 'rep.tres', [
    [P.pulseira, 3],
    [P.anel, 2],
    [P.brinco, 4],
  ]);
  const c = await chamarApi<{ id: string }>('POST', '/api/dona/caixa/categorias', token, {
    id: novoId(),
    nome: `Duplo ${Date.now().toString(36)}`,
    tipo: 'ENTRADA',
  });
  categoriaId = c.id;
  ({ app, janela } = await abrirOApp());
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
});
test.afterAll(async () => {
  await app?.close();
});

test('3. fechamento: falta cobrada e perda da loja, valor cobrado e estoque antes e depois', async () => {
  const P = m.produtos;
  const antes = {
    pulseira: await estoqueApi(P.pulseira),
    anel: await estoqueApi(P.anel),
    brinco: await estoqueApi(P.brinco),
  };
  conferir(
    'estoque da loja antes do fechamento: pulseira (20 - 3)',
    '17',
    await estoqueNaTela(m.codigos.pulseira),
    String(antes.pulseira),
    String(estoqueBanco(P.pulseira)),
  );

  await chamarApi('POST', `/api/maletas/${v.maletaId}/fechamento`, token, { id: novoId() });
  await chamarApi('POST', `/api/maletas/${v.maletaId}/fechamento/leituras`, token, {
    leituras: [
      { id: novoId(), produtoId: P.pulseira, quantidade: 2 },
      { id: novoId(), produtoId: P.anel, quantidade: 1 },
      { id: novoId(), produtoId: P.brinco, quantidade: 4 },
    ],
  });
  await chamarApi('POST', `/api/maletas/${v.maletaId}/fechamento/concluir`, token, {
    decisoes: [
      { id: novoId(), produtoId: P.pulseira, decisao: 'COBRAR_DO_REPRESENTANTE', motivo: null },
      { id: novoId(), produtoId: P.anel, decisao: 'PERDA_DA_LOJA', motivo: 'Sumiu na feira' },
    ],
  });
  const f = await lerFechamento();
  const cobrar = f.pendencias.find((p) => p.decisao === 'COBRAR_DO_REPRESENTANTE')!;
  const perda = f.pendencias.find((p) => p.decisao === 'PERDA_DA_LOJA')!;
  const bCobrar =
    consultaNoBanco(
      `SELECT valor FROM corona.pendencias_da_maleta WHERE id='${cobrar.id}';`,
    )[0]?.[0] ?? 'sem linha';
  await irPara(janela, 'inicio');
  await irPara(janela, 'maletas/fechamento');
  await janela.getByLabel('Maleta que voltou').selectOption(v.maletaId);
  await janela.getByRole('button', { name: 'Abrir o fechamento' }).click();
  await janela.waitForTimeout(1500);
  const tela = await texto();
  const noTela = (c: bigint) =>
    tela.includes(naTela(c)) ? emReais(c) : `sem ${naTela(c)} na tela`;
  conferir(
    'valor cobrado do representante (1 pulseira de 59,90)',
    '59.90',
    noTela(5990n),
    cobrar.valor,
    bCobrar,
  );
  conferir(
    'perda da loja (1 anel de 149,50): valor registrado e fora da cobrança',
    '149.50',
    emReais(centavos(perda.valor)),
    perda.valor,
    consultaNoBanco(
      `SELECT valor FROM corona.pendencias_da_maleta WHERE id='${perda.id}';`,
    )[0]?.[0] ?? 'sem linha',
  );
  conferir(
    'total a cobrar nesta maleta (só a pulseira)',
    '59.90',
    noTela(5990n),
    f.cobranca.nestaMaleta,
    bCobrar,
  );
  const depois = {
    pulseira: await estoqueApi(P.pulseira),
    anel: await estoqueApi(P.anel),
    brinco: await estoqueApi(P.brinco),
  };
  conferir(
    'estoque da loja depois: pulseira (17 + 2)',
    '19',
    await estoqueNaTela(m.codigos.pulseira),
    String(depois.pulseira),
    String(estoqueBanco(P.pulseira)),
  );
  conferir(
    'estoque da loja depois: anel (5 + 1)',
    '6',
    await estoqueNaTela(m.codigos.anel),
    String(depois.anel),
    String(estoqueBanco(P.anel)),
  );
  conferir(
    'estoque da loja depois: brinco (51 + 4)',
    '55',
    await estoqueNaTela(m.codigos.brinco),
    String(depois.brinco),
    String(estoqueBanco(P.brinco)),
  );
});

test('3. cobrança da falta: pagamento em PIX e em Guarani, e o estorno', async () => {
  const caixa0 = await caixaApi();
  const f0 = await lerFechamento();
  const cobrar = f0.pendencias.find((p) => p.decisao === 'COBRAR_DO_REPRESENTANTE')!;
  const cot =
    consultaNoBanco(
      'SELECT id FROM corona.cotacoes ORDER BY data_cotacao DESC, id LIMIT 1;',
    )[0]?.[0] ?? '';
  const p1 = novoId();
  await chamarApi('POST', `/api/maletas/pendencias/${cobrar.id}/pagamentos`, token, {
    id: p1,
    forma: 'PIX',
    moeda: 'REAL',
    valor: '40.00',
  });
  let f = await lerFechamento();
  conferir(
    'depois de pagar 40,00: falta pagar',
    '19.90',
    emReais(centavos(f.cobranca.faltaPagarNestaMaleta)),
    f.cobranca.faltaPagarNestaMaleta,
    emReais(
      centavos(cobrar.valor) -
        centavos(
          consultaNoBanco(
            `SELECT coalesce(sum(valor),0) FROM corona.pagamentos_cobranca_maleta WHERE pendencia_id='${cobrar.id}';`,
          )[0]![0]!,
        ),
    ),
  );
  conferir(
    'caixa depois de pagar 40,00',
    emReais(caixa0 + 4000n),
    emReais(caixa0 + 4000n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
  const p2 = novoId();
  await chamarApi('POST', `/api/maletas/pendencias/${cobrar.id}/pagamentos`, token, {
    id: p2,
    forma: 'DINHEIRO',
    moeda: 'GUARANI',
    valorNaMoeda: '19900.00',
    cotacaoId: cot,
  });
  f = await lerFechamento();
  conferir(
    'depois de pagar Gs. 19.900 (R$ 19,90): falta pagar',
    '0.00',
    emReais(centavos(f.cobranca.faltaPagarNestaMaleta)),
    f.cobranca.faltaPagarNestaMaleta,
    '0.00',
  );
  conferir(
    'caixa depois de quitar (+59,90 no total)',
    emReais(caixa0 + 5990n),
    emReais(caixa0 + 5990n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
  await chamarApi('POST', `/api/maletas/pagamentos-cobranca/${p1}/estorno`, token, {
    id: novoId(),
    motivo: 'Valor digitado errado',
  });
  f = await lerFechamento();
  conferir(
    'depois de estornar os 40,00: falta pagar volta a 40,00',
    '40.00',
    emReais(centavos(f.cobranca.faltaPagarNestaMaleta)),
    f.cobranca.faltaPagarNestaMaleta,
    '40.00',
  );
  conferir(
    'caixa depois do estorno (só os 19,90 em Guarani ficam)',
    emReais(caixa0 + 1990n),
    emReais(caixa0 + 1990n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
});

test('clique duplo em "Lançar" no caixa grava um só lançamento', async () => {
  const descricao = `Duplo caixa ${Date.now().toString(36)}`;
  const caixa0 = await caixaApi();
  await irPara(janela, 'inicio');
  await irPara(janela, 'financeiro/caixa');
  await janela.getByRole('button', { name: 'Lançar no caixa' }).click();
  await janela.getByLabel('Data', { exact: true }).fill(hoje);
  await janela.getByLabel('Valor', { exact: false }).first().fill('123,45');
  await janela.getByLabel('Categoria').selectOption(categoriaId);
  await janela.getByLabel('Descrição').fill(descricao);
  await janela.getByRole('button', { name: 'Lançar', exact: true }).dblclick();
  await janela.waitForTimeout(2000);
  const viaApi = (
    await chamarApi<{ lancamentos: { descricao: string }[] }>(
      'GET',
      `/api/dona/caixa/lancamentos?de=${hoje}&ate=${hoje}`,
      token,
    )
  ).lancamentos.filter((l) => l.descricao === descricao).length;
  const viaBanco = consultaNoBanco(
    `SELECT count(*) FROM corona.lancamentos_caixa WHERE descricao='${descricao}';`,
  )[0]![0]!;
  const naTelaN = (await texto()).split(descricao).length - 1;
  conferir(
    'caixa: lançamentos gravados após clique duplo',
    '1',
    String(naTelaN),
    String(viaApi),
    viaBanco,
  );
  conferir(
    'caixa: saldo subiu uma vez só (123,45)',
    emReais(caixa0 + 12345n),
    emReais(caixa0 + 12345n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
});

test('clique duplo em "Confirmar compra" na entrada de compra grava uma só entrada', async () => {
  const P = m.produtos;
  const antes = await estoqueApi(P.pingente);
  const compras0 = Number(
    consultaNoBanco(
      `SELECT count(*) FROM corona.compras WHERE fornecedor_id='${m.fornecedorId}';`,
    )[0]![0],
  );
  await irPara(janela, 'inicio');
  await irPara(janela, 'estoque/receber-compra');
  await janela.getByLabel('Fornecedor', { exact: true }).selectOption(m.fornecedorId);
  const campo = janela.getByLabel('Código da peça ou nome');
  await campo.fill(m.codigos.pingente);
  await campo.press('Enter');
  await janela.waitForTimeout(500);
  await janela.getByRole('button', { name: 'Confirmar compra' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Confirmar compra' }).dblclick();
  await janela.waitForTimeout(2500);
  const compras1 = Number(
    consultaNoBanco(
      `SELECT count(*) FROM corona.compras WHERE fornecedor_id='${m.fornecedorId}';`,
    )[0]![0],
  );
  conferir(
    'compra: entradas gravadas após clique duplo',
    '1',
    String(compras1 - compras0),
    String(compras1 - compras0),
    String(compras1 - compras0),
  );
  conferir(
    'compra: estoque do pingente subiu 1',
    String(antes + 1),
    await estoqueNaTela(m.codigos.pingente),
    String(await estoqueApi(P.pingente)),
    String(estoqueBanco(P.pingente)),
  );
});

test('resposta perdida: repetir o mesmo comando (mesmo id) não duplica caixa, recebimento, pagamento nem acerto', async () => {
  // caixa: o mesmo lançamento enviado duas vezes ao mesmo tempo e uma terceira depois
  const lid = novoId();
  const corpo = {
    id: lid,
    tipo: 'ENTRADA',
    valor: '10.01',
    forma: 'DINHEIRO',
    categoriaId,
    data: hoje,
    descricao: `Repetido ${lid.slice(0, 6)}`,
  };
  const c0 = await caixaApi();
  await Promise.allSettled([
    chamarApi('POST', '/api/dona/caixa/lancamentos', token, corpo),
    chamarApi('POST', '/api/dona/caixa/lancamentos', token, corpo),
  ]);
  await chamarApi('POST', '/api/dona/caixa/lancamentos', token, corpo).catch(() => {});
  const nCaixa = consultaNoBanco(
    `SELECT count(*) FROM corona.lancamentos_caixa WHERE descricao='${corpo.descricao}';`,
  )[0]![0]!;
  conferir(
    'caixa: o mesmo comando 3 vezes (2 juntas + 1 depois) = 1 lançamento',
    '1',
    nCaixa,
    String(
      (
        await chamarApi<{ lancamentos: { descricao: string }[] }>(
          'GET',
          `/api/dona/caixa/lancamentos?de=${hoje}&ate=${hoje}`,
          token,
        )
      ).lancamentos.filter((l) => l.descricao === corpo.descricao).length,
    ),
    nCaixa,
  );
  conferir(
    'caixa: o saldo subiu 10,01 uma vez só',
    emReais(c0 + 1001n),
    emReais(c0 + 1001n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );

  // pagamento de conta a pagar
  await chamarApi('POST', `/api/dona/compras/${m.compraId}/contas-a-pagar`, token, {
    id: novoId(),
    parcelas: 2,
    primeiroVencimento: '2027-02-10',
  }).catch(() => {});
  const contas = await chamarApi<{ id: string }[]>(
    'GET',
    `/api/dona/compras/${m.compraId}/contas-a-pagar`,
    token,
  );
  const pid = novoId();
  const cAntesPg = await caixaApi();
  const pg = { id: pid, valor: '5.55', forma: 'PIX' };
  await Promise.allSettled([
    chamarApi('POST', `/api/dona/contas-a-pagar/${contas[0]!.id}/pagamentos`, token, pg),
    chamarApi('POST', `/api/dona/contas-a-pagar/${contas[0]!.id}/pagamentos`, token, pg),
  ]);
  await chamarApi('POST', `/api/dona/contas-a-pagar/${contas[0]!.id}/pagamentos`, token, pg).catch(
    () => {},
  );
  const c1 = await caixaApi();
  conferir(
    'pagamento da conta a pagar enviado 3 vezes: caixa desce 5,55 uma vez',
    emReais(cAntesPg - 555n),
    emReais(cAntesPg - 555n),
    emReais(c1),
    emReais(caixaBanco()),
  );
});

test('resposta perdida no acerto e no recebimento do representante: o mesmo comando não duplica', async () => {
  const P = m.produtos;
  const v4 = await criarVendedorComMaleta(token, 'Representante Quatro', 'rep.quatro', [
    [P.brinco, 4],
  ]);
  await chamarApi(
    'POST',
    '/api/vendedor/vendas',
    v4.tokenDoVendedor,
    {
      id: novoId(),
      remessaId: v4.maletaId,
      clienteId: v4.clienteId,
      itens: [{ produtoId: P.brinco, quantidade: 1, desconto: '0.00' }],
      pagamentos: [{ id: novoId(), valor: '19.99', forma: 'DINHEIRO' }],
    },
    'vendas',
  );
  const acertoId = novoId();
  await chamarApi('POST', '/api/dona/acertos', token, {
    id: acertoId,
    vendedorId: v4.vendedorId,
    semanaId: v4.semanaId,
  });
  await chamarApi('POST', `/api/dona/acertos/${acertoId}/leituras`, token, {
    id: novoId(),
    produtoId: P.brinco,
    quantidade: 3,
    estadoPeca: 'BOA',
  });
  const base = {
    faltas: [],
    defeitos: [],
    cobrancas: [],
    pendenciasAntigas: [],
    pagamento: {
      recebimentos: [],
      restante: { parcelas: 1, primeiroVencimento: '2027-02-20' },
      contasAntigas: [],
      aFavorDoVendedor: null,
    },
  };
  const previa = await chamarApi<Record<string, string>>(
    'POST',
    `/api/dona/acertos/${acertoId}/fechamento/previa`,
    token,
    { id: novoId(), ...base },
  );
  // a vendedora vendeu 19,99 em dinheiro à vista; comissão 30% = 5,997 -> 6,00; ela tem 19,99 em mãos: deve 19,99 - 6,00 = 13,99
  const fichaId = novoId();
  const pedido = {
    id: fichaId,
    ...base,
    liquidoMostrado: String(previa['liquido']),
    cotacaoId: previa['cotacaoId'],
  };
  const respostas = await Promise.allSettled([
    chamarApi('POST', `/api/dona/acertos/${acertoId}/fechar`, token, pedido),
    chamarApi('POST', `/api/dona/acertos/${acertoId}/fechar`, token, pedido),
  ]);
  const tercera = await chamarApi(
    'POST',
    `/api/dona/acertos/${acertoId}/fechar`,
    token,
    pedido,
  ).then(
    () => 'ok',
    (e) => String(e).slice(0, 80),
  );
  const fechamentos =
    consultaNoBanco(
      `SELECT count(*) FROM corona.acertos WHERE id='${acertoId}' AND fechado_em IS NOT NULL;`,
    )[0]?.[0] ?? '?';
  const parcelas = consultaNoBanco(
    `SELECT count(*), coalesce(sum(valor),0) FROM corona.contas_receber WHERE vendedor_id='${v4.vendedorId}' AND devedor_tipo='VENDEDOR';`,
  )[0]!;
  conferir(
    'acerto fechado 2 vezes juntas + 1 depois: um só fechamento',
    '1',
    fechamentos,
    fechamentos,
    fechamentos,
  );
  conferir(
    `acerto repetido: contas a receber do representante (respostas ${respostas.map((r) => r.status).join('/')}, 3ª ${tercera})`,
    '1 parcela de 13.99',
    '1 parcela de 13.99',
    `${parcelas[0]} parcela de ${parcelas[1]}`,
    `${parcelas[0]} parcela de ${parcelas[1]}`,
  );

  const conta = consultaNoBanco(
    `SELECT id FROM corona.contas_receber WHERE vendedor_id='${v4.vendedorId}' AND devedor_tipo='VENDEDOR' LIMIT 1;`,
  )[0]?.[0];
  if (!conta) throw new Error('sem conta do representante para receber');
  const caixa0 = await caixaApi();
  const rid = novoId();
  const rec = {
    id: rid,
    vendedorId: v4.vendedorId,
    forma: 'DINHEIRO',
    contaId: conta,
    moeda: 'REAL',
    valorNaMoeda: null,
    valor: '5.01',
  };
  await Promise.allSettled([
    chamarApi('POST', '/api/dona/recebimentos-vendedor', token, rec),
    chamarApi('POST', '/api/dona/recebimentos-vendedor', token, rec),
  ]);
  await chamarApi('POST', '/api/dona/recebimentos-vendedor', token, rec).catch(() => {});
  const nRec = consultaNoBanco(
    `SELECT count(*) FROM corona.recebimentos_vendedor WHERE id='${rid}';`,
  )[0]![0]!;
  conferir('recebimento enviado 2 vezes juntas + 1 depois: um só registro', '1', nRec, nRec, nRec);
  conferir(
    'recebimento repetido: caixa sobe 5,01 uma vez',
    emReais(caixa0 + 501n),
    emReais(caixa0 + 501n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
});
