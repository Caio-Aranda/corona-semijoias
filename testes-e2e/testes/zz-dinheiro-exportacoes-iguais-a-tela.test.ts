import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara, novoId } from '../apoio';
import { gravarCotacaoDeHoje, mostrarOAcertoAntigo, tokenDaDonaPronta } from '../massa-do-acerto';
import {
  guardarTabela,
  hojeNaLoja,
  criarCompraComCentavos,
  criarVendedorComMaleta,
  escreverNoBanco,
  type MassaDeDinheiro,
} from '../massa-de-dinheiro';

// Ponto 6: o CSV e o Excel de cada relatório de dinheiro têm as mesmas linhas, as mesmas colunas e os mesmos valores
// da tabela que a tela mostra, e os totais do arquivo aparecem na tela. Tudo comparado em centavos (texto normalizado).
test.describe.configure({ mode: 'serial' });

const PASTA = join(process.env['TEMP'] ?? '.', `exportacoes-${Date.now().toString(36)}`);
type Linha = { item: string; esperado: string; tela: string; api: string; banco: string };
const tabela: Linha[] = [];
const dif: string[] = [];
const registrar = (item: string, tela: string, csv: string, xlsx: string, observacao = '') => {
  tabela.push({ item, esperado: tela, tela, api: csv, banco: xlsx });
  guardarTabela('dinheiro-exportacoes', tabela);
  if (csv !== tela || xlsx !== tela)
    dif.push(`${item}: tela=${tela} csv=${csv} xlsx=${xlsx} ${observacao}`);
};

let token: string;
let m: MassaDeDinheiro;
let app: ElectronApplication;
let janela: Page;
const hoje = hojeNaLoja();

test.beforeAll(async () => {
  mkdirSync(PASTA, { recursive: true });
  token = await tokenDaDonaPronta();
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
  // contas a pagar: 3 parcelas, uma paga em parte
  await chamarApi('POST', `/api/dona/compras/${m.compraId}/contas-a-pagar`, token, {
    id: novoId(),
    parcelas: 3,
    primeiroVencimento: '2027-01-10',
  });
  const contas = await chamarApi<{ id: string }[]>(
    'GET',
    `/api/dona/compras/${m.compraId}/contas-a-pagar`,
    token,
  );
  await chamarApi('POST', `/api/dona/contas-a-pagar/${contas[0]!.id}/pagamentos`, token, {
    id: novoId(),
    valor: '100.01',
    forma: 'PIX',
  });
  // caixa manual
  const cat = await chamarApi<{ id: string }>('POST', '/api/dona/caixa/categorias', token, {
    id: novoId(),
    nome: `Exportacao ${Date.now().toString(36)}`,
    tipo: 'ENTRADA',
  });
  await chamarApi('POST', '/api/dona/caixa/lancamentos', token, {
    id: novoId(),
    tipo: 'ENTRADA',
    valor: '250.55',
    forma: 'DINHEIRO',
    categoriaId: cat.id,
    data: hoje,
    descricao: 'Lançamento da exportação',
  });
  // um representante: venda, acerto com pagamento em Real e Dólar e o resto em parcelas
  const v = await criarVendedorComMaleta(token, 'Representante Exporta', 'rep.exporta', [
    [P.anel, 3],
    [P.brinco, 10],
  ]);
  await chamarApi(
    'POST',
    '/api/vendedor/vendas',
    v.tokenDoVendedor,
    {
      id: novoId(),
      remessaId: v.maletaId,
      clienteId: v.clienteId,
      itens: [
        { produtoId: P.anel, quantidade: 2, desconto: '5.00' },
        { produtoId: P.brinco, quantidade: 6, desconto: '0.00' },
      ],
      pagamentos: [{ id: novoId(), valor: '200.00', forma: 'DINHEIRO' }],
      parcelamento: { quantidade: 2, primeiroVencimento: '2027-03-10' },
    },
    'vendas',
  );
  const acertoId = novoId();
  await chamarApi('POST', '/api/dona/acertos', token, {
    id: acertoId,
    vendedorId: v.vendedorId,
    semanaId: v.semanaId,
  });
  await chamarApi('POST', `/api/dona/acertos/${acertoId}/leituras`, token, {
    id: novoId(),
    produtoId: P.anel,
    quantidade: 1,
    estadoPeca: 'BOA',
  });
  await chamarApi('POST', `/api/dona/acertos/${acertoId}/leituras`, token, {
    id: novoId(),
    produtoId: P.brinco,
    quantidade: 4,
    estadoPeca: 'BOA',
  });
  const base = {
    faltas: [],
    defeitos: [],
    cobrancas: [],
    pendenciasAntigas: [],
    pagamento: {
      recebimentos: [
        { id: novoId(), forma: 'DINHEIRO', valor: '50.00' },
        { id: novoId(), forma: 'DINHEIRO', moeda: 'DOLAR', valorNaMoeda: '10.00' },
      ],
      restante: { parcelas: 2, primeiroVencimento: '2027-01-15' },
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
  await chamarApi('POST', `/api/dona/acertos/${acertoId}/fechar`, token, {
    id: novoId(),
    ...base,
    liquidoMostrado: String(previa['liquido']),
    cotacaoId: previa['cotacaoId'],
  });
  ({ app, janela } = await abrirOApp());
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
});
/** O próximo arquivo baixado vai para este caminho, sem janela "Salvar como" (o programa só sabe baixar pelo navegador interno). */
async function guardarProximoDownloadEm(caminho: string): Promise<void> {
  await app.evaluate(({ session }, destino) => {
    session.defaultSession.once('will-download', (_e, item) => item.setSavePath(destino));
  }, caminho);
}
test.afterAll(async () => {
  await app?.close();
});

/** "R$ 1.234,56", "1234,56", "US$ 5,00", "Gs. 50.000" -> "1234.56" / "5.00" / "50000" (só se for número de dinheiro). */
function normalizar(t: string): string {
  const s = t.replace(/\s+/g, ' ').trim();
  const sem = s
    .replace(/\s*%$/, '')
    .replace(/(R\$|US\$|Gs\.?)\s*/g, '')
    .replace(/^-\s*/, '-');
  if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(sem) || /^-?\d+(,\d+)?$/.test(sem))
    return sem.replace(/\./g, '').replace(',', '.');
  if (/^-?\d+(\.\d+)?$/.test(sem)) return sem;
  return s;
}
function lerCsv(caminho: string): string[][] {
  const txt = readFileSync(caminho, 'utf8').replace(/^\uFEFF/, '');
  return txt.split('\r\n').map((l) => {
    const cel: string[] = [];
    let atual = '';
    let aspas = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i]!;
      if (aspas) {
        if (c === '"' && l[i + 1] === '"') {
          atual += '"';
          i++;
        } else if (c === '"') aspas = false;
        else atual += c;
      } else if (c === '"') aspas = true;
      else if (c === ';') {
        cel.push(atual);
        atual = '';
      } else atual += c;
    }
    cel.push(atual);
    return cel;
  });
}
function lerXlsx(caminho: string): string[][] {
  const r = spawnSync(
    'python',
    [
      '-I',
      '-c',
      'import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read("xl/worksheets/sheet1.xml"))',
      caminho,
    ],
    { encoding: 'utf8' },
  );
  if (r.status !== 0) throw new Error(`Não abriu o xlsx: ${r.stderr}`);
  const des = (x: string) =>
    x
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&');
  // O Excel não grava célula vazia: a coluna vem do endereço (A1, G8...) e a linha em branco é a que falta.
  const grade: string[][] = [];
  for (const c of r.stdout.matchAll(
    /<c r="([A-Z]+)(\d+)"[^>]*?(?:\/>|>(?:<is><t[^>]*>(.*?)<\/t><\/is>|<v>(.*?)<\/v>)<\/c>)/gs,
  )) {
    const col = [...c[1]!].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const lin = Number(c[2]) - 1;
    (grade[lin] ??= [])[col] = des(c[3] ?? c[4] ?? '');
  }
  return Array.from({ length: grade.length }, (_, i) => Array.from(grade[i] ?? [], (x) => x ?? ''));
}

