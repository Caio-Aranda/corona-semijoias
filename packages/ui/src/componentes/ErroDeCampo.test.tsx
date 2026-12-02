import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ErroDeCampo } from './ErroDeCampo';

// O jsdom não implementa scrollIntoView: cada teste põe um espião no lugar.
const rolar = vi.fn();

beforeEach(() => {
  rolar.mockReset();
  Element.prototype.scrollIntoView = rolar;
  window.matchMedia = ((consulta: string) => ({
    matches: false,
    media: consulta,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
});

function Formulario({ comErro = ['a', 'b'] }: { comErro?: ('a' | 'b')[] }) {
  const [tentou, setTentou] = useState(false);
  const erra = (c: 'a' | 'b') => tentou && comErro.includes(c);
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <div className={`cs-campo${erra('a') ? ' cs-campo--erro' : ''}`}>
        <label htmlFor="a">Representante</label>
        <select id="a">
          <option value="">Escolha</option>
        </select>
        {erra('a') ? <ErroDeCampo>Escolha o representante.</ErroDeCampo> : null}
      </div>
      <div className={`cs-campo${erra('b') ? ' cs-campo--erro' : ''}`}>
        <label htmlFor="b">Semana</label>
        <select id="b">
          <option value="">Escolha</option>
        </select>
        {erra('b') ? <ErroDeCampo>Escolha a semana.</ErroDeCampo> : null}
      </div>
      <button type="button" onClick={() => setTentou(true)}>
        Salvar
      </button>
    </form>
  );
}

describe('ErroDeCampo', () => {
  it('mostra a mensagem como alerta, com o estilo de erro de campo', () => {
    render(<ErroDeCampo>Escolha a semana.</ErroDeCampo>);
    const erro = screen.getByRole('alert');
    expect(erro).toHaveClass('cs-campo__erro');
    expect(erro).toHaveTextContent('Escolha a semana.');
  });

  it('com dois erros, rola e dá o foco só ao primeiro, na ordem da tela', async () => {
    render(<Formulario />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(rolar).toHaveBeenCalledTimes(1);
    expect(rolar.mock.contexts[0]).toBe(screen.getByLabelText('Representante'));
    expect(screen.getByLabelText('Representante')).toHaveFocus();
  });

  it('com erro só no segundo campo, vai ao segundo', async () => {
    render(<Formulario comErro={['b']} />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(rolar.mock.contexts[0]).toBe(screen.getByLabelText('Semana'));
    expect(screen.getByLabelText('Semana')).toHaveFocus();
  });

  it('não rola quando não há erro', async () => {
    render(<Formulario comErro={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(rolar).not.toHaveBeenCalled();
  });

  it('erro sem campo ao lado (linha de uma lista): rola até a própria mensagem e dá o foco a ela', async () => {
    function Lista() {
      const [tentou, setTentou] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setTentou(true)}>
            Salvar
          </button>
          {tentou ? <ErroDeCampo>Revise las líneas marcadas.</ErroDeCampo> : null}
        </div>
      );
    }
    render(<Lista />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    const erro = screen.getByRole('alert');
    expect(rolar.mock.contexts[0]).toBe(erro);
    expect(erro).toHaveFocus();
  });
});
