const comparador = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/**
 * Ordem das listas com código: do menor para o maior, contando como número (2 antes de 10, "0003" é 3).
 * Quem não tem código vai para o fim, na ordem em que veio.
 */
export function ordenarPorCodigo<T>(
  itens: readonly T[],
  codigoDe: (item: T) => string | null | undefined,
): T[] {
  return [...itens].sort((a, b) => {
    const x = codigoDe(a);
    const y = codigoDe(b);
    if (!x || !y) return Number(!x) - Number(!y);
    return comparador.compare(x, y);
  });
}
