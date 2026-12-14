import { expect, type ElectronApplication, type Page } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { idiomaPeloMenuDaConta } from './apoio';

// Conferências que valem para várias telas: a mesma tela em espanhol (sem português, sem "vos", sem texto cortado),
// o texto de um PDF feito pelo programa e as janelas do sistema (salvar como, imprimir) trocadas por fingimento.

const PASTA_DAS_TELAS = join(dirname(fileURLToPath(import.meta.url)), 'resultados', 'espanhol');

const PORTUGUES =
  /[ãõçêâ]|(?<![\p{L}])(com|uma|em|na|ou|nenhum|nenhuma|voltar|salvar|excluir|lida|lidas|estoque|fechamento|saída|troca|devolvida|devolvidas|loja|relatório|dinheiro|hoje|escolher|você|impressora|cobrança)(?![\p{L}])/iu;
const VOS =
  /(?<![\p{L}])(vos|tenés|podés|querés|sabés|debés|sos|elegí|ingresá|escribí|tocá|hacé|leé|guardá|revisá|confirmá|cerrá|buscá|mirá|andá|contá|registrá|agregá|seleccioná|esperá|probá|volvé|pedile|avisale)(?![\p{L}])/iu;

/** As linhas do texto que estão em português ou usam "vos". `dados` são os nomes criados pelo teste. */
export function problemasDeEspanhol(texto: string, dados: readonly string[] = []): string[] {
  const ignorar = [...dados, 'Português'].filter(Boolean).sort((a, b) => b.length - a.length);
  const linhas = texto
    .split('\n')
    .map((l) => ignorar.reduce((t, d) => t.split(d).join(''), l).trim())
    .filter((l) => PORTUGUES.test(l) || VOS.test(l));
  return [...new Set(linhas)];
}

export type Programa = 'gestao' | 'vendas';

/**
 * Troca o idioma do programa. No Corona Vendas a tela fica como está; no Corona Gestão a página recarrega (quem chama
 * volta à tela em que estava).
 */
export async function trocarIdioma(
  janela: Page,
  programa: Programa,
  idioma: 'Español' | 'Português',
): Promise<void> {
  if (programa === 'vendas') {
    // Pelo próprio elemento: o seletor pode estar atrás de uma janela de confirmação.
    await janela.evaluate((nome) => {
      const rotulo = [...document.querySelectorAll('label')].find(
        (l) => l.textContent?.trim() === nome,
      );
      if (!rotulo) throw new Error(`Não achei o idioma ${nome}`);
      rotulo.click();
    }, idioma);
  } else {
    await idiomaPeloMenuDaConta(janela, idioma);
  }
  await janela.waitForFunction(
    (prefixo) => document.documentElement.lang.startsWith(prefixo),
    idioma === 'Español' ? 'es' : 'pt',
  );
}

/** A tela de agora, já em espanhol: nada em português, nenhum "vos" e nenhum texto cortado. */
export async function conferirTelaEmEspanhol(
  janela: Page,
  programa: Programa,
  onde: string,
  dados: readonly string[] = [],
): Promise<void> {
  await janela.waitForTimeout(700);
  mkdirSync(PASTA_DAS_TELAS, { recursive: true });
  await janela.screenshot({
    path: join(PASTA_DAS_TELAS, `${programa}-${onde}.png`),
    fullPage: true,
  });
  const { texto, cortados } = await janela.evaluate(() => {
    const atributos = [...document.querySelectorAll('[aria-label], [placeholder], [title]')]
      .flatMap((e) => ['aria-label', 'placeholder', 'title'].map((a) => e.getAttribute(a)))
      .filter(Boolean);
    const cortados: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>(
      'button, th, td, label, legend, h1, h2, h3, a, span, p, dt, dd, li, strong',
    )) {
      if (e.clientWidth <= 1 || !e.textContent?.trim()) continue;
      const escondeSobra = ['hidden', 'clip'].includes(getComputedStyle(e).overflowX);
      const passou = e.scrollWidth > e.clientWidth + 2;
      if (passou && (escondeSobra || e.tagName === 'BUTTON'))
        cortados.push(`cortado: ${e.textContent.trim().slice(0, 80)}`);
    }
    if (document.documentElement.scrollWidth > window.innerWidth + 2)
      cortados.push('a página passa da largura da janela');
    return { texto: `${document.body.innerText}\n${atributos.join('\n')}`, cortados };
  });
  expect
    .soft(problemasDeEspanhol(texto, dados), `${onde}: texto em português ou "vos"`)
    .toEqual([]);
  expect.soft(cortados, `${onde}: texto cortado em espanhol`).toEqual([]);
}

/**
 * Vê a tela de agora em espanhol e volta ao português: nenhuma palavra em português, nenhum "vos" e nenhum texto
 * cortado. Guarda uma foto em `resultados/espanhol/` para olhar. Falha sem parar o teste (`expect.soft`).
 * `voltarAoLugar` reabre a tela depois de cada troca (o Corona Gestão recarrega a página ao trocar de idioma).
 */
