import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { TipoDeMascara } from '@corona/shared/mascaras';
import { CampoComMascara } from './CampoComMascara';

function Teste({
  mascara = 'telefone',
  inicial = '',
  aoMudar = () => {},
}: {
  mascara?: TipoDeMascara | null;
  inicial?: string;
  aoMudar?: (v: string) => void;
}) {
  const [valor, setValor] = useState(inicial);
  return (
    <>
      <CampoComMascara
        rotulo="Celular"
        mascara={mascara}
        value={valor}
        aoMudar={(v) => {
          setValor(v);
          aoMudar(v);
        }}
      />
      <output>{valor}</output>
      <button type="button">fora</button>
    </>
  );
}

const campo = () => screen.getByLabelText<HTMLInputElement>('Celular');
const gravado = () => screen.getByRole('status').textContent;

describe('campo com máscara', () => {
  it('formata enquanto digita e grava só os dígitos', async () => {
    const u = userEvent.setup();
    render(<Teste />);
    await u.type(campo(), '0981123456');
    expect(campo().value).toBe('0981 123 456');
    expect(gravado()).toBe('0981123456');
  });

  it('valor antigo aparece formatado e não muda enquanto ninguém mexe', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Teste inicial="0981123456" aoMudar={aoMudar} />);
    expect(campo().value).toBe('0981 123 456');
    await u.click(campo());
    await u.click(screen.getByRole('button', { name: 'fora' }));
    expect(aoMudar).not.toHaveBeenCalled();
    expect(gravado()).toBe('0981123456');
  });

  it('valor antigo com pontuação também não é reescrito ao passar pelo campo', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Teste mascara="cedula" inicial="1.234.567" aoMudar={aoMudar} />);
    await u.click(campo());
    await u.tab();
    expect(aoMudar).not.toHaveBeenCalled();
    expect(gravado()).toBe('1.234.567');
  });

  it('apagar no meio mantém o cursor no lugar', async () => {
    const u = userEvent.setup();
    render(<Teste inicial="0981123456" />);
    // "0981 1|23 456": apaga o 1
    await u.type(campo(), '{Backspace}', { initialSelectionStart: 6, initialSelectionEnd: 6 });
    expect(gravado()).toBe('098123456');
    expect(campo().value).toBe('0981 234 56');
    expect(campo().selectionStart).toBe(4);
    await u.keyboard('1');
    expect(campo().value).toBe('0981 123 456');
    expect(campo().selectionStart).toBe(6);
  });

  it('apagar sobre o separador não trava: o próximo apaga o número', async () => {
    const u = userEvent.setup();
    render(<Teste inicial="0981123456" />);
    await u.type(campo(), '{Backspace}', { initialSelectionStart: 5, initialSelectionEnd: 5 });
    expect(campo().value).toBe('0981 123 456');
    expect(campo().selectionStart).toBe(4);
    await u.keyboard('{Backspace}');
    expect(gravado()).toBe('098123456');
  });

  it('Delete sobre o separador passa para o outro lado', async () => {
    const u = userEvent.setup();
    render(<Teste inicial="0981123456" />);
    await u.type(campo(), '{Delete}', { initialSelectionStart: 4, initialSelectionEnd: 4 });
    expect(campo().value).toBe('0981 123 456');
    expect(campo().selectionStart).toBe(5);
  });

  it('colar formata e grava os dígitos', async () => {
    const u = userEvent.setup();
    render(<Teste />);
    await u.click(campo());
    await u.paste('0981-123-456');
    expect(campo().value).toBe('0981 123 456');
    expect(gravado()).toBe('0981123456');
  });

  it('o que não é reconhecido fica exatamente como digitado', async () => {
    const u = userEvent.setup();
    render(<Teste />);
    await u.type(campo(), '021 123-456');
    await u.tab();
    expect(campo().value).toBe('021 123-456');
    expect(gravado()).toBe('021 123-456');
  });

  it('decide o número ambíguo ao sair do campo', async () => {
    const u = userEvent.setup();
    render(<Teste />);
    await u.type(campo(), '6733334444');
    expect(campo().value).toBe('6733334444');
    await u.tab();
    expect(campo().value).toBe('(67) 3333-4444');
    expect(gravado()).toBe('6733334444');
  });

  it('apagar tudo deixa o campo e o valor vazios', async () => {
    const u = userEvent.setup();
    render(<Teste inicial="0981123456" />);
    await u.clear(campo());
    expect(campo().value).toBe('');
    expect(gravado()).toBe('');
  });

  it('trocar a máscara (tipo do documento) reaplica sem mudar o valor', () => {
    const { rerender } = render(
      <CampoComMascara rotulo="Celular" mascara="cpf" value="52998224725" aoMudar={() => {}} />,
    );
    expect(campo().value).toBe('529.982.247-25');
    rerender(
      <CampoComMascara rotulo="Celular" mascara="cedula" value="1234567" aoMudar={() => {}} />,
    );
    expect(campo().value).toBe('1.234.567');
    rerender(
      <CampoComMascara rotulo="Celular" mascara={null} value="1234567" aoMudar={() => {}} />,
    );
    expect(campo().value).toBe('1234567');
  });
});
