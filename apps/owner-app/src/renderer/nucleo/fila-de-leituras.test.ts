// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFilaDeLeituras, type FimDaLeitura } from './fila-de-leituras';

const montar = () => renderHook(() => useFilaDeLeituras());
const termina = (fim: FimDaLeitura) => () => Promise.resolve(fim);

describe('Fila de leituras', () => {
  it('uma leitura por vez, na ordem em que foram lidas', async () => {
    const { result } = montar();
    const passos: string[] = [];
    const lenta = (nome: string) => async (): Promise<FimDaLeitura> => {
      passos.push(`começa ${nome}`);
      await new Promise((r) => setTimeout(r, 5));
      passos.push(`termina ${nome}`);
      return 'entrou';
    };
    await act(() =>
      Promise.all([
        result.current.enfileirar('A', lenta('A')),
        result.current.enfileirar('B', lenta('B')),
      ]),
    );
    expect(passos).toEqual(['começa A', 'termina A', 'começa B', 'termina B']);
    await waitFor(() => expect(result.current.lendo).toBe(false));
  });

  it('a que não entrou vai para a lista quando outra é lida e sai quando entra', async () => {
    const { result } = montar();
    await act(() => result.current.enfileirar('A', termina('nao-entrou')));
    expect(result.current.naoEntraram).toEqual([]);
    await act(() => result.current.enfileirar('B', termina('entrou')));
    expect(result.current.naoEntraram).toEqual(['A']);
    await act(() => result.current.enfileirar('A', termina('entrou')));
    expect(result.current.naoEntraram).toEqual([]);
  });

  it('repetir usa o código da leitura que ficou com aviso', async () => {
    const { result } = montar();
    await act(() => result.current.enfileirar('FORN-1', termina('nao-entrou')));
    await act(() => result.current.repetir('0012', termina('entrou')));
    await act(() => result.current.enfileirar('B', termina('entrou')));
    expect(result.current.naoEntraram).toEqual([]);
  });

  it('sem internet para a fila e avisa as que ficaram de fora', async () => {
    const { result } = montar();
    let chamouB = false;
    await act(() =>
      Promise.all([
        result.current.enfileirar('A', termina('parar')),
        result.current.enfileirar('B', () => {
          chamouB = true;
          return Promise.resolve('entrou');
        }),
      ]),
    );
    expect(chamouB).toBe(false);
    expect(result.current.naoEntraram).toEqual(['B']);
  });
});