export async function conferirEmEspanhol(
  janela: Page,
  programa: Programa,
  onde: string,
  dados: readonly string[] = [],
  voltarAoLugar?: () => Promise<void>,
): Promise<void> {
  await trocarIdioma(janela, programa, 'Español');
  await voltarAoLugar?.();
  await conferirTelaEmEspanhol(janela, programa, onde, dados);
  await trocarIdioma(janela, programa, 'Português');
  await voltarAoLugar?.();
}

/**
 * O texto de um PDF feito pelo Chromium (imprimir ou "Salvar em PDF" do Corona Vendas): as letras vêm como números da
 * fonte, dentro de blocos comprimidos; a tabela `ToUnicode` de cada fonte diz que letra é cada número.
 */
export function textoDoPdfDoChromium(caminho: string): string {
  const bruto = readFileSync(caminho).toString('latin1');
  const objetos = new Map<string, { dicionario: string; fluxo: string }>();
  for (const m of bruto.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) {
    const corpo = m[2] ?? '';
    const i = corpo.indexOf('stream');
    const dicionario = i < 0 ? corpo : corpo.slice(0, i);
    let fluxo = '';
    if (i >= 0) {
      const dados = corpo.slice(corpo.indexOf('\n', i) + 1, corpo.lastIndexOf('endstream'));
      fluxo = dicionario.includes('FlateDecode')
        ? inflateSync(Buffer.from(dados, 'latin1')).toString('latin1')
        : dados;
    }
    objetos.set(m[1] ?? '', { dicionario, fluxo });
  }
  const hexParaTexto = (hex: string) =>
    (hex.match(/.{4}/g) ?? []).map((h) => String.fromCharCode(parseInt(h, 16))).join('');
  const tabela = (cmap: string) => {
    const letras = new Map<number, string>();
    for (const bloco of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
      for (const par of (bloco[1] ?? '').matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g))
        letras.set(parseInt(par[1] ?? '', 16), hexParaTexto(par[2] ?? ''));
    for (const bloco of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
      for (const t of (bloco[1] ?? '').matchAll(
        /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g,
      )) {
        const [de, ate, base] = [t[1], t[2], t[3]].map((x) => parseInt(x ?? '', 16)) as [
          number,
          number,
          number,
        ];
        for (let c = de; c <= ate; c++) letras.set(c, String.fromCharCode(base + c - de));
      }
    return letras;
  };
  const fontes = new Map<string, Map<number, string>>();
  for (const { dicionario } of objetos.values()) {
    for (const bloco of dicionario.matchAll(/\/Font\s*<<([\s\S]*?)>>/g))
      for (const f of (bloco[1] ?? '').matchAll(/\/(F\d+)\s+(\d+) 0 R/g)) {
        const unicode = /\/ToUnicode\s+(\d+) 0 R/.exec(objetos.get(f[2] ?? '')?.dicionario ?? '');
        if (unicode) fontes.set(f[1] ?? '', tabela(objetos.get(unicode[1] ?? '')?.fluxo ?? ''));
      }
  }
  let texto = '';
  for (const { fluxo } of objetos.values()) {
    if (!/\bBT\b/.test(fluxo)) continue;
    let fonte: Map<number, string> | undefined;
    for (const m of fluxo.matchAll(/\/(F\d+)\s+[\d.]+\s+Tf|<([0-9A-Fa-f]+)>|\bET\b/g)) {
      if (m[1]) fonte = fontes.get(m[1]);
      else if (m[2])
        texto += (m[2].match(/.{4}/g) ?? []).map((h) => fonte?.get(parseInt(h, 16)) ?? '').join('');
      else texto += '\n';
    }
  }
  return texto;
}

/** A próxima janela "Salvar como" do programa responde sozinha com este caminho (nada abre na tela). */
export async function salvarComo(app: ElectronApplication, caminho: string): Promise<void> {
  await app.evaluate(({ dialog }, destino) => {
    dialog.showSaveDialog = () => Promise.resolve({ canceled: false, filePath: destino });
  }, caminho);
}

/**
 * Troca a impressora por fingimento, para nada sair em papel: sem impressora nenhuma, ou uma que "imprime" guardando a
 * folha num PDF. `impressora` falso = computador sem impressora.
 */
export async function fingirImpressora(
  app: ElectronApplication,
  folha: string | false,
): Promise<void> {
  await app.evaluate(({ BrowserWindow }, destino) => {
    const conteudo = BrowserWindow.getAllWindows()[0]?.webContents;
    if (!conteudo) throw new Error('Sem janela');
    const modelo = Object.getPrototypeOf(conteudo) as Record<string, unknown>;
    modelo['getPrintersAsync'] = () => Promise.resolve(destino ? [{ name: 'Fingida' }] : []);
    modelo['print'] = function (
      this: Electron.WebContents,
      opcoes: Electron.WebContentsPrintOptions,
      fim: (feito: boolean, motivo: string) => void,
    ) {
      if (!destino) return fim(false, 'Invalid printer settings');
      void this.printToPDF({ pageSize: 'A4', printBackground: opcoes.printBackground ?? false })
        .then((pdf) => process.getBuiltinModule('node:fs').writeFileSync(destino, pdf))
        .then(() => fim(true, ''));
    };
  }, folha);
}
