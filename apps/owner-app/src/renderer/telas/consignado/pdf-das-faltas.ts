import type { Grade } from '../../nucleo/exportacao/grade';
import { TEXTOS_DE_CONSIGNADO } from '../../textos-consignado';
import type { LeituraDoFechamentoLida } from './dados';

/**
 * As faltas do Fechamento da maleta como uma tabela a mais dos arquivos do relatório (PDF, Excel e CSV; §23.10, item 1): peça,
 * quantidade, preço da maleta, valor, decisão e motivo, com o total a cobrar, o da perda da loja, o pago e o que falta pagar.
 * Sem falta, nada (os arquivos ficam como eram).
 */
export function gradeDasFaltas(leitura: LeituraDoFechamentoLida, maleta: string): Grade | null {
  if (leitura.pendencias.length === 0) return null;
  const T = TEXTOS_DE_CONSIGNADO.fechamento.pdfDasFaltas;
  const soma = (decisao: string) =>
    (
      leitura.pendencias
        .filter((p) => p.decisao === decisao)
        .reduce((total, p) => total + Math.round(Number(p.valor) * 100), 0) / 100
    ).toFixed(2);
  const vazio = { v: '' };
  const dinheiro = (v: string) => ({ v, numero: true, centavos: true });
  return {
    aba: T.aba,
    cabecalho: [T.titulo, maleta],
    titulos: [...T.colunas],
    numericas: [false, true, true, true, false, false],
    linhas: leitura.pendencias.map((p) => [
      { v: p.nome },
      { v: String(p.quantidade), numero: true },
      dinheiro(p.precoUnitario),
      dinheiro(p.valor),
      { v: T.decisoes[p.decisao] ?? p.decisao },
      { v: p.motivo },
    ]),
    rodape: [
      [
        { v: T.totalACobrar },
        vazio,
        vazio,
        dinheiro(soma('COBRAR_DO_REPRESENTANTE')),
        vazio,
        vazio,
      ],
      [{ v: T.totalDaPerda }, vazio, vazio, dinheiro(soma('PERDA_DA_LOJA')), vazio, vazio],
      [{ v: T.totalPago }, vazio, vazio, dinheiro(leitura.cobranca.pagoNestaMaleta), vazio, vazio],
      [
        { v: T.totalFaltaPagar },
        vazio,
        vazio,
        dinheiro(leitura.cobranca.faltaPagarNestaMaleta),
        vazio,
        vazio,
      ],
    ],
    cotacao: null,
  };
}
