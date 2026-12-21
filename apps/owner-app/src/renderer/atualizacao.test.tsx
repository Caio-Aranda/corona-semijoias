// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AvisoDeAtualizacao, PonteDoCorona } from '../shared/ponte';
import { FaixaDeAtualizacao } from './componentes/FaixaDeAtualizacao';
import { PortaDaAtualizacao } from './componentes/PortaDaAtualizacao';
import { definirIdioma } from './idioma/idioma';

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

describe('aviso de versão nova', () => {
  it('não aparece quando não há versão nova', () => {
    const { ponte } = ponteComAtualizacao({ estado: 'nenhuma' });
    const { container } = render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('baixando: mostra o percentual e pede para não fechar o programa, sem botão', () => {
    const { ponte, avisar } = ponteComAtualizacao({ estado: 'baixando', percentual: 45 });
    render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(screen.getByText('Baixando atualização… 45 %')).toBeInTheDocument();
    expect(screen.getByText('Não feche o programa até terminar.')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
    act(() => avisar({ estado: 'baixando', percentual: 46 }));
    expect(screen.getByText('Baixando atualização… 46 %')).toBeInTheDocument();
  });

  it('pronta: avisa e oferece "Atualizar agora", que pede a instalação pela ponte', () => {
    const { ponte, instalarAtualizacao } = ponteComAtualizacao({
      estado: 'pronta',
      versao: '1.0.1',
    });
    render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(
      screen.getByText('Atualização pronta. Feche e abra o programa para usá-la.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }));
    expect(instalarAtualizacao).toHaveBeenCalledTimes(1);
  });

  it('erro: mensagem simples, sem detalhe técnico e sem botão', () => {
    const { ponte } = ponteComAtualizacao({ estado: 'erro' });
    render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(
      screen.getByText('Não foi possível baixar a atualização. Vamos tentar de novo mais tarde.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('em espanhol (tratamiento de usted), os quatro avisos', () => {
    definirIdioma('es');
    try {
      const baixando = ponteComAtualizacao({ estado: 'baixando', percentual: 45 });
      const { unmount } = render(<FaixaDeAtualizacao ponte={baixando.ponte} />);
      expect(screen.getByText('Descargando actualización… 45 %')).toBeInTheDocument();
      expect(screen.getByText('No cierre el programa hasta que termine.')).toBeInTheDocument();
      unmount();

      const pronta = ponteComAtualizacao({ estado: 'pronta', versao: '1.0.1' });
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
    } finally {
      definirIdioma('pt');
    }
  });
});

describe('atualizar antes de entrar', () => {
  function ponteDaPorta(inicial: AvisoDeAtualizacao) {
    const base = ponteComAtualizacao(inicial);
    const fecharPrograma = vi.fn(() => Promise.resolve());
    (base.ponte as unknown as { fecharPrograma: typeof fecharPrograma }).fecharPrograma =
      fecharPrograma;
    return { ...base, fecharPrograma };
  }

  it('enquanto procura versão nova, segura a entrada (sem mostrar a tela de dentro)', () => {
    const { ponte, avisar } = ponteDaPorta({ estado: 'procurando' });
    render(
      <PortaDaAtualizacao ponte={ponte}>
        <p>tela de entrar</p>
      </PortaDaAtualizacao>,
    );
    expect(screen.queryByText('tela de entrar')).toBeNull();
    expect(screen.getByText('Procurando atualização…')).toBeInTheDocument();
    act(() => avisar({ estado: 'nenhuma' }));
    expect(screen.getByText('tela de entrar')).toBeInTheDocument();
  });

  it('se a resposta nunca vier, entra depois de 15 segundos', () => {
    vi.useFakeTimers();
    try {
      const { ponte } = ponteDaPorta({ estado: 'procurando' });
      render(
        <PortaDaAtualizacao ponte={ponte}>
          <p>tela de entrar</p>
        </PortaDaAtualizacao>,
      );
      act(() => {
        vi.advanceTimersByTime(15_000);
      });
      expect(screen.getByText('tela de entrar')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('versão obrigatória baixando: andamento, pedido de não fechar e só a seta de fechar', () => {
    const { ponte, fecharPrograma } = ponteDaPorta({
      estado: 'baixando',
      percentual: 35,
      obrigatoria: true,
    });
    render(
      <PortaDaAtualizacao ponte={ponte}>
        <p>tela de entrar</p>
      </PortaDaAtualizacao>,
    );
    expect(screen.queryByText('tela de entrar')).toBeNull();
    expect(screen.getByText('Há uma versão nova do programa.')).toBeInTheDocument();
    expect(screen.getByText('Baixando atualização… 35 %')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '35');
    expect(screen.queryByRole('button', { name: 'Atualizar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar o programa' }));
    expect(fecharPrograma).toHaveBeenCalledTimes(1);
  });

  it('versão obrigatória pronta: um único botão "Atualizar"', () => {
    const { ponte, instalarAtualizacao } = ponteDaPorta({
      estado: 'pronta',
      versao: '1.2.31',
      obrigatoria: true,
    });
    render(
      <PortaDaAtualizacao ponte={ponte}>
        <p>tela de entrar</p>
      </PortaDaAtualizacao>,
    );
    expect(screen.queryByText('tela de entrar')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    expect(instalarAtualizacao).toHaveBeenCalledTimes(1);
  });

  it('erro no download obrigatório: deixa entrar (a faixa avisa o erro)', () => {
    const { ponte, avisar } = ponteDaPorta({
      estado: 'baixando',
      percentual: 10,
      obrigatoria: true,
    });
    render(
      <PortaDaAtualizacao ponte={ponte}>
        <p>tela de entrar</p>
      </PortaDaAtualizacao>,
    );
    act(() => avisar({ estado: 'erro' }));
    expect(screen.getByText('tela de entrar')).toBeInTheDocument();
  });

  it('versão achada depois de entrar não tranca a tela', () => {
    const { ponte } = ponteDaPorta({ estado: 'pronta', versao: '1.2.31' });
    render(
      <PortaDaAtualizacao ponte={ponte}>
        <p>tela de entrar</p>
      </PortaDaAtualizacao>,
    );
    expect(screen.getByText('tela de entrar')).toBeInTheDocument();
  });

  it('a faixa não repete o aviso da tela de atualização', () => {
    const { ponte } = ponteDaPorta({ estado: 'pronta', versao: '1.2.31', obrigatoria: true });
    const { container } = render(<FaixaDeAtualizacao ponte={ponte} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('em espanhol', () => {
    definirIdioma('es');
    try {
      const { ponte } = ponteDaPorta({ estado: 'pronta', versao: '1.2.31', obrigatoria: true });
      render(
        <PortaDaAtualizacao ponte={ponte}>
          <p>x</p>
        </PortaDaAtualizacao>,
      );
      expect(screen.getByText('Hay una versión nueva del programa.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cerrar el programa' })).toBeInTheDocument();
    } finally {
      definirIdioma('pt');
    }
  });
});
