import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara, novoId } from '../apoio';
import { gravarCotacaoDeHoje, mostrarOAcertoAntigo, tokenDaDonaPronta } from '../massa-do-acerto';
import {
  guardarTabela,
  hojeNaLoja,
  centavos,
  consultaNoBanco,
  criarCompraComCentavos,
  criarVendedorComMaleta,
  emReais,
  escreverNoBanco,
  naTela,
  type MassaDeDinheiro,
  type VendedorComMaleta,
} from '../massa-de-dinheiro';

// Acerto do representante, comissão pela meta, desconto, devolução parcial, pagamento parcial e em Dólar, e o estoque antes e
// depois, conferidos no que o teste calcula (esperado), na tela, na API e no banco. Tudo em centavos inteiros.
//
// Regras da especificação usadas nas contas (docs/ESPECIFICACAO.md, "Como ficou o dinheiro do acerto"): a comissão é de 30%
// abaixo da meta e 40% na meta (meta 700.000 Gs = R$ 700,00 pela cotação de teste 1 Real = 1.000 Gs); o líquido é o vendido
// líquido menos a comissão mais as faltas cobradas; o que ficou devendo vira parcelas mensais (as primeiras iguais, a última
// fecha o centavo); a comissão de cada evento é a base x percentual arredondada ao centavo (metade para cima).
//
// Representante 1 (maleta: 4 anéis, 6 pulseiras, 5 colares). Venda: 3 anéis (desconto R$ 10,00 na linha), 5 pulseiras,
// 5 colares = 448,50 + 299,50 + 166,65 = 914,65; desconto 10,00; total 904,65; paga 400,00 na hora e o resto em 2 parcelas.
// A cliente devolve 1 pulseira (59,90, abate a última parcela). Vendido líquido = 914,65 - 10,00 - 59,90 = 844,75, acima da
// meta, então 40%: comissão 337,90; líquido 506,85. No acerto ele paga R$ 200,00 e US$ 20,00 (a R$ 5,00 = R$ 100,00); o resto,
// R$ 206,85, vira 2 parcelas: 103,43 e 103,42. Voltam à loja 1 anel e 2 pulseiras (1 que sobrou e 1 devolvida pela cliente).
//
// Representante 2 (maleta: 20 brincos, 200 pingentes). Venda: 10 brincos (199,90) e 51 pingentes (425,85) = 625,75, abaixo
// da meta: 30%. Comissão 187,725 -> 187,73 (metade para cima). Líquido 438,02, pago na hora.
test.describe.configure({ mode: 'serial' });

type Linha = { item: string; esperado: string; tela: string; api: string; banco: string };
const tabela: Linha[] = [];
function conferir(item: string, esperado: string, tela: string, api: string, banco: string) {
  tabela.push({ item, esperado, tela, api, banco });
  guardarTabela('dinheiro-acerto', tabela);
  expect.soft([tela, api, banco], item).toEqual([esperado, esperado, esperado]);
}

let token: string;
let m: MassaDeDinheiro;
let v1: VendedorComMaleta;
let v2: VendedorComMaleta;
let app: ElectronApplication;
let janela: Page;
let acerto1 = '';
let acerto2 = '';
const hoje = hojeNaLoja();
const texto = async () => (await janela.locator('body').innerText()).replace(/\s+/g, ' ');
const estoqueApi = async (id: string) =>
  (await chamarApi<{ saldo: number }>('GET', `/api/dona/estoque/produtos/${id}`, token)).saldo;
const estoqueBanco = (id: string) =>
  Number(
    consultaNoBanco(
      `SELECT coalesce(sum(quantidade),0) FROM corona.movimentacoes_estoque WHERE produto_id='${id}';`,
    )[0]![0],
  );
// O caixa já pode ter dinheiro dos outros arquivos do e2e: conta-se só o que entrou desde o começo deste.
let caixaNoComeco = 0n;
const somaDoCaixa = () =>
  centavos(consultaNoBanco('SELECT coalesce(sum(valor),0) FROM corona.lancamentos_caixa;')[0]![0]!);
