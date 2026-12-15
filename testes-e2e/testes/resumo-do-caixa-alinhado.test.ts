import { expect, test } from '@playwright/test';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, entrar, irPara } from '../apoio';
import { tokenDaDonaPronta } from '../massa-do-acerto';

// O resumo do caixa (e os outros cartões "rótulo e valor") mostra cada valor ao lado do seu rótulo, nos dois tamanhos de janela.
// Antes: a 1200 px os rótulos e os valores se embaralhavam (o valor de "Entradas" caía na linha de baixo e o de "Saídas"
// ficava embaixo do rótulo "Entradas"), e a dona lia o número errado.
test('o resumo do caixa põe cada valor ao lado do rótulo dele, a 1200 e a 1366 px', async () => {
  await tokenDaDonaPronta();
  const { app, janela } = await abrirOApp();
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
  for (const [largura, altura] of [
    [1200, 800],
    [1366, 768],
  ] as const) {
    await app.evaluate(
      ({ BrowserWindow }, [l, a]) => BrowserWindow.getAllWindows()[0]?.setSize(l!, a!),
      [largura, altura],
    );
    await irPara(janela, 'inicio');
    await irPara(janela, 'financeiro/caixa');
    await janela.locator('.gestao-resumo').waitFor();
    const pares = await janela.evaluate(() =>
      [...document.querySelectorAll('.gestao-resumo dt')].map((dt) => {
        const a = dt.getBoundingClientRect();
        const b = (dt.nextElementSibling as HTMLElement).getBoundingClientRect();
        return {
          rotulo: dt.textContent,
          mesmaLinha: Math.abs(a.top + a.height / 2 - (b.top + b.height / 2)) < 12,
          valorADireita: b.left >= a.right - 1,
        };
      }),
    );
    expect(pares.length, `rótulos do resumo a ${largura} px`).toBe(4);
    for (const p of pares) {
      expect(
        p.mesmaLinha,
        `"${p.rotulo}": o valor está na mesma linha do rótulo a ${largura} px`,
      ).toBe(true);
      expect(
        p.valorADireita,
        `"${p.rotulo}": o valor está à direita do rótulo a ${largura} px`,
      ).toBe(true);
    }
  }
  await app.close();
});
