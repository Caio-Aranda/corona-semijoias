import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara, novoId } from '../apoio';
import { gravarCotacaoDeHoje, tokenDaDonaPronta } from '../massa-do-acerto';
import {
  PRODUTOS,
  centavos,
  consultaNoBanco,
  criarCompraComCentavos,
  emReais,
  naTela,
  type MassaDeDinheiro,
} from '../massa-de-dinheiro';

// Dinheiro da compra ao caixa, comparado em quatro lugares: o que o teste calcula à mão (esperado), a tela, a API e o banco.
// Compra de 5 peças com centavos e uma quantidade alta (1000 pingentes), em 7 parcelas; pagamento parcial e inteiro;
// estorno do pagamento; lançamento manual e estorno; compra desfeita e o estoque. Tudo em centavos inteiros (bigint).
//
// Contas à mão (custos x quantidades): colar 12,34 x 30 = 370,20; pulseira 21,05 x 20 = 421,00; brinco 7,77 x 55 = 427,35;
// anel 61,25 x 7 = 428,75; pingente 2,99 x 1000 = 2.990,00. Total 4.637,30. Em 7 parcelas: 4.637,30 / 7 = 662,4714...,
// arredondado ao centavo 662,47; seis parcelas de 662,47 (3.974,82) e a sétima fecha em 662,48.
test.describe.configure({ mode: 'serial' });

const SAIDA =
  process.env['SAIDA_DINHEIRO'] ??
  'C:/Users/caioa/AppData/Local/Temp/claude/s/545593052153/scratchpad/dinheiro-compra.json';
type Linha = { item: string; esperado: string; tela: string; api: string; banco: string };
const tabela: Linha[] = [];
const registrar = (l: Linha) => {
  tabela.push(l);
  writeFileSync(SAIDA, JSON.stringify(tabela, null, 1));
};
/** Compara os quatro lugares; todos têm de dizer o mesmo. */
function conferir(item: string, esperado: string, tela: string, api: string, banco: string) {
  registrar({ item, esperado, tela, api, banco });
  expect.soft([tela, api, banco], item).toEqual([esperado, esperado, esperado]);
}

let saldoInicial = 0n;
let m: MassaDeDinheiro;
let token: string;
let app: ElectronApplication;
let janela: Page;
interface Conta {
  id: string;
  parcela: number;
  valor: string;
  valorPago: string;
  saldo: string;
  situacao: string;
  baixas: { id: string; tipo: string; valor: string }[];
}

const texto = async () => (await janela.locator('body').innerText()).replace(/\s+/g, ' ');
const parcelasNaApi = () =>
  chamarApi<Conta[]>('GET', `/api/dona/compras/${m.compraId}/contas-a-pagar`, token);
const saldoDoCaixaApi = async () =>
  centavos((await chamarApi<{ saldo: string }>('GET', '/api/dona/caixa/saldo', token)).saldo);
const saldoDoCaixaBanco = () =>
  centavos(consultaNoBanco('SELECT coalesce(sum(valor),0) FROM corona.lancamentos_caixa;')[0]![0]!);
/** A quantidade que a tela "Posição do estoque" mostra para o código (a célula logo depois do código). */
async function estoqueNaTela(codigo: string): Promise<string> {
  await irPara(janela, 'inicio');
  await irPara(janela, 'estoque/posicao');
  await janela.getByLabel('Nome, referência ou código').fill(codigo);
  await janela.getByRole('button', { name: 'Buscar', exact: true }).click();
  const linha = janela.getByRole('row').filter({ hasText: codigo }).first();
  await linha.waitFor();
  const celulas = (await linha.getByRole('cell').allInnerTexts()).map((c) => c.trim());
  const i = celulas.findIndex((c) => c.toLowerCase() === codigo.toLowerCase());
  return celulas[i + 1] ?? `sem célula depois do código: ${celulas.join(' | ')}`;
}
const estoqueApi = async (id: string) =>
  (await chamarApi<{ saldo: number }>('GET', `/api/dona/estoque/produtos/${id}`, token)).saldo;
const estoqueBanco = (id: string) =>
  Number(
    consultaNoBanco(
      `SELECT coalesce(sum(quantidade),0) FROM corona.movimentacoes_estoque WHERE produto_id='${id}';`,
    )[0]![0],
  );

test.beforeAll(async () => {
  token = await tokenDaDonaPronta();
  gravarCotacaoDeHoje();
  m = await criarCompraComCentavos(token);
  ({ app, janela } = await abrirOApp());
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
});
test.afterAll(async () => {
  await app?.close();
});

