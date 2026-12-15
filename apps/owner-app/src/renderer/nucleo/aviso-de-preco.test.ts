import { describe, expect, it } from 'vitest';
import { TEXTOS } from '../textos';
import { avisoDePreco } from './aviso-de-preco';

const A = TEXTOS.produtos.conferirPreco;

describe('avisoDePreco', () => {
  it.each([
    ['custo um centavo acima da venda', '10.00', '10.01', A.custoMaior],
    ['custo igual à venda', '10.00', '10.00', null],
    ['custo menor', '10.00', '9.99', null],
    ['compara valor, não texto', '100.00', '9.00', null],
    ['valores grandes sem perder centavos', '999999999999.98', '999999999999.99', A.custoMaior],
    ['venda zero, mesmo com custo', '0.00', '5.00', A.vendaZero],
    ['venda zero sem custo', '0', null, A.vendaZero],
    ['custo zero não avisa', '10.00', '0.00', null],
    ['venda ainda em branco', null, '5.00', null],
    ['custo ainda em branco', '10.00', null, null],
  ])('%s', (_caso, venda, custo, esperado) => {
    expect(avisoDePreco(venda, custo)).toBe(esperado);
  });
});