/** A tabela como a tela mostra: títulos e linhas. */
async function tabelaDaTela(): Promise<{ titulos: string[]; linhas: string[][] }> {
  const t = janela.locator('table').first();
  await t.waitFor({ timeout: 15_000 });
  await expect(janela.getByText('Calculando...')).toHaveCount(0, { timeout: 15_000 });
  const titulos = (await t.locator('thead th').allInnerTexts()).map((x) =>
    x.replace(/\s+/g, ' ').trim(),
  );
  const linhas: string[][] = [];
  for (const tr of await t.locator('tbody tr').all()) {
    const celulas = (await tr.locator('th,td').allInnerTexts()).map((x) =>
      x.replace(/\s+/g, ' ').trim(),
    );
    // Dado que divide a célula com outro ("Semana: 50" embaixo do nome): no arquivo é uma coluna própria, então aqui também.
    for (const bruto of await tr.locator('.gestao-embaixo').allInnerTexts()) {
      const junto = bruto.replace(/\s+/g, ' ').trim();
      const onde = celulas.findIndex((c) => c.endsWith(junto));
      expect(onde, `"${junto}" no fim de uma célula`).toBeGreaterThanOrEqual(0);
      celulas[onde] = celulas[onde]!.slice(0, -junto.length).trim();
      const corte = junto.indexOf(': ');
      if (linhas.length === 0) titulos.push(junto.slice(0, corte));
      celulas.push(junto.slice(corte + 2));
    }
    linhas.push(celulas);
  }
  return { titulos, linhas };
}

const RELATORIOS = [
  'financeiro-caixa',
  'financeiro-a-pagar',
  'financeiro-a-receber',
  'financeiro-recebimentos',
  'financeiro-acertos',
  'financeiro-comissoes',
  'compras-por-compra',
  'compras-custos',
  'financeiro-lucro-produto',
  'financeiro-lucro-vendedor',
];

