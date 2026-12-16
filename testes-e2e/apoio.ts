import {
  _electron as electron,
  type ElectronApplication,
  type Locator,
  type Page,
} from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DONA, URL_DA_API } from './ambiente';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export interface AppAberto {
  app: ElectronApplication;
  janela: Page;
  /** Pasta onde o Windows "guardaria" os arquivos baixados neste teste. */
  pastaDeDownloads: string;
}

/**
 * Abre o Corona Gestão de verdade (Electron) com uma pasta de dados NOVA (sem sessão guardada), e faz o
 * Windows "guardar" os downloads numa pasta de teste, sem a janela de salvar.
 */
export async function abrirOApp(
  idioma: 'es' | 'pt' = 'pt',
  opcoes: { gravarVideoEm?: string; tamanho?: { width: number; height: number } } = {},
): Promise<AppAberto> {
  const dados = mkdtempSync(join(tmpdir(), 'corona-e2e-'));
  // O programa abre em espanhol; os testes procuram o texto em português, então o idioma é escolhido antes de abrir.
  writeFileSync(join(dados, 'idioma.txt'), idioma, 'utf8');
  const pastaDeDownloads = mkdtempSync(join(tmpdir(), 'corona-e2e-baixados-'));
  const app = await electron.launch({
    args: [join(raiz, 'apps', 'owner-app'), `--user-data-dir=${dados}`],
    env: { ...process.env, ELECTRON_ENABLE_LOGGING: '0' },
    // Só o vídeo do manual da dona grava (zz-manual-da-dona.test.ts); os outros testes não passam esta opção.
    ...(opcoes.gravarVideoEm
      ? {
          recordVideo: {
            dir: opcoes.gravarVideoEm,
            size: opcoes.tamanho ?? { width: 1366, height: 768 },
          },
        }
      : {}),
  });
  await app.evaluate(({ session }, pasta) => {
    session.defaultSession.on('will-download', (_evento, item) => {
      // Nome único por download: dois arquivos com o mesmo nome (o PDF em português e depois em espanhol) nunca disputam o
      // mesmo caminho enquanto o primeiro ainda está sendo escrito.
      item.setSavePath(`${pasta}/${Date.now()}-${item.getFilename()}`);
    });
  }, pastaDeDownloads);
  const janela = await app.firstWindow();
  await janela.waitForLoadState('domcontentloaded');
  // Sempre no tamanho de abertura do programa: num monitor menor (ou com o computador bloqueado) o Windows encolhe a janela.
  await app.evaluate(async ({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    if (!w) return;
    // O programa abre ocupando a tela toda (logo que fica pronto); nos testes a janela tem sempre o mesmo tamanho.
    if (!w.isVisible()) await new Promise<void>((pronto) => w.once('show', () => pronto()));
    if (w.isMaximized()) w.unmaximize();
    w.setSize(1200, 800);
  });
  return { app, janela, pastaDeDownloads };
}

export async function entrar(janela: Page, senha: string): Promise<void> {
  await janela.getByLabel('Usuário').fill(DONA.login);
  await janela.getByLabel('Senha', { exact: true }).fill(senha);
  await janela.getByRole('button', { name: 'Entrar' }).click();
}

export async function irPara(janela: Page, rota: string): Promise<void> {
  await janela.evaluate((r) => {
    window.location.hash = `/${r}`;
  }, rota);
}

/** Cliente mínimo da API, só para o teste preparar dados (a tela é o que se testa). */
export async function chamarApi<T = unknown>(
  metodo: 'GET' | 'POST' | 'PUT',
  caminho: string,
  token: string | null,
  corpo?: unknown,
  tipoDoApp: 'gestao' | 'vendas' = 'gestao',
): Promise<T> {
  const r = await fetch(`${URL_DA_API}${caminho}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      'X-App-Tipo': tipoDoApp,
      'X-App-Versao': '1.0.0',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  });
  if (!r.ok) throw new Error(`${metodo} ${caminho} -> ${r.status}: ${await r.text()}`);
  const corpoDaResposta = await r.text();
  return (corpoDaResposta ? JSON.parse(corpoDaResposta) : undefined) as T;
}

export async function tokenDaDona(): Promise<string> {
  const r = await chamarApi<{ tokenDeAcesso: string }>('POST', '/api/auth/login', null, {
    login: DONA.login,
    senha: DONA.senhaNova,
  });
  return r.tokenDeAcesso;
}

export function novoId(): string {
  return randomUUID();
}

/**
 * O botão da conta, no alto do Corona Gestão (a inicial e o nome; abre o menu com idioma e Sair). Aparece só depois de
 * entrar: serve também para conferir que a pessoa está dentro.
 */
export function botaoDaConta(janela: Page) {
  return janela.locator('.cs-cabecalho [aria-haspopup="menu"]');
}

/** Sai do Corona Gestão pelo menu da conta ("Sair" em português, "Salir" em espanhol). */
export async function sairDoGestao(janela: Page, rotulo: 'Sair' | 'Salir' = 'Sair'): Promise<void> {
  await botaoDaConta(janela).click();
  await janela.getByRole('menuitem', { name: rotulo }).click();
}

/** Troca o idioma depois de entrar, pelo menu da conta (a tela recarrega no mesmo lugar). */
export async function idiomaPeloMenuDaConta(
  janela: Page,
  idioma: 'Español' | 'Português',
): Promise<void> {
  await botaoDaConta(janela).click();
  await janela.getByRole('menuitemradio', { name: idioma }).click();
  await janela.waitForLoadState('domcontentloaded');
}

/**
 * Digita uma data num campo de data, tecla a tecla, como a pessoa faz (o `fill` põe a data inteira de uma vez e não
 * pega o campo que volta atrás no meio da digitação). A ordem dia/mês/ano segue o idioma do programa.
 */
export async function digitarData(janela: Page, campo: Locator, iso: string): Promise<void> {
  const [ano = '', mes = '', dia = ''] = iso.split('-');
  const ordem = await janela.evaluate(() =>
    new Intl.DateTimeFormat(navigator.language)
      .formatToParts(new Date(2000, 10, 22))
      .map((p) => p.type),
  );
  const parte: Record<string, string> = { day: dia, month: mes, year: ano };
  await campo.click({ position: { x: 8, y: 8 } });
  await campo.pressSequentially(ordem.map((t) => parte[t] ?? '').join(''), { delay: 100 });
}