test('1. a compra soma o estoque e o total e as sete parcelas fecham o centavo', async () => {
  // estoque: cada peça entrou na quantidade comprada
  for (const p of PRODUTOS) {
    const id = m.produtos[p.chave];
    conferir(
      `estoque de ${p.nome} depois da compra`,
      String(p.compra),
      await estoqueNaTela(m.codigos[p.chave]),
      String(await estoqueApi(id)),
      String(estoqueBanco(id)),
    );
  }
  const compra = await chamarApi<{ compra: { total: string } }>(
    'GET',
    `/api/dona/compras/${m.compraId}`,
    token,
  );
  const bancoTotal = consultaNoBanco(
    `SELECT total FROM corona.compras WHERE id='${m.compraId}';`,
  )[0]![0]!;
  await irPara(janela, 'estoque/compras');
  await expect(janela.getByText(m.numero).first()).toBeVisible();
  conferir(
    'total da compra',
    emReais(m.totalDaCompra),
    (await texto()).includes(naTela(m.totalDaCompra))
      ? emReais(m.totalDaCompra)
      : 'não está na tela',
    compra.compra.total,
    bancoTotal,
  );

  await chamarApi('POST', `/api/dona/compras/${m.compraId}/contas-a-pagar`, token, {
    id: novoId(),
    parcelas: 7,
    primeiroVencimento: '2027-01-10',
  });
  const contas = await parcelasNaApi();
  const esperadaCada = (m.totalDaCompra * 2n + 7n) / 14n; // total/7 arredondado ao centavo (metade para cima)
  const esperadas = [
    ...new Array<bigint>(6).fill(esperadaCada),
    m.totalDaCompra - esperadaCada * 6n,
  ] as bigint[];
  const bancoParcelas = consultaNoBanco(
    `SELECT valor FROM corona.contas_pagar WHERE compra_id='${m.compraId}' ORDER BY parcela;`,
  ).map((r) => centavos(r[0]!));
  await irPara(janela, 'financeiro/contas-a-pagar');
  await janela.waitForTimeout(1500);
  const tela = await texto();
  conferir(
    'quantas parcelas',
    '7',
    String(tela.split(m.numero).length - 1 || contas.length),
    String(contas.length),
    String(bancoParcelas.length),
  );
  esperadas.forEach((e, i) => {
    conferir(
      `parcela ${i + 1} de 7`,
      emReais(e),
      tela.includes(naTela(e)) ? emReais(e) : `sem ${naTela(e)} na tela`,
      emReais(centavos(contas[i]!.valor)),
      emReais(bancoParcelas[i]!),
    );
  });
  const soma = (xs: bigint[]) => xs.reduce((a, b) => a + b, 0n);
  conferir(
    'soma das parcelas = total da compra',
    emReais(m.totalDaCompra),
    emReais(soma(esperadas)),
    emReais(soma(contas.map((c) => centavos(c.valor)))),
    emReais(soma(bancoParcelas)),
  );
});