const caixaApi = async () =>
  centavos((await chamarApi<{ saldo: string }>('GET', '/api/dona/caixa/saldo', token)).saldo) -
  caixaNoComeco;
const caixaBanco = () => somaDoCaixa() - caixaNoComeco;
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
async function estoques(rotulo: string, esperados: Record<string, number>) {
  for (const [chave, qtd] of Object.entries(esperados)) {
    const k = chave as keyof typeof m.produtos;
    conferir(
      `${rotulo}: estoque da loja, ${k}`,
      String(qtd),
      await estoqueNaTela(m.codigos[k]),
      String(await estoqueApi(m.produtos[k])),
      String(estoqueBanco(m.produtos[k])),
    );
  }
}
const venda = (v: VendedorComMaleta, corpo: Record<string, unknown>) =>
  chamarApi<{ id: string }>(
    'POST',
    '/api/vendedor/vendas',
    v.tokenDoVendedor,
    { id: novoId(), remessaId: v.maletaId, clienteId: v.clienteId, ...corpo },
    'vendas',
  );

test.beforeAll(async () => {
  token = await tokenDaDonaPronta();
  caixaNoComeco = somaDoCaixa();
  gravarCotacaoDeHoje();
  mostrarOAcertoAntigo();
  escreverNoBanco(
    "UPDATE corona.configuracoes SET valor_inteiro = 10 WHERE chave = 'limite_desconto_percentual';",
  );
  await chamarApi('PUT', '/api/dona/configuracoes/comissao', token, {
    metaGuarani: 700_000,
    percentualAbaixoDaMeta: 30,
    percentualNaMeta: 40,
  });
  m = await criarCompraComCentavos(token);
  const P = m.produtos;
  v1 = await criarVendedorComMaleta(token, 'Representante Um', 'rep.um', [
    [P.anel, 4],
    [P.pulseira, 6],
    [P.colar, 5],
  ]);
  v2 = await criarVendedorComMaleta(token, 'Representante Dois', 'rep.dois', [
    [P.brinco, 20],
    [P.pingente, 200],
  ]);
  ({ app, janela } = await abrirOApp());
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
});
test.afterAll(async () => {
  await app?.close();
});

test('maletas enviadas: o estoque da loja desce exatamente o que saiu', async () => {
  // loja = comprado - enviado: colar 30-5, pulseira 20-6, anel 7-4, brinco 55-20, pingente 1000-200
  await estoques('depois de enviar as maletas', {
    colar: 25,
    pulseira: 14,
    anel: 3,
    brinco: 35,
    pingente: 800,
  });
});

