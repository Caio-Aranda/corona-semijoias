import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { formatarDinheiro } from '@corona/shared/mascaras';
import { useValorFormatado } from './useValorFormatado';

function Teste({
  inicial = '',
  aoMudar = () => {},
  aoSalvar = () => {},
}: {
  inicial?: string;
  aoMudar?: (v: string) => void;
  aoSalvar?: (v: string) => void;
}) {
  const [valor, setValor] = useState(inicial);
  const exibicao = useValorFormatado(valor, (v) => formatarDinheiro(v, 'REAL'));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        aoSalvar(valor);
      }}
    >
      <input
        aria-label="Valor"
        {...exibicao}
        onChange={(e) => {
          aoMudar(e.target.value);
          setValor(e.target.value);
        }}
      />
      <button type="button">fora</button>
    </form>
  );
}

const campo = () => screen.getByLabelText<HTMLInputElement>('Valor');

describe('useValorFormatado', () => {
  it('ao abrir mostra formatado, sem avisar mudança; com o cursor mostra o que se guarda', async () => {
    const aoMudar = vi.fn();
    render(<Teste inicial="1500,00" aoMudar={aoMudar} />);
    expect(campo()).toHaveValue('1.500,00');
    await userEvent.click(campo());
    expect(campo()).toHaveValue('1500,00');
    await userEvent.tab();
    expect(campo()).toHaveValue('1.500,00');
    expect(aoMudar).not.toHaveBeenCalled();
  });

  it('nada é reescrito enquanto se digita; formata ao sair e volta ao digitado ao entrar', async () => {
    const aoMudar = vi.fn();
    const u = userEvent.setup();
    render(<Teste aoMudar={aoMudar} />);
    await u.type(campo(), '1500,5');
    expect(campo()).toHaveValue('1500,5');
    await u.tab();
    expect(campo()).toHaveValue('1.500,50');
    await u.click(campo());
    expect(campo()).toHaveValue('1500,5');
    await u.tab();
    expect(campo()).toHaveValue('1.500,50');
    expect(aoMudar).toHaveBeenLastCalledWith('1500,5');
  });

  it('Enter sem sair do campo salva o texto digitado', async () => {
    const aoSalvar = vi.fn();
    render(<Teste aoSalvar={aoSalvar} />);
    await userEvent.type(campo(), '1500{Enter}');
    expect(aoSalvar).toHaveBeenCalledWith('1500');
  });

  it('texto inválido fica como digitado', async () => {
    render(<Teste />);
    await userEvent.type(campo(), '1,234');
    await userEvent.tab();
    expect(campo()).toHaveValue('1,234');
  });

  it('chegando com Tab, o que estava selecionado inteiro continua selecionado: digitar troca o valor', async () => {
    const u = userEvent.setup();
    render(<Teste inicial="1500" />);
    await u.tab();
    expect(campo()).toHaveFocus();
    await u.keyboard('20');
    expect(campo()).toHaveValue('20');
  });
});