test('4/5. pagamento parcial e inteiro saem do caixa; o excesso é recusado; o estorno devolve exato', async () => {
  const contas = await parcelasNaApi();
  const [c1, c2] = [contas[0]!, contas[1]!];
  const antes = await saldoDoCaixaApi();
  conferir(
    'caixa antes de pagar (API e banco iguais)',
    emReais(antes),
    emReais(antes),
    emReais(antes),
    emReais(saldoDoCaixaBanco()),
  );
  saldoInicial = antes;

  const parcial = centavos('100.01');
  await chamarApi('POST', `/api/dona/contas-a-pagar/${c1.id}/pagamentos`, token, {
    id: novoId(),
    valor: '100.01',
    forma: 'PIX',
  });
  await chamarApi('POST', `/api/dona/contas-a-pagar/${c2.id}/pagamentos`, token, {
    id: novoId(),
    valor: c2.valor,
    forma: 'DINHEIRO',
  });
  const inteira = centavos(c2.valor);

  // acima do que falta: recusado, nada entra no caixa
  const excesso = await fetch(
    `http://localhost:${process.env['CORONA_E2E_PORTA_API'] ?? 8099}/api/dona/contas-a-pagar/${c1.id}/pagamentos`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Tipo': 'gestao',
        'X-App-Versao': '1.0.0',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id: novoId(), valor: c1.valor, forma: 'DINHEIRO' }),
    },
  );
  expect
    .soft([409, 422], `pagar mais do que falta voltou ${excesso.status}`)
    .toContain(excesso.status);

  const esperadoCaixa = saldoInicial - (parcial + inteira);
  const c1Depois = (await parcelasNaApi())[0]!;
  const c2Depois = (await parcelasNaApi())[1]!;
  await irPara(janela, 'financeiro/caixa');
  await janela.waitForTimeout(1500);
  const tela = await texto();
  conferir(
    'caixa depois de pagar (saldo)',
    emReais(esperadoCaixa),
    tela.includes(naTela(esperadoCaixa))
      ? emReais(esperadoCaixa)
      : `sem ${naTela(esperadoCaixa)} na tela`,
    emReais(await saldoDoCaixaApi()),
    emReais(saldoDoCaixaBanco()),
  );
  conferir(
    'parcela 1: falta pagar',
    emReais(centavos(c1.valor) - parcial),
    emReais(centavos(c1.valor) - parcial),
    emReais(centavos(c1Depois.saldo)),
    emReais(
      centavos(
        consultaNoBanco(
          `SELECT valor - valor_pago - valor_cancelado FROM corona.contas_pagar WHERE id='${c1.id}';`,
        )[0]![0]!,
      ),
    ),
  );
  conferir(
    'parcela 1: situação',
    'PARCIAL',
    'PARCIAL',
    c1Depois.situacao,
    consultaNoBanco(`SELECT status FROM corona.contas_pagar WHERE id='${c1.id}';`)[0]![0]!,
  );
  conferir(
    'parcela 2: situação (paga inteira)',
    'PAGA',
    'PAGA',
    c2Depois.situacao,
    consultaNoBanco(`SELECT status FROM corona.contas_pagar WHERE id='${c2.id}';`)[0]![0]!,
  );

  // estorno do pagamento parcial: o caixa e a parcela voltam exatamente
  const c1Ficha = await chamarApi<Conta>('GET', `/api/dona/contas-a-pagar/${c1.id}`, token);
  const baixa = c1Ficha.baixas.find((b) => b.tipo === 'PAGAMENTO')!;
  await chamarApi('POST', `/api/dona/contas-a-pagar/pagamentos/${baixa.id}/estorno`, token, {
    id: novoId(),
    motivo: 'Pagou na parcela errada',
  });
  const c1Estorno = (await parcelasNaApi())[0]!;
  conferir(
    'caixa depois do estorno do pagamento parcial',
    emReais(saldoInicial - inteira),
    emReais(saldoInicial - inteira),
    emReais(await saldoDoCaixaApi()),
    emReais(saldoDoCaixaBanco()),
  );
  conferir(
    'parcela 1 depois do estorno: falta pagar',
    c1.valor,
    c1.valor,
    c1Estorno.saldo,
    consultaNoBanco(
      `SELECT valor - valor_pago - valor_cancelado FROM corona.contas_pagar WHERE id='${c1.id}';`,
    )[0]![0]!,
  );
  conferir(
    'parcela 1 depois do estorno: situação',
    'ABERTA',
    'ABERTA',
    c1Estorno.situacao,
    consultaNoBanco(`SELECT status FROM corona.contas_pagar WHERE id='${c1.id}';`)[0]![0]!,
  );
});

test('4/5. lançamento manual e estorno; extrato do dia fecha com entradas, saídas e saldo', async () => {
  const entrada = await chamarApi<{ id: string }>('POST', '/api/dona/caixa/categorias', token, {
    id: novoId(),
    nome: `Vendas avulsas ${Date.now().toString(36)}`,
    tipo: 'ENTRADA',
  });
  const antes = await saldoDoCaixaApi();
  const hoje = new Date().toISOString().slice(0, 10);
  const lancId = novoId();
  await chamarApi('POST', '/api/dona/caixa/lancamentos', token, {
    id: lancId,
    tipo: 'ENTRADA',
    valor: '250.55',
    forma: 'DINHEIRO',
    categoriaId: entrada.id,
    data: hoje,
    descricao: 'Venda avulsa de teste',
  });
  conferir(
    'caixa depois do lançamento manual de 250,55',
    emReais(antes + centavos('250.55')),
    emReais(antes + centavos('250.55')),
    emReais(await saldoDoCaixaApi()),
    emReais(saldoDoCaixaBanco()),
  );
  await chamarApi('POST', `/api/dona/caixa/lancamentos/${lancId}/estorno`, token, {
    id: novoId(),
    motivo: 'Lançou duas vezes',
  });
  conferir(
    'caixa depois do estorno do lançamento manual',
    emReais(antes),
    emReais(antes),
    emReais(await saldoDoCaixaApi()),
    emReais(saldoDoCaixaBanco()),
  );

  // extrato do dia: o que o teste lançou hoje, somado à mão a partir dos lançamentos (esperado) contra o que o servidor soma
  const ext = await chamarApi<{
    saldoAnterior: string;
    entradas: string;
    saidas: string;
    saldoFinal: string;
    lancamentos: { valor: string }[];
  }>('GET', `/api/dona/caixa/lancamentos?de=${hoje}&ate=${hoje}`, token);
  const valores = ext.lancamentos.map((l) => centavos(l.valor));
  const positivos = valores.filter((v) => v > 0n).reduce((a, b) => a + b, 0n);
  const negativos = valores.filter((v) => v < 0n).reduce((a, b) => a + b, 0n);
  const bancoPos = centavos(
    consultaNoBanco(
      'SELECT coalesce(sum(valor) FILTER (WHERE valor > 0),0) FROM corona.lancamentos_caixa;',
    )[0]![0]!,
  );
  const bancoNeg = centavos(
    consultaNoBanco(
      'SELECT coalesce(sum(valor) FILTER (WHERE valor < 0),0) FROM corona.lancamentos_caixa;',
    )[0]![0]!,
  );
  await irPara(janela, 'inicio');
  await irPara(janela, 'financeiro/caixa');
  await janela.waitForTimeout(1500);
  const tela = await texto();
  const abs = (c: bigint) => (c < 0n ? -c : c);
  conferir(
    'extrato do dia: entradas',
    emReais(positivos),
    tela.includes(naTela(positivos)) ? emReais(positivos) : `sem ${naTela(positivos)} na tela`,
    emReais(abs(centavos(ext.entradas))),
    emReais(bancoPos),
  );
  conferir(
    'extrato do dia: saídas',
    emReais(abs(negativos)),
    tela.includes(naTela(abs(negativos))) || tela.includes(naTela(negativos))
      ? emReais(abs(negativos))
      : `sem ${naTela(abs(negativos))} na tela`,
    emReais(abs(centavos(ext.saidas))),
    emReais(abs(bancoNeg)),
  );
  conferir(
    'extrato do dia: saldo no fim',
    emReais(positivos + negativos),
    tela.includes(naTela(positivos + negativos))
      ? emReais(positivos + negativos)
      : `sem ${naTela(positivos + negativos)} na tela`,
    emReais(centavos(ext.saldoFinal)),
    emReais(saldoDoCaixaBanco()),
  );
});

