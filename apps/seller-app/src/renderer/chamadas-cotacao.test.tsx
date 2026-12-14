// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PonteDoCorona } from '../shared/ponte';
import { useCotacao } from './chamadas';
import { definirIdioma, reiniciarIdioma, useIdioma } from './idioma';

const ponte = {
  chamarApi: () =>
    Promise.resolve({
      ok: true,
      dados: {
        disponivel: true,
        dataDeHoje: '2026-12-14',
        dataDaCotacao: '2026-12-14',
        dolar: '5.00',
        guarani: '0.001',
        deDiaAnterior: false,
      },
    }),
} as unknown as PonteDoCorona;

function Aviso() {
  useIdioma();
  const { aviso, curta } = useCotacao(ponte);
  return (
    <>
      <p>{aviso}</p>
      <p>{curta}</p>
    </>
  );
}

describe('o aviso da cotação', () => {
  afterEach(() => reiniciarIdioma());

  it('acompanha a troca de idioma sem sair da tela', async () => {
    definirIdioma('pt');
    render(<Aviso />);
    expect(
      await screen.findByText('Cotação do Dólar e do Guarani de hoje, 14/12/2026.'),
    ).toBeTruthy();

    act(() => definirIdioma('es'));

    expect(
      screen.getByText('Cotización del Dólar y del Guaraní de hoy, 14/12/2026.'),
    ).toBeTruthy();
    expect(screen.getByText('Cotización del 14/12/2026.')).toBeTruthy();
    expect(screen.queryByText(/Cotação/)).toBeNull();
  });
});