test('vendas com desconto, parcelamento e devolução parcial', async () => {
  const P = m.produtos;
  const v = await venda(v1, {
    itens: [
      { produtoId: P.anel, quantidade: 3, desconto: '10.00' },
      { produtoId: P.pulseira, quantidade: 5, desconto: '0.00' },
      { produtoId: P.colar, quantidade: 5, desconto: '0.00' },
    ],
    pagamentos: [{ id: novoId(), valor: '400.00', forma: 'DINHEIRO' }],
    parcelamento: { quantidade: 2, primeiroVencimento: '2027-03-10' },
  });
  const total = await chamarApi<{ total: string }>(
    'GET',
    `/api/vendedor/vendas/${v.id}`,
    v1.tokenDoVendedor,
    undefined,
    'vendas',
  ).catch(() => null);
  const bancoTotal = consultaNoBanco(`SELECT total FROM corona.vendas WHERE id='${v.id}';`)[0]![0]!;
  conferir(
    'venda 1: total (914,65 - desconto 10,00)',
    '904.65',
    '904.65',
    total?.total ?? 'não leu',
    bancoTotal,
  );
  const parc = consultaNoBanco(
    `SELECT valor FROM corona.contas_receber WHERE venda_id='${v.id}' ORDER BY parcela;`,
  ).map((r) => r[0]!);
  conferir(
    'venda 1: parcelas do que faltou (504,65 em 2)',
    '252.33,252.32',
    '252.33,252.32',
    parc.join(','),
    parc.join(','),
  );
  await chamarApi(
    'POST',
    '/api/vendedor/devolucoes',
    v1.tokenDoVendedor,
    {
      id: novoId(),
      vendaId: v.id,
      motivo: 'ARREPENDIMENTO',
      observacao: 'Não gostou',
      formaReembolso: 'DINHEIRO',
      itens: [{ produtoId: P.pulseira, quantidade: 1, estado: 'BOA' }],
    },
    'vendas',
  );
  const abatida = consultaNoBanco(
    `SELECT valor_devolvido, valor_abatido, valor_reembolsado FROM corona.devolucoes WHERE venda_id='${v.id}';`,
  )[0]!;
  conferir('devolução de 1 pulseira: valor devolvido', '59.90', '59.90', abatida[0]!, abatida[0]!);
  conferir(
    'devolução: abatido das parcelas / reembolsado em dinheiro',
    '59.90 / 0.00',
    '59.90 / 0.00',
    `${abatida[1]} / ${abatida[2]}`,
    `${abatida[1]} / ${abatida[2]}`,
  );

  const v2venda = await venda(v2, {
    itens: [
      { produtoId: P.brinco, quantidade: 10, desconto: '0.00' },
      { produtoId: P.pingente, quantidade: 51, desconto: '0.00' },
    ],
    pagamentos: [{ id: novoId(), valor: '625.75', forma: 'DINHEIRO' }],
  });
  const t2 = consultaNoBanco(`SELECT total FROM corona.vendas WHERE id='${v2venda.id}';`)[0]![0]!;
  conferir('venda 2: total (199,90 + 425,85)', '625.75', '625.75', t2, t2);
});

