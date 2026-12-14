// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PonteDoCorona } from '../../shared/ponte';

afterEach(() => {
  cleanup();
  delete (globalThis as { corona?: unknown }).corona;
  vi.resetModules();
});

function escolher(idioma: 'es' | 'pt') {
  (globalThis as { corona?: unknown }).corona = { lerIdioma: () => idioma };
  vi.resetModules();
}

describe('Textos fixos no idioma da tela', () => {
  it('a tela sem conexão, em espanhol, diz "Intentar de nuevo"', async () => {
    escolher('es');
    const { TelaSemConexao } = await import('../telas/TelaSemConexao');
    render(<TelaSemConexao aoTentarDeNovo={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toBeTruthy();
    expect(screen.queryByText('Tentar de novo')).toBeNull();
  });

  it('as páginas, em espanhol, dizem "Siguiente"', async () => {
    escolher('es');
    const { Paginacao } = await import('../componentes/Paginacao');
    render(<Paginacao pagina={0} tamanho={10} total={30} aoMudar={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeTruthy();
    expect(screen.queryByText('Próxima')).toBeNull();
  });

  it('as páginas, em português, continuam "Próxima"', async () => {
    escolher('pt');
    const { Paginacao } = await import('../componentes/Paginacao');
    render(<Paginacao pagina={0} tamanho={10} total={30} aoMudar={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeTruthy();
  });

  it('contas a pagar, em espanhol, conta "cuentas"', async () => {
    escolher('es');
    const { TelaContasAPagar } = await import('../telas/financeiro/TelaContasAPagar');
    const ponte = {
      chamarApi: (p: { operacao: string }) =>
        Promise.resolve(
          p.operacao === 'contasAPagar.listar'
            ? { ok: true, dados: { itens: [], total: 3, pagina: 0, tamanho: 20 } }
            : { ok: false, motivo: 'erro' },
        ),
    } as unknown as PonteDoCorona;
    render(<TelaContasAPagar ponte={ponte} />);
    expect(await screen.findByText('3 cuentas')).toBeTruthy();
  });
});
