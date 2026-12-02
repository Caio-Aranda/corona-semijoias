// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  cleanup();
  delete (globalThis as { corona?: unknown }).corona;
  vi.resetModules();
});

/** O botão de nova tentativa das listas (informes financeiros, estoque, compras...) fala o idioma da tela (revisão 3, achado 1.7). */
describe('EstadoDaLista: botão de nova tentativa no idioma da tela', () => {
  async function abrir(idioma: 'es' | 'pt') {
    (globalThis as { corona?: unknown }).corona = { lerIdioma: () => idioma };
    vi.resetModules();
    const { EstadoDaLista } = await import('../componentes/EstadoDaLista');
    render(
      <EstadoDaLista
        erro="Algo deu errado."
        textoCarregando="..."
        aoTentarDeNovo={() => undefined}
      />,
    );
  }

  it('em espanhol diz "Intentar de nuevo"', async () => {
    await abrir('es');
    expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toBeTruthy();
    expect(screen.queryByText('Tentar de novo')).toBeNull();
  });

  it('em português continua "Tentar de novo"', async () => {
    await abrir('pt');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
  });
});