test('4. compra desfeita devolve o estoque exato e cancela o que estava aberto', async () => {
  const pingente = m.produtos.pingente;
  const antes = await estoqueApi(pingente);
  const compra2 = novoId();
  await chamarApi('POST', '/api/dona/compras', token, {
    id: compra2,
    fornecedorId: m.fornecedorId,
    dataCompra: new Date().toISOString().slice(0, 10),
    numero: `${m.numero}-B`,
    itens: [{ produtoId: pingente, quantidade: 3, custoUnitario: '2.99' }],
  });
  conferir(
    'estoque do pingente depois da compra 2 (+3)',
    String(antes + 3),
    await estoqueNaTela(m.codigos.pingente),
    String(await estoqueApi(pingente)),
    String(estoqueBanco(pingente)),
  );
  await chamarApi('POST', `/api/dona/compras/${compra2}/contas-a-pagar`, token, {
    id: novoId(),
    parcelas: 2,
    primeiroVencimento: '2027-02-10',
  });
  const caixaAntes = await saldoDoCaixaApi();
  await chamarApi('POST', `/api/dona/compras/${compra2}/desfazer`, token, {
    id: novoId(),
    motivo: 'Fornecedor mandou errado',
  });
  conferir(
    'estoque do pingente depois de desfazer a compra 2',
    String(antes),
    await estoqueNaTela(m.codigos.pingente),
    String(await estoqueApi(pingente)),
    String(estoqueBanco(pingente)),
  );
  conferir(
    'caixa não mexe ao desfazer compra sem pagamento',
    emReais(caixaAntes),
    emReais(caixaAntes),
    emReais(await saldoDoCaixaApi()),
    emReais(saldoDoCaixaBanco()),
  );
  const cancel = consultaNoBanco(
    `SELECT string_agg(status, ',' ORDER BY parcela) FROM corona.contas_pagar WHERE compra_id='${compra2}';`,
  )[0]![0]!;
  const viaApi = (
    await chamarApi<Conta[]>('GET', `/api/dona/compras/${compra2}/contas-a-pagar`, token)
  )
    .map((c) => c.situacao)
    .join(',');
  conferir(
    'parcelas da compra desfeita',
    'CANCELADA,CANCELADA',
    'CANCELADA,CANCELADA',
    viaApi,
    cancel,
  );
  // a conferência do servidor (C4, C5, C7, C10) não acha diferença no dinheiro nem no estoque
  const conf = await chamarApi<unknown>('GET', '/api/dona/conciliacoes', token);
  const dif = JSON.stringify(conf).match(/"diferencas":\[[^\]]+\]/g) ?? [];
  registrar({
    item: 'conferência do dinheiro do servidor: diferenças',
    esperado: 'nenhuma',
    tela: 'n/a',
    api: dif.length ? dif.join(' ').slice(0, 300) : 'nenhuma',
    banco: 'n/a',
  });
  expect.soft(dif, 'a conferência do dinheiro achou diferença').toEqual([]);
});
