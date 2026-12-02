import { textosVivos } from './idioma/idioma';
import { ES_TEXTOS_DE_RELATORIOS_DE_VENDAS } from './idioma/es/relatorios-vendas';
/**
 * Textos dos relatórios de vendas e da curva ABC da dona (tarefa 8.5), do glossário da interface ("Relatórios de vendas").
 * A dona é tratada por "você". Na tela nunca aparecem os nomes técnicos das situações.
 */
export const PT_TEXTOS_DE_RELATORIOS_DE_VENDAS = {
  grupoDoMenu: 'Relatórios de vendas',
  cotacao:
    'Dólar e Guarani pela cotação do Banco Central do dia de cada venda. Tudo é gravado em Real.',
  liquido:
    'Vendido líquido é o que foi vendido menos o que o cliente devolveu ou trocou. Vendas canceladas ficam fora dos totais. O acerto de nota desfeito entra, negativo, no dia em que foi desfeito.',
  curva:
    'Classe A: as peças que somam até 80% do vendido líquido. Classe B: até 95%. Classe C: o resto. Peça sem venda no período não aparece. A peça que ficou negativa porque um acerto de nota foi desfeito aparece no fim, fora da curva. Dólar e Guarani pela cotação do dia de cada venda.',
  desfeitos:
    'A venda cancelada sai do mês em que foi feita e fica fora dos totais. O acerto de nota desfeito continua no mês do acerto e aparece no dia em que foi desfeito, negativo, e entra nos totais desse mês.',
  acertoDesfeito: 'Acerto desfeito',
  feitaDesfeitaEm: (dia: string) => `Feita (desfeita em ${dia})`,
  foraDaCurva: 'Fora da curva',
  situacaoDaVenda: {
    CONCLUIDA: 'Feita',
    ESTORNADA: 'Cancelada',
  } as Record<string, string>,
  classes: {
    A: 'A',
    B: 'B',
    C: 'C',
  } as Record<string, string>,
  semPraca: 'Sem praça',
  deOndeVeio: {
    venda: 'Venda',
    nota: (numero: string) => (numero ? `Nota do consignado ${numero}` : 'Nota do consignado'),
    estorno: (numero: string) =>
      numero ? `Nota do consignado ${numero} (estorno)` : 'Nota do consignado (estorno)',
  },
} as const;

export const TEXTOS_DE_RELATORIOS_DE_VENDAS = textosVivos(
  'rel-vendas',
  PT_TEXTOS_DE_RELATORIOS_DE_VENDAS,
  ES_TEXTOS_DE_RELATORIOS_DE_VENDAS,
);
