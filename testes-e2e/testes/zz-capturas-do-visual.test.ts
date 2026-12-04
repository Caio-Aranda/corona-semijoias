import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DONA, REPRESENTANTE } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, irPara, novoId, type AppAberto } from '../apoio';
import { abrirOVendas, entrarNoVendas } from '../apoio-do-vendas';
import { tokenDaDonaPronta } from '../massa-do-acerto';
import { criarMassaDoManual, PESSOAS_DO_MANUAL } from '../massa-do-manual';
import { RedeDoVendas } from '../rede-do-vendas';

// Capturas do "antes" e do "depois" do visual do Corona Gestão (issue #394): as mesmas telas, em espanhol, a 1366 x 768,
// contra o banco e a API de teste isolados do e2e, com dados de exemplo FICTÍCIOS. Nunca roda contra a produção.
// Só roda com CORONA_CAPTURAS apontando para uma pasta fora do git; CORONA_CAPTURAS_PREFIXO dá o começo do nome do arquivo.
//   PowerShell: $env:CORONA_CAPTURAS='C:/Projetos/Corona-Prints/2026-12-04'; $env:CORONA_CAPTURAS_PREFIXO='1500-gestao-antes'
//               npm run e2e -- zz-capturas-do-visual
test.describe.configure({ mode: 'serial' });
test.use({ actionTimeout: 15_000 });

const PASTA = process.env['CORONA_CAPTURAS'];
const PREFIXO = process.env['CORONA_CAPTURAS_PREFIXO'] ?? 'gestao';

let sessao: AppAberto | undefined;
test.afterEach(async () => {
  await sessao?.app.close().catch(() => undefined);
  sessao = undefined;
});

