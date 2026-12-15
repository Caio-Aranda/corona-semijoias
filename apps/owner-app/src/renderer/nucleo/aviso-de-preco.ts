import { TEXTOS } from '../textos';
import { centavosDeTexto } from './moedas';

/**
 * Aviso para conferir o preço da peça. Só avisa: nunca impede de gravar, porque brinde e peça
 * vendida com prejuízo existem. Os valores vêm como a API os usa ("12.50"); o que ainda não foi
 * preenchido vem `null` e não gera aviso.
 */
export function avisoDePreco(precoVenda: string | null, precoCusto: string | null): string | null {
  const venda = precoVenda === null ? null : centavosDeTexto(precoVenda);
  if (venda === null) return null;
  if (venda === 0n) return TEXTOS.produtos.conferirPreco.vendaZero;
  const custo = precoCusto === null ? null : centavosDeTexto(precoCusto);
  return custo !== null && custo > venda ? TEXTOS.produtos.conferirPreco.custoMaior : null;
}
