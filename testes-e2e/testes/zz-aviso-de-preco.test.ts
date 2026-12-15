import { expect, test } from '@playwright/test';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara, novoId } from '../apoio';
import { tokenDaDonaPronta } from '../massa-do-acerto';

// O custo maior que a venda e o preço de venda zerado avisam na tela, cabem na janela de 1200 px e nunca impedem de gravar.
test('custo maior que a venda e preço zerado avisam, e a dona grava do mesmo jeito', async () => {
  const token = await tokenDaDonaPronta();
  const marca = Date.now().toString(36);
  const nome = `Colar Aviso ${marca}`;
  const categoria = await chamarApi<{ id: string }>('POST', '/api/dona/categorias', token, {
    id: novoId(),
    nome: `Categoria Aviso ${marca}`,
  });
  const peca = await chamarApi<{ id: string }>('POST', '/api/dona/produtos', token, {
    id: novoId(),
    nome,
    categoriaId: categoria.id,
    precoVenda: '30.00',
    precoCusto: '10.00',
    codigos: [{ codigo: `AV-${marca}`, tipo: 'LOJA', principal: true }],
  });
  const naApi = () =>
    chamarApi<{ precoVenda: string; precoCusto: string }>(
      'GET',
      `/api/dona/produtos/${peca.id}`,
      token,
    );
  const { app, janela } = await abrirOApp();
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1200, 800));
  const semRolarDeLado = () =>
    janela.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  await irPara(janela, 'estoque/receber-compra');
  await janela.getByLabel('Código da peça ou nome').fill(`AV-${marca}`);
  await janela.getByLabel('Código da peça ou nome').press('Enter');
  const custoDaCompra = janela.getByLabel(`Custo de cada peça de ${nome}`);
  await custoDaCompra.fill('30,00');
  await expect(janela.getByText(/^Confira:/)).toHaveCount(0);
  await custoDaCompra.fill('30,01');
  await expect(janela.getByText(/o custo é maior que o preço de venda/)).toBeVisible();
  expect(await semRolarDeLado()).toBe(true);
  await janela.screenshot({ path: test.info().outputPath('compra.png'), fullPage: true });
  await janela.getByRole('button', { name: `Tirar ${nome} da compra` }).click();

  await irPara(janela, 'cadastros/produtos');
  await janela
    .getByLabel(/^Buscar/)
    .first()
    .fill(nome);
  await janela
    .getByRole('row', { name: new RegExp(nome) })
    .getByRole('button', { name: 'Abrir cadastro' })
    .click();
  await expect(janela.getByLabel('Preço de custo')).toHaveValue('10,00');
  await janela.getByLabel('Preço de custo').fill('45');
  const aviso = janela.getByText(/o custo é maior que o preço de venda/);
  await expect(aviso).toBeVisible();
  // Na barra presa no pé da janela: aparece inteiro sem a dona precisar rolar.
  await expect(aviso).toBeInViewport({ ratio: 1 });
  expect(await semRolarDeLado()).toBe(true);
  await janela.getByLabel('Preço de custo').scrollIntoViewIfNeeded();
  await janela.screenshot({ path: test.info().outputPath('ficha.png') });
  await janela.getByLabel('Preço de venda').fill('0');
  await expect(janela.getByText(/o preço de venda está zerado/)).toBeVisible();
  await janela.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(janela.getByText(`Os dados de ${nome} foram salvos.`)).toBeVisible();
  expect(await naApi()).toMatchObject({ precoVenda: '0.00', precoCusto: '45.00' });
  await app.close();
});
