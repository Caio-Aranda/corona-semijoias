/** Larguras da grade de 12 colunas, pelo que se digita (revisão 3, seção 3.1). */
export type LarguraDoCampo =
  'inteira' | 'larga' | 'metade' | 'terco' | 'estreita' | 'data' | 'valor';

/** Classes da célula da grade: use em qualquer campo que não seja o `Campo` do pacote. */
export function classeDaCelula(largura?: LarguraDoCampo): string {
  return largura ? `cs-celula cs-celula--${largura}` : '';
}
