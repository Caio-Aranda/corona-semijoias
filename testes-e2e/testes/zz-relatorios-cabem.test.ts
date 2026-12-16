import { expect, test } from '@playwright/test';
import { NOMES_DOS_RELATORIOS } from '../../apps/owner-app/src/shared/relatorios';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, entrar, irPara } from '../apoio';
import { tokenDaDonaPronta } from '../massa-do-acerto';

// "Acertos por representante e semana" tem 13 colunas, quase todas de dinheiro: não cabe no monitor da loja.
const AINDA_ROLAM = ['financeiro-acertos'];

test('na tela da loja (1366 px) os relatórios cabem sem rolar para o lado', async () => {
  test.setTimeout(300_000);
  await tokenDaDonaPronta();
  const { app, janela } = await abrirOApp();
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1366, 768));
  let comTabela = 0;
  for (const nome of NOMES_DOS_RELATORIOS.filter((r) => !AINDA_ROLAM.includes(r))) {
    await irPara(janela, 'inicio');
    await irPara(janela, `relatorios/${nome}`);
    await expect(janela.getByRole('heading', { level: 1 })).toBeVisible();
    const tabela = janela.locator('.gestao-tabela-do-relatorio');
    const apareceu = await tabela.waitFor({ timeout: 3_000 }).then(
      () => true,
      () => false,
    );
    if (!apareceu) continue;
    comTabela++;
    const sobra = await tabela.evaluate((e) => e.scrollWidth - e.clientWidth);
    expect.soft(sobra, `${nome} rola para o lado`).toBeLessThanOrEqual(0);
  }
  expect(comTabela).toBeGreaterThan(30);
  await app.close();
});
