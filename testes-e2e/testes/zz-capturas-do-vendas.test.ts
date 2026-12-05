import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DONA, REPRESENTANTE } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, irPara } from '../apoio';
import {
  abrirOVendas,
  comecarASemana,
  entrarNoVendas,
  lerCodigo,
  trocarSenhaNoVendas,
  type VendasAberto,
} from '../apoio-do-vendas';
import { criarMassaDoVendas } from '../massa-do-vendas';
import { RedeDoVendas } from '../rede-do-vendas';

// Capturas do "antes" e do "depois" do visual do Corona Vendas (issue #398): as telas principais em espanhol, no
// computador (1366 x 768) e numa tela de celular (390 x 844, a página inteira), mais o Início do Corona Gestão para provar
// que ele não muda. Banco e API isolados do e2e, só dados de exemplo FICTÍCIOS. Nunca roda contra a produção.
// Só roda com CORONA_CAPTURAS apontando para uma pasta fora do git; CORONA_CAPTURAS_PREFIXO dá o começo do nome.
//   PowerShell: $env:CORONA_CAPTURAS='C:/Projetos/Corona-Prints/2026-12-05'; $env:CORONA_CAPTURAS_PREFIXO='0900-vendas-antes'
//               npm run e2e -- zz-capturas-do-vendas
// O teste conduz o programa em português (os rótulos que os outros testes usam) e troca para o espanhol (ES) só na hora
// de cada foto. Com CORONA_CAPTURAS_SO tirar só as telas da lista (separadas por vírgula), p. ex. 'inicio,maleta,acerto'.
test.describe.configure({ mode: 'serial' });
test.use({ actionTimeout: 15_000 });

const PASTA = process.env['CORONA_CAPTURAS'];
const PREFIXO = process.env['CORONA_CAPTURAS_PREFIXO'] ?? 'vendas';
const SO = process.env['CORONA_CAPTURAS_SO']?.split(',').map((s) => s.trim());
const SEMANA = 65;
// Só para comparar na aprovação do visual: CORONA_CAPTURAS_BARRA=vinho põe a barra de cima na cor do Gestão.
const BARRA_VINHO = `
:root[data-app='vendas'] .cs-cabecalho { background: var(--cor-vinho); color: var(--cor-champanhe); }
:root[data-app='vendas'] .cs-cabecalho__marca { color: var(--cor-ouro-claro); }
:root[data-app='vendas'] .cs-cabecalho__app { border: 1px solid var(--cor-ouro-claro); background: transparent;
  color: var(--cor-champanhe); }
:root[data-app='vendas'] .cs-cabecalho :focus-visible { outline-color: var(--cor-champanhe); }`;

let vendas: VendasAberto | undefined;
let rede: RedeDoVendas | undefined;

test.afterAll(async () => {
  await vendas?.app.close().catch(() => undefined);
  await rede?.desligar().catch(() => undefined);
});

async function tamanho(v: VendasAberto, largura: number, altura: number): Promise<void> {
  // Janela maximizada não muda de tamanho: tira do máximo e confere a largura da página até bater.
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    await v.app.evaluate(
      ({ BrowserWindow }, [l, a]) => {
        const w = BrowserWindow.getAllWindows()[0];
        if (w?.isMaximized()) w.unmaximize();
        if (w?.isFullScreen()) w.setFullScreen(false);
        // A janela de verdade não deixa ficar menor que 900 px; só para a foto de celular o mínimo afrouxa.
        w?.setMinimumSize(320, 480);
        w?.setContentSize(l as number, a as number);
        w?.center();
      },
      [largura, altura],
    );
    await v.janela.waitForTimeout(700);
    const larguraDaPagina = await v.janela.evaluate(() => window.innerWidth);
    if (Math.abs(larguraDaPagina - largura) <= 20) return;
  }
  throw new Error(`A janela não ficou com ${largura} px de largura.`);
}

/** Troca para o espanhol, fotografa no computador e no celular e volta ao português (para o teste seguir). */
async function capturar(v: VendasAberto, nome: string, jaEmEspanhol = false): Promise<void> {
  if (SO && !SO.includes(nome)) return;
  const { janela } = v;
  if (!jaEmEspanhol) {
    await janela.getByText('ES', { exact: true }).first().click();
    await janela.waitForTimeout(900);
  }
  await janela.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await janela.evaluate(() => window.scrollTo(0, 0));
  await janela.screenshot({ path: join(PASTA as string, `${PREFIXO}-${nome}-1366.png`) });
  await tamanho(v, 390, 844);
  await janela.evaluate(() => window.scrollTo(0, 0));
  // O relatório é uma janela por cima da tela (rola por dentro): a foto é só da janela.
  await janela.screenshot({
    path: join(PASTA as string, `${PREFIXO}-${nome}-390.png`),
    fullPage: nome !== 'relatorio',
  });
  await tamanho(v, 1366, 768);
  if (jaEmEspanhol) return;
  await janela.getByText('PT', { exact: true }).first().click();
  await janela.waitForTimeout(500);
}

