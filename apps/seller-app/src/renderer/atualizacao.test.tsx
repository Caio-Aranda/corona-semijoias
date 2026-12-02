// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AvisoDeAtualizacao, PonteDoCorona } from '../shared/ponte';
import { FaixaDeAtualizacao } from './FaixaDeAtualizacao';
import { definirIdioma } from './idioma';

function ponteComAtualizacao(inicial: AvisoDeAtualizacao) {
  let ouvinte: ((a: AvisoDeAtualizacao) => void) | null = null;
  const instalarAtualizacao = vi.fn(() => Promise.resolve());
  const ponte = {
    aoMudarAAtualizacao: (f: (a: AvisoDeAtualizacao) => void) => {
      ouvinte = f;
      f(inicial);
      return () => {
        ouvinte = null;
      };
    },
    instalarAtualizacao,
  } as unknown as PonteDoCorona;
  return { ponte, instalarAtualizacao, avisar: (a: AvisoDeAtualizacao) => ouvinte?.(a) };
}

afterEach(() => definirIdioma('es'));

describe('aviso de versão nova no Corona Vendas', () => {
  it('não aparece quando não há versão nova', () => {
    const { ponte } = ponteComAtualizacao({ estado: 'nenhuma' });
    const { container } = render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('baixando: mostra o percentual e pede para não fechar o programa, sem botão (português)', () => {
    definirIdioma('pt');
    const { ponte, avisar } = ponteComAtualizacao({ estado: 'baixando', percentual: 45 });
    render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(screen.getByText('Baixando atualização… 45 %')).toBeInTheDocument();
    expect(screen.getByText('Não feche o programa até terminar.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    act(() => avisar({ estado: 'baixando', percentual: 46 }));
    expect(screen.getByText('Baixando atualização… 46 %')).toBeInTheDocument();
  });

  it('pronta: avisa e oferece "Atualizar agora", que pede a instalação pela ponte (português)', () => {
    definirIdioma('pt');
    const { ponte, instalarAtualizacao } = ponteComAtualizacao({
      estado: 'pronta',
      versao: '1.3.3',
    });
    render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(
      screen.getByText('Atualização pronta. Feche e abra o programa para usá-la.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }));
    expect(instalarAtualizacao).toHaveBeenCalledTimes(1);
  });

  it('erro: mensagem simples, sem detalhe técnico e sem botão (português)', () => {
    definirIdioma('pt');
    const { ponte } = ponteComAtualizacao({ estado: 'erro' });
    render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(
      screen.getByText('Não foi possível baixar a atualização. Vamos tentar de novo mais tarde.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('em espanhol (o padrão do Corona Vendas, de "usted"), os três avisos', () => {
    definirIdioma('es');
    const baixando = ponteComAtualizacao({ estado: 'baixando', percentual: 45 });
    const r1 = render(<FaixaDeAtualizacao ponte={baixando.ponte} />);
    expect(screen.getByText('Descargando actualización… 45 %')).toBeInTheDocument();
    expect(screen.getByText('No cierre el programa hasta que termine.')).toBeInTheDocument();
    r1.unmount();

    const pronta = ponteComAtualizacao({ estado: 'pronta', versao: '1.3.3' });
    const r2 = render(<FaixaDeAtualizacao ponte={pronta.ponte} />);
    expect(
      screen.getByText('Actualización lista. Cierre y abra el programa para usarla.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Actualizar ahora' })).toBeInTheDocument();
    r2.unmount();

    const erro = ponteComAtualizacao({ estado: 'erro' });
    render(<FaixaDeAtualizacao ponte={erro.ponte} />);
    expect(
      screen.getByText('No se pudo descargar la actualización. Se intentará de nuevo más tarde.'),
    ).toBeInTheDocument();
  });
});