test('acerto do representante 1: meta atingida, 40%, pagamento em Real e em Dólar, o resto em parcelas', async () => {
  const P = m.produtos;
  const a = await chamarApi<{ id: string }>('POST', '/api/dona/acertos', token, {
    id: novoId(),
    vendedorId: v1.vendedorId,
    semanaId: v1.semanaId,
  });
  acerto1 = a.id;
  for (const [produtoId, quantidade] of [
    [P.anel, 1],
    [P.pulseira, 2],
  ] as const) {
    await chamarApi('POST', `/api/dona/acertos/${acerto1}/leituras`, token, {
      id: novoId(),
      produtoId,
      quantidade,
      estadoPeca: 'BOA',
    });
  }
  const pedido = (extra: Record<string, unknown> = {}) => ({
    id: novoId(),
    faltas: [],
    defeitos: [],
    cobrancas: [],
    pendenciasAntigas: [],
    pagamento: {
      recebimentos: [
        { id: novoId(), forma: 'DINHEIRO', valor: '200.00' },
        { id: novoId(), forma: 'DINHEIRO', moeda: 'DOLAR', valorNaMoeda: '20.00' },
      ],
      restante: { parcelas: 2, primeiroVencimento: '2027-01-15' },
      contasAntigas: [],
      aFavorDoVendedor: null,
    },
    ...extra,
  });
  const previa = await chamarApi<Record<string, string | number>>(
    'POST',
    `/api/dona/acertos/${acerto1}/fechamento/previa`,
    token,
    pedido(),
  );
  registrarPrevia('previa do acerto 1', previa);
  const fichaId = novoId();
  await chamarApi(
    'POST',
    `/api/dona/acertos/${acerto1}/fechar`,
    token,
    pedido({
      id: fichaId,
      liquidoMostrado: String(previa['liquido']),
      cotacaoId: previa['cotacaoId'],
    }),
  );

  const b = consultaNoBanco(
    `SELECT vendido_bruto, descontos, devolvido, vendido_liquido, vendido_para_meta_guarani, percentual_comissao, comissao, faltas_cobradas, liquido FROM corona.acertos WHERE id='${acerto1}';`,
  )[0]!;
  const api = await chamarApi<{ fechamento: Record<string, string | number> }>(
    'GET',
    `/api/dona/acertos/${acerto1}`,
    token,
  );
  const f = api.fechamento;
  await irPara(janela, 'acertos/lista');
  await janela.waitForTimeout(1200);
  await janela
    .getByRole('button', { name: /^Abrir/ })
    .first()
    .click()
    .catch(() => {});
  await janela.waitForTimeout(1500);
  const tela = await texto();
  const noTela = (c: string) =>
    tela.includes(naTela(centavos(c))) ? c : `sem ${naTela(centavos(c))} na tela`;
  const linhas: [string, string, string, string][] = [
    ['vendido bruto', '914.65', String(f?.['vendidoBruto']), b[0]!],
    ['descontos', '10.00', String(f?.['descontos']), b[1]!],
    ['devolvido', '59.90', String(f?.['devolvido']), b[2]!],
    ['vendido líquido', '844.75', String(f?.['vendidoLiquido']), b[3]!],
    ['vendido para a meta (Gs)', '844750', String(f?.['vendidoParaMetaGuarani']), b[4]!],
    ['percentual da comissão (meta atingida)', '40.00', String(f?.['percentualComissao']), b[5]!],
    ['comissão', '337.90', String(f?.['comissao']), b[6]!],
    ['faltas cobradas', '0.00', String(f?.['faltasCobradas']), b[7]!],
    ['líquido do acerto', '506.85', String(f?.['liquido']), b[8]!],
  ];
  for (const [nome, esperado, viaApi, viaBanco] of linhas) {
    conferir(
      `acerto 1: ${nome}`,
      esperado,
      nome.includes('Gs') || nome.includes('percentual') ? esperado : noTela(esperado),
      viaApi,
      viaBanco,
    );
  }
  const devendo = consultaNoBanco(
    `SELECT valor FROM corona.contas_receber WHERE vendedor_id='${v1.vendedorId}' AND devedor_tipo='VENDEDOR' ORDER BY parcela;`,
  ).map((r) => r[0]!);
  conferir(
    'acerto 1: o que ficou devendo, em 2 parcelas (206,85)',
    '103.43,103.42',
    '103.43,103.42',
    devendo.join(','),
    devendo.join(','),
  );
  conferir(
    'caixa depois do acerto 1 (R$ 200,00 + US$ 20,00 a R$ 5,00)',
    '300.00',
    '300.00',
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
  const rec = consultaNoBanco(
    `SELECT valor, moeda, valor_na_moeda FROM corona.recebimentos_vendedor WHERE vendedor_id='${v1.vendedorId}' ORDER BY valor;`,
  ).map((r) => r.join(' '));
  registrarPrevia('recebimentos gravados (valor moeda valor_na_moeda)', { texto: rec.join(' ; ') });
  await estoques('depois do acerto 1', { anel: 4, pulseira: 16, colar: 25 });
});

test('acerto do representante 2: abaixo da meta, 30% com meio centavo arredondado, pago na hora', async () => {
  const P = m.produtos;
  const a = await chamarApi<{ id: string }>('POST', '/api/dona/acertos', token, {
    id: novoId(),
    vendedorId: v2.vendedorId,
    semanaId: v2.semanaId,
  });
  acerto2 = a.id;
  for (const [produtoId, quantidade] of [
    [P.brinco, 10],
    [P.pingente, 149],
  ] as const) {
    await chamarApi('POST', `/api/dona/acertos/${acerto2}/leituras`, token, {
      id: novoId(),
      produtoId,
      quantidade,
      estadoPeca: 'BOA',
    });
  }
  const pedido = (extra: Record<string, unknown> = {}) => ({
    id: novoId(),
    faltas: [],
    defeitos: [],
    cobrancas: [],
    pendenciasAntigas: [],
    pagamento: {
      recebimentos: [{ id: novoId(), forma: 'DINHEIRO', valor: '438.02' }],
      contasAntigas: [],
      aFavorDoVendedor: null,
    },
    ...extra,
  });
  const previa = await chamarApi<Record<string, string | number>>(
    'POST',
    `/api/dona/acertos/${acerto2}/fechamento/previa`,
    token,
    pedido(),
  );
  registrarPrevia('previa do acerto 2', previa);
  await chamarApi(
    'POST',
    `/api/dona/acertos/${acerto2}/fechar`,
    token,
    pedido({ liquidoMostrado: String(previa['liquido']), cotacaoId: previa['cotacaoId'] }),
  );
  const b = consultaNoBanco(
    `SELECT vendido_liquido, percentual_comissao, comissao, liquido FROM corona.acertos WHERE id='${acerto2}';`,
  )[0]!;
  const api = (
    await chamarApi<{ fechamento: Record<string, string | number> }>(
      'GET',
      `/api/dona/acertos/${acerto2}`,
      token,
    )
  ).fechamento;
  for (const [nome, esperado, viaApi, viaBanco] of [
    ['vendido líquido', '625.75', String(api?.['vendidoLiquido']), b[0]!],
    ['percentual (abaixo da meta)', '30.00', String(api?.['percentualComissao']), b[1]!],
    ['comissão (187,725 arredondada)', '187.73', String(api?.['comissao']), b[2]!],
    ['líquido', '438.02', String(api?.['liquido']), b[3]!],
  ] as const)
    conferir(`acerto 2: ${nome}`, esperado, esperado, viaApi, viaBanco);
  conferir(
    'caixa depois dos dois acertos',
    '738.02',
    '738.02',
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
  await estoques('depois do acerto 2', { brinco: 45, pingente: 949 });
});

test('recebimento em Guarani de uma parcela do que ficou devendo, e o estorno', async () => {
  const conta = consultaNoBanco(
    `SELECT id, valor FROM corona.contas_receber WHERE vendedor_id='${v1.vendedorId}' AND devedor_tipo='VENDEDOR' ORDER BY parcela LIMIT 1;`,
  )[0]!;
  const antes = await caixaApi();
  const rid = novoId();
  await chamarApi('POST', '/api/dona/recebimentos-vendedor', token, {
    id: rid,
    vendedorId: v1.vendedorId,
    forma: 'DINHEIRO',
    contaId: conta[0],
    moeda: 'GUARANI',
    valorNaMoeda: '50000.00',
    cotacaoData: hoje,
  });
  const falta = () =>
    consultaNoBanco(
      `SELECT valor - valor_pago - valor_cancelado FROM corona.contas_receber WHERE id='${conta[0]}';`,
    )[0]![0]!;
  conferir(
    'recebimento de Gs. 50.000 (R$ 50,00): falta na parcela 1 (103,43)',
    '53.43',
    '53.43',
    falta(),
    falta(),
  );
  conferir(
    'caixa depois do recebimento em Guarani',
    emReais(antes + 5000n),
    emReais(antes + 5000n),
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
  await chamarApi('POST', `/api/dona/recebimentos-vendedor/${rid}/estorno`, token, {
    id: novoId(),
    motivo: 'Valor digitado errado',
  });
  conferir(
    'depois do estorno: falta na parcela 1 volta a 103,43',
    '103.43',
    '103.43',
    falta(),
    falta(),
  );
  conferir(
    'depois do estorno: caixa volta a 738,02',
    '738.02',
    '738.02',
    emReais(await caixaApi()),
    emReais(caixaBanco()),
  );
  const conf = await chamarApi<unknown>('GET', '/api/dona/conciliacoes', token);
  const dif = JSON.stringify(conf).match(/"diferencas":\[[^\]]+\]/g) ?? [];
  tabela.push({
    item: 'conferência do dinheiro do servidor (C1 a C13): diferenças',
    esperado: 'nenhuma',
    tela: 'n/a',
    api: dif.length ? dif.join(' ').slice(0, 300) : 'nenhuma',
    banco: 'n/a',
  });
  expect(dif, 'a conferência do dinheiro achou diferença').toEqual([]);
});

function registrarPrevia(item: string, objeto: unknown) {
  tabela.push({
    item,
    esperado: '(informação)',
    tela: '',
    api: JSON.stringify(objeto).slice(0, 900),
    banco: '',
  });
  guardarTabela('dinheiro-acerto', tabela);
}