/** Volta até a tela principal (da ficha do cliente o Voltar leva antes à lista; um aviso de saída é confirmado). */
async function voltarAoPrincipal(janela: Page): Promise<void> {
  const principal = janela.getByRole('heading', { name: 'Gerenciamento Semanal' });
  for (let i = 0; i < 3 && !(await principal.isVisible()); i++) {
    await janela.getByRole('button', { name: 'Voltar' }).first().click();
    await janela.waitForTimeout(600);
    const aviso = janela.getByRole('dialog');
    if (await aviso.isVisible().catch(() => false)) {
      await aviso.getByRole('button').last().click();
    }
  }
  await expect(principal).toBeVisible();
}

test('capturas do visual do Corona Vendas, en español, no computador e no celular', async () => {
  test.skip(!PASTA, 'Defina CORONA_CAPTURAS (uma pasta fora do git) para tirar as capturas.');
  test.setTimeout(900_000);
  mkdirSync(PASTA as string, { recursive: true });

  rede = await RedeDoVendas.ligar();
  const m = await criarMassaDoVendas('Ejemplo');
  // Mais duas clientes de exemplo, para a lista não ter uma linha só.
  for (const nome of ['María Ejemplo', 'Rosa Ejemplo']) {
    await chamarApi('POST', '/api/dona/clientes', m.token, {
      nome,
      vendedorResponsavelId: m.vendedorId,
    });
  }

  // Início do Corona Gestão (tem de ficar igual antes e depois).
  if (!SO || SO.includes('gestao-inicio')) {
    const gestao = await abrirOApp('es');
    try {
      await gestao.app.evaluate(({ BrowserWindow }) => {
        const w = BrowserWindow.getAllWindows()[0];
        w?.setContentSize(1366, 768);
        w?.center();
      });
      await gestao.janela.getByLabel('Usuario').fill(DONA.login);
      await gestao.janela.getByLabel('Contraseña', { exact: true }).fill(DONA.senhaNova);
      await gestao.janela.getByRole('button', { name: 'Entrar' }).click();
      await expect(botaoDaConta(gestao.janela)).toBeVisible();
      await irPara(gestao.janela, 'inicio');
      await expect(gestao.janela.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await gestao.janela.waitForTimeout(1500);
      await gestao.janela.screenshot({
        path: join(PASTA as string, `${PREFIXO}-gestao-inicio-1366.png`),
      });
    } finally {
      await gestao.app.close();
    }
  }

  vendas = await abrirOVendas('pt');
  const v = vendas;
  const { janela } = v;
  await tamanho(v, 1366, 768);
  await janela.waitForTimeout(1000);
  if (process.env['CORONA_CAPTURAS_BARRA'] === 'vinho') {
    // A política de segurança do programa não aceita <style> injetado; uma folha montada por código, sim.
    await janela.evaluate((css) => {
      const folha = new CSSStyleSheet();
      folha.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, folha];
    }, BARRA_VINHO);
  }
  await capturar(v, 'entrada');

  await entrarNoVendas(janela, m.login, m.senhaTemporaria);
  await expect(janela.getByLabel('Senha nova', { exact: true })).toBeVisible();
  await capturar(v, 'troca-de-senha');
  await trocarSenhaNoVendas(janela, REPRESENTANTE.senhaNova);
  await expect(janela.getByRole('heading', { name: 'Gerenciamento Semanal' })).toBeVisible();
  await capturar(v, 'primeira-semana');
  await comecarASemana(janela, SEMANA);

  // Venda (Novo Pedido) com duas linhas lidas pelo leitor.
  await janela.getByRole('button', { name: 'Novo Pedido' }).click();
  await expect(janela.getByRole('button', { name: 'Escolher' }).first()).toBeVisible();
  await capturar(v, 'escolher-cliente');
  await janela
    .getByRole('listitem')
    .filter({ hasText: m.nomeDaCliente })
    .getByRole('button', { name: 'Escolher' })
    .click();
  await expect(janela.getByText(m.nomeDaCliente, { exact: true })).toBeVisible();
  await janela.getByLabel('Maleta', { exact: true }).selectOption({ index: 1 });
  await lerCodigo(janela, 'Ler o código da peça', m.codigoDoColar);
  await lerCodigo(janela, 'Ler o código da peça', m.codigoDoColar);
  await lerCodigo(janela, 'Ler o código da peça', m.codigoDaPulseira);
  await expect(janela.getByText('Total de itens: 3', { exact: false })).toBeVisible();
  await capturar(v, 'venda');
  await janela.getByRole('button', { name: 'Finalizar pedido' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(janela.getByText(/Pedido 0000065-01 finalizado\./)).toBeVisible();
  await voltarAoPrincipal(janela);
  await janela.waitForTimeout(1500);
  await capturar(v, 'inicio');

  // Maleta.
  await janela.getByRole('button', { name: 'Maletas', exact: true }).click();
  await expect(janela.getByRole('heading', { level: 1 })).toBeVisible();
  await capturar(v, 'maleta');
  await voltarAoPrincipal(janela);

  // Reposição e Troca (a troca começa pela escolha do pedido).
  await janela.getByRole('button', { name: 'Reposição', exact: true }).click();
  await expect(janela.getByRole('heading', { level: 1 })).toBeVisible();
  await capturar(v, 'reposicao');
  await voltarAoPrincipal(janela);
  await janela.getByRole('button', { name: 'Troca', exact: true }).click();
  await expect(janela.getByRole('heading', { level: 1 })).toBeVisible();
  await janela.waitForTimeout(1000);
  await capturar(v, 'troca');
  await voltarAoPrincipal(janela);

  // Acerto (Cobrança): o pedido escolhido, a devolução lida e a forma de pagamento.
  await janela.getByRole('button', { name: 'Cobrança', exact: true }).click();
  await expect(janela.getByRole('button', { name: 'Escolher' })).toBeVisible();
  await capturar(v, 'cobranca-lista');
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await expect(janela.getByText(`Pedido 0000065-01 · ${m.nomeDaCliente}`).first()).toBeVisible();
  await lerCodigo(janela, 'Ler o código da peça devolvida', m.codigoDoColar);
  await capturar(v, 'acerto');
  await janela.getByRole('button', { name: 'Concluir devolução' }).first().click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Concluir devolução' }).click();
  await janela.getByRole('tab', { name: 'Forma de Pagamento' }).click();
  await janela.getByLabel('Dinheiro', { exact: true }).fill('100,00');
  await capturar(v, 'acerto-pagamento');
  await janela.getByRole('button', { name: 'Salvar acerto' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Salvar acerto' }).click();
  await expect(janela.getByText('Acerto salvo.')).toBeVisible();
  await voltarAoPrincipal(janela);

  // Clientes: a lista, a ficha de uma cliente e o formulário de cliente novo.
  await janela.getByRole('button', { name: 'Clientes', exact: true }).click();
  await expect(janela.getByText(m.nomeDaCliente).first()).toBeVisible();
  await capturar(v, 'clientes');
  await janela
    .getByRole('row')
    .filter({ hasText: m.nomeDaCliente })
    .getByRole('button', { name: 'Abrir' })
    .click();
  await expect(janela.getByRole('button', { name: 'Lançar pagamento' }).first()).toBeVisible();
  await capturar(v, 'cliente-ficha');
  await voltarAoPrincipal(janela);
  await janela.getByRole('button', { name: 'Clientes', exact: true }).click();
  await janela.getByRole('button', { name: 'Novo cliente' }).first().click();
  await expect(janela.getByText('Novo cliente').first()).toBeVisible();
  await capturar(v, 'formulario');
  await voltarAoPrincipal(janela);

  // Pesquisa pelo nome.
  await janela.getByLabel('Pesquisar', { exact: true }).fill('Ejemplo');
  await janela.getByLabel('Pesquisar', { exact: true }).press('Enter');
  await expect(janela.getByRole('heading', { level: 1 })).not.toHaveText('Gerenciamento Semanal');
  await janela.waitForTimeout(1000);
  await capturar(v, 'pesquisa');
  await voltarAoPrincipal(janela);

  // Totais da semana e o relatório da semana.
  await janela.getByRole('tab', { name: 'Totais' }).click();
  await expect(janela.getByRole('button', { name: 'Relatório da semana' })).toBeVisible();
  await capturar(v, 'totais');
  // O relatório cobre a tela inteira (inclusive o ES | PT do alto): troca para o espanhol antes de abrir.
  await janela.getByText('ES', { exact: true }).first().click();
  await janela.getByRole('button', { name: 'Informe de la semana' }).click();
  await janela.waitForTimeout(2000);
  await capturar(v, 'relatorio', true);
});