function hojeEmSaoPaulo(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

/** Um pouco mais de movimento para as listas não ficarem vazias: mais duas representantes e lançamentos no caixa. */
async function maisDadosDeExemplo(): Promise<void> {
  const token = await tokenDaDonaPronta();
  for (const nome of ['Beatriz Ejemplo', 'Carla Ejemplo']) {
    await chamarApi('POST', '/api/dona/vendedores', token, { nome, semLimite: true });
  }
  try {
    // Uma semana com o dia de hoje, para o Painel da semana e o Início terem semana aberta nas capturas.
    const hoje = new Date(`${hojeEmSaoPaulo()}T12:00:00Z`);
    const segunda = new Date(hoje);
    segunda.setUTCDate(hoje.getUTCDate() - ((hoje.getUTCDay() + 6) % 7));
    const domingo = new Date(segunda);
    domingo.setUTCDate(segunda.getUTCDate() + 6);
    await chamarApi('POST', '/api/dona/semanas', token, {
      id: novoId(),
      numero: 90,
      inicio: segunda.toISOString().slice(0, 10),
      fim: domingo.toISOString().slice(0, 10),
    });
  } catch (e) {
    console.warn('[capturas] a semana de hoje não entrou:', e);
  }
  try {
    const entrada = await chamarApi<{ id: string }>('POST', '/api/dona/caixa/categorias', token, {
      id: novoId(),
      nome: 'Ventas en la tienda (ejemplo)',
      tipo: 'ENTRADA',
    });
    const saida = await chamarApi<{ id: string }>('POST', '/api/dona/caixa/categorias', token, {
      id: novoId(),
      nome: 'Gastos de la tienda (ejemplo)',
      tipo: 'SAIDA',
    });
    const data = hojeEmSaoPaulo();
    for (const [tipo, categoriaId, valor, descricao] of [
      ['ENTRADA', entrada.id, '850.00', 'Venta en la tienda (ejemplo)'],
      ['SAIDA', saida.id, '120.50', 'Cajas de regalo (ejemplo)'],
      ['ENTRADA', entrada.id, '310.00', 'Venta en la tienda (ejemplo)'],
    ] as const) {
      await chamarApi('POST', '/api/dona/caixa/lancamentos', token, {
        id: novoId(),
        tipo,
        valor,
        forma: 'DINHEIRO',
        categoriaId,
        data,
        descricao,
      });
    }
  } catch (e) {
    // O caixa é só enfeite das capturas: se a API recusar, a tela aparece vazia e as outras capturas seguem.
    console.warn('[capturas] lançamentos do caixa não entraram:', e);
  }
}

async function foto(janela: Page, nome: string): Promise<void> {
  await janela.waitForTimeout(1200);
  await janela.screenshot({ path: join(PASTA as string, `${PREFIXO}-${nome}.png`) });
}

async function abrir(janela: Page, rota: string, nome: string): Promise<void> {
  await irPara(janela, rota);
  await expect(janela.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await janela.evaluate(() => window.scrollTo(0, 0));
  await foto(janela, nome);
}

test('capturas do visual do Corona Gestão (y el Corona Vendas), en español a 1366 x 768', async () => {
  test.skip(!PASTA, 'Defina CORONA_CAPTURAS (uma pasta fora do git) para tirar as capturas.');
  test.setTimeout(900_000);
  mkdirSync(PASTA as string, { recursive: true });

  await criarMassaDoManual();
  await maisDadosDeExemplo();

  sessao = await abrirOApp('es');
  const { janela } = sessao;
  await sessao.app.evaluate(({ BrowserWindow }) => {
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

  await abrir(janela, 'inicio', 'inicio');
  // O menu da conta aberto (nome, tipo de conta, idioma e Salir).
  await botaoDaConta(janela).click();
  await expect(janela.getByRole('menu')).toBeVisible();
  await foto(janela, 'menu-da-conta');
  await janela.keyboard.press('Escape');
  // O Esc devolve o foco ao botão da conta; sem o foco, as outras fotos mostram a tela como a dona a vê com o mouse.
  await janela.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await abrir(janela, 'painel/semana', 'painel-da-semana');
  await abrir(janela, 'maletas/lista', 'maletas');
  await abrir(janela, 'maletas/montar', 'montar-maleta');
  await abrir(janela, 'cadastros/produtos', 'produtos');
  await abrir(janela, 'areas/vendas', 'relatorios');
  await abrir(janela, 'financeiro/caixa', 'caixa');
  await abrir(janela, 'pessoas/vendedores', 'vendedores');
  await janela.getByRole('button', { name: 'Nuevo representante' }).click();
  await foto(janela, 'formulario-de-cadastro');

  // O menu inteiro, sem a rolagem: a coluna cresce só para a foto.
  await irPara(janela, 'maletas/lista');
  await expect(janela.getByRole('heading', { level: 1 }).first()).toBeVisible();
  const menu = janela.getByRole('navigation').first();
  await menu.evaluate((e) => {
    (e as HTMLElement).style.maxHeight = 'none';
    (e as HTMLElement).style.position = 'static';
    (e as HTMLElement).style.maskImage = 'none';
  });
  await janela.waitForTimeout(600);
  await menu.screenshot({ path: join(PASTA as string, `${PREFIXO}-menu.png`) });
  await sessao.app.close();
  sessao = undefined;

  // Corona Vendas: tem que ficar igual. Entrada e tela principal da representante de exemplo.
  const rede = await RedeDoVendas.ligar();
  const vendas = await abrirOVendas('pt');
  try {
    await vendas.app.evaluate(({ BrowserWindow }) => {
      const w = BrowserWindow.getAllWindows()[0];
      w?.setContentSize(1366, 768);
      w?.center();
    });
    await vendas.janela.waitForTimeout(1500);
    await vendas.janela.screenshot({
      path: join(PASTA as string, `${PREFIXO}-vendas-entrada.png`),
    });
    await entrarNoVendas(
      vendas.janela,
      PESSOAS_DO_MANUAL.representanteDaMaleta.login,
      REPRESENTANTE.senhaNova,
    );
    await vendas.janela.waitForTimeout(6000);
    await vendas.janela.screenshot({
      path: join(PASTA as string, `${PREFIXO}-vendas-principal.png`),
    });
  } finally {
    await vendas.app.close();
    await rede.desligar();
  }
});
