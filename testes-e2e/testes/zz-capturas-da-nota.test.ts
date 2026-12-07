import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, irPara, type AppAberto } from '../apoio';
import { criarMassaDoManual, PESSOAS_DO_MANUAL } from '../massa-do-manual';

// Capturas do "antes" e do "depois" de imprimir a nota da maleta (issue #406): a lista de Maletas, a ficha da
// representante de exemplo e a folha que vai para a impressora. Em espanhol, a 1366 x 768, contra o banco e a API de
// teste isolados do e2e, com dados de exemplo FICTÍCIOS. Nunca roda contra a produção.
// Só roda com CORONA_CAPTURAS apontando para uma pasta fora do git; CORONA_CAPTURAS_PREFIXO dá o começo do nome.
//   PowerShell: $env:CORONA_CAPTURAS='C:/Projetos/Corona-Prints/2026-12-07'; $env:CORONA_CAPTURAS_PREFIXO='nota-depois'
//               npm run e2e -- zz-capturas-da-nota
// A janela de impressão do Windows é do próprio Windows e travaria o teste: aqui o `print` da janela escondida é trocado
// por um que só a mostra, e a foto é da folha exatamente como ela iria para a impressora.
test.describe.configure({ mode: 'serial' });
test.use({ actionTimeout: 15_000 });

const PASTA = process.env['CORONA_CAPTURAS'];
const PREFIXO = process.env['CORONA_CAPTURAS_PREFIXO'] ?? 'nota';

let sessao: AppAberto | undefined;
test.afterEach(async () => {
  await sessao?.app.close().catch(() => undefined);
  sessao = undefined;
});

async function foto(janela: Page, nome: string): Promise<void> {
  await janela.waitForTimeout(1200);
  await janela.screenshot({ path: join(PASTA as string, `${PREFIXO}-${nome}.png`) });
}

test('capturas de imprimir la nota de la maleta, en español a 1366 x 768', async () => {
  test.skip(!PASTA, 'Defina CORONA_CAPTURAS (uma pasta fora do git) para tirar as capturas.');
  test.setTimeout(900_000);
  mkdirSync(PASTA as string, { recursive: true });

  await criarMassaDoManual();

  sessao = await abrirOApp('es');
  const { app, janela } = sessao;
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    w?.setContentSize(1366, 768);
    w?.center();
    w?.show();
    w?.focus();
  });
  await janela.getByLabel('Usuario').fill(DONA.login);
  await janela.getByLabel('Contraseña', { exact: true }).fill(DONA.senhaNova);
  await janela.getByRole('button', { name: 'Entrar' }).click();
  await expect(botaoDaConta(janela)).toBeVisible();

  // 1. Lista de Maletas.
  await irPara(janela, 'maletas/lista');
  await expect(
    janela.getByRole('cell', { name: PESSOAS_DO_MANUAL.representanteDaMaleta.nome }).first(),
  ).toBeVisible();
  await foto(janela, 'maletas');

  // 2. Ficha da representante de exemplo.
  await irPara(janela, 'pessoas/vendedores');
  await janela
    .getByRole('row', { name: new RegExp(PESSOAS_DO_MANUAL.representanteDaMaleta.nome) })
    .getByRole('button')
    .first()
    .click();
  await expect(
    janela.getByRole('heading', { level: 1, name: PESSOAS_DO_MANUAL.representanteDaMaleta.nome }),
  ).toBeVisible();
  await foto(janela, 'ficha-do-representante');
  const bloco = janela.getByRole('heading', { name: 'Maletas abiertas' });
  if ((await bloco.count()) === 0) return; // "antes": a ficha ainda não tem o bloco.
  await bloco.scrollIntoViewIfNeeded();
  await foto(janela, 'ficha-maletas-abiertas');

  // 3. "Imprimir nota" na ficha: a janela escondida aparece no lugar da janela de impressão do Windows.
  await app.evaluate(({ app: programa }) => {
    programa.on('browser-window-created', (_evento, w) => {
      w.webContents.print = (_opcoes: unknown, terminar: (ok: boolean, motivo: string) => void) => {
        w.setContentSize(820, 1100);
        w.show();
        (globalThis as { terminarImpressao?: () => void }).terminarImpressao = () =>
          terminar(true, '');
      };
      // Sem impressora no computador do teste, a folha não chegaria ao print: finge uma.
      w.webContents.getPrintersAsync = (() =>
        Promise.resolve([{ name: 'Impresora de ejemplo' }])) as never;
    });
  });
  const folhaAbre = app.waitForEvent('window');
  await janela
    .getByRole('table', { name: /Maletas enviadas a este representante/ })
    .getByRole('button', { name: /Imprimir nota/ })
    .first()
    .click();
  const folha = await folhaAbre;
  await folha.waitForLoadState();
  await folha.waitForTimeout(1500);
  await folha.screenshot({ path: join(PASTA as string, `${PREFIXO}-folha-da-nota.png`) });
  await app.evaluate(() =>
    (globalThis as { terminarImpressao?: () => void }).terminarImpressao?.(),
  );
  await expect(janela.getByText('La nota fue a la impresora.')).toBeVisible();
  await foto(janela, 'ficha-depois-de-imprimir');
});
