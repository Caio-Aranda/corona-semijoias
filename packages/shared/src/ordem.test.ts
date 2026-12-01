import { describe, expect, it } from 'vitest';
import { ordenarPorCodigo } from './ordem';

const codigos = (lista: { codigo: string | null }[]) => lista.map((i) => i.codigo);

describe('ordem das listas', () => {
  it('põe o menor código primeiro, contando como número', () => {
    const lista = ['10', 'BR10', '0003', '2', 'br9'].map((codigo) => ({ codigo }));
    expect(codigos(ordenarPorCodigo(lista, (i) => i.codigo))).toEqual([
      '2',
      '0003',
      '10',
      'br9',
      'BR10',
    ]);
  });

  it('deixa quem não tem código no fim, na ordem em que veio, sem mudar a lista recebida', () => {
    const lista = [{ codigo: null }, { codigo: '5' }, { codigo: '' }];
    expect(codigos(ordenarPorCodigo(lista, (i) => i.codigo))).toEqual(['5', null, '']);
    expect(codigos(lista)).toEqual([null, '5', '']);
  });
});