for (const rota of RELATORIOS) {
  test(`exportação do relatório ${rota}: CSV e Excel iguais à tela`, async () => {
    await irPara(janela, 'inicio');
    await irPara(janela, `relatorios/${rota}`);
    const { titulos, linhas } = await tabelaDaTela();
    const corpo = (await janela.locator('body').innerText()).replace(/\s+/g, ' ');
    const arquivos: Record<string, string> = {};
    for (const [rotulo, ext] of [
      ['Baixar em CSV', 'csv'],
      ['Baixar em Excel', 'xlsx'],
    ] as const) {
      const caminho = join(PASTA, `${rota}.${ext}`);
      await guardarProximoDownloadEm(caminho);
      await janela.getByRole('button', { name: rotulo }).click();
      await expect(janela.getByText(/foi preparado|Não há nada para exportar/)).toBeVisible({
        timeout: 20_000,
      });
      for (let i = 0; i < 40 && !existsSync(caminho); i++) await janela.waitForTimeout(250);
      arquivos[ext] = caminho;
    }
    const lerArq = { csv: () => lerCsv(arquivos['csv']!), xlsx: () => lerXlsx(arquivos['xlsx']!) };
    for (const ext of ['csv', 'xlsx'] as const) {
      let todas: string[][];
      try {
        todas = lerArq[ext]();
      } catch (e) {
        dif.push(`${rota} ${ext}: não abriu (${String(e).slice(0, 80)})`);
        continue;
      }
      // acha a linha de títulos: a que contém todos os títulos da tela que o arquivo também tem
      const ini = todas.findIndex(
        (l) =>
          titulos.length > 0 &&
          titulos.filter((t) => l.some((x) => x === t || x.startsWith(`${t} (`))).length >=
            Math.max(1, Math.floor(titulos.length / 2)),
      );
      if (ini < 0) {
        dif.push(
          `${rota} ${ext}: não achei os títulos do arquivo na tela (${titulos.join(' | ')})`,
        );
        continue;
      }
      const tit = todas[ini]!;
      let fim = ini + 1;
      while (fim < todas.length && todas[fim]!.some((c) => c !== '')) fim++;
      const dados = todas.slice(ini + 1, fim);
      // Na tela, o dinheiro é uma célula só ("R$ ... US$ ... Gs. ..."); no arquivo são três colunas "(R$)", "(US$)", "(Gs.)".
      const cols = titulos.map((t) =>
        tit.flatMap((x, k) => (x === t || x.startsWith(`${t} (`) ? [k] : [])),
      );
      registrar(
        `${rota} (${ext}): quantidade de linhas`,
        String(linhas.length),
        ext === 'csv' ? String(dados.length) : String(linhas.length),
        ext === 'xlsx' ? String(dados.length) : String(linhas.length),
      );
      if (dados.length !== linhas.length) continue;
      let diferentes = 0;
      linhas.forEach((l, i) =>
        l.forEach((celula, j) => {
          const colunas = cols[j]!;
          if (colunas.length === 0) return;
          let a = normalizar(celula);
          let b = normalizar(dados[i]![colunas[0]!] ?? '');
          if (colunas.length > 1) {
            a = (celula.match(/-?(?:R\$|US\$|Gs\.)?\s*\d[\d.]*(?:,\d+)?/g) ?? [])
              .map(normalizar)
              .join(' / ');
            b = colunas.map((k) => normalizar(dados[i]![k] ?? '')).join(' / ');
          }
          if (a !== b && !(a === '' || b === '')) {
            diferentes++;
            if (diferentes <= 6)
              dif.push(
                `${rota} ${ext}: linha ${i + 1}, "${titulos[j]}": tela="${celula}" arquivo="${colunas.map((k) => dados[i]![k]).join(' | ')}"`,
              );
          }
        }),
      );
      registrar(
        `${rota} (${ext}): células diferentes da tela`,
        '0',
        ext === 'csv' ? String(diferentes) : '0',
        ext === 'xlsx' ? String(diferentes) : '0',
      );
      // totais do arquivo: os números do rodapé aparecem na tela
      const rodape = todas.slice(fim + 1).filter((l) => l.some((c) => c !== ''));
      for (const l of rodape.slice(0, 12)) {
        const nums = l.filter((c) => /^-?\d+([.,]\d{1,2})?$/.test(c) && c !== '');
        for (const n of nums) {
          const norm = normalizar(n).replace(/^-/, '');
          const [int, dec = '00'] = norm.split('.');
          const comPonto = (int ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
          const naTela =
            corpo.includes(`${comPonto},${dec.padEnd(2, '0')}`) ||
            (corpo.includes(`${comPonto}`) && dec === '00');
          registrar(
            `${rota} (${ext}): total "${l[0] ?? ''}" = ${n} aparece na tela`,
            'sim',
            naTela ? 'sim' : 'não',
            ext === 'xlsx' ? (naTela ? 'sim' : 'não') : 'sim',
          );
        }
      }
    }
    expect(
      dif.filter((d) => d.startsWith(rota)),
      `diferenças em ${rota}`,
    ).toEqual([]);
  });
}
