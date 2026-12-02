import type { NoMesmoFormato } from '../idioma';
import type { PT_TEXTOS_DE_RELATORIOS_DE_VENDAS } from '../../textos-relatorios-vendas';

export const ES_TEXTOS_DE_RELATORIOS_DE_VENDAS: NoMesmoFormato<
  typeof PT_TEXTOS_DE_RELATORIOS_DE_VENDAS
> = {
  grupoDoMenu: 'Informes de ventas',
  cotacao:
    'Dólar y Guaraní por la cotización del Banco Central del día de cada venta. Todo se guarda en Real.',
  liquido:
    'Vendido neto es lo que se vendió menos lo que el cliente devolvió o cambió. Las ventas canceladas quedan fuera de los totales. El acerto de nota anulado entra, en negativo, el día en que se anuló.',
  curva:
    'Clase A: las piezas que suman hasta 80% del vendido neto. Clase B: hasta 95%. Clase C: el resto. Una pieza sin venta en el período no aparece. La pieza que quedó en negativo porque se anuló un acerto de nota aparece al final, fuera de la curva. Dólar y Guaraní por la cotización del día de cada venta.',
  desfeitos:
    'La venta cancelada sale del mes en que se hizo y queda fuera de los totales. El acerto de nota anulado sigue en el mes del acerto y aparece el día en que se anuló, en negativo, y entra en los totales de ese mes.',
  acertoDesfeito: 'Acerto anulado',
  feitaDesfeitaEm: (dia: string) => `Hecha (anulada el ${dia})`,
  foraDaCurva: 'Fuera de la curva',
  situacaoDaVenda: {
    CONCLUIDA: 'Hecha',
    ESTORNADA: 'Cancelada',
  },
  classes: {
    A: 'A',
    B: 'B',
    C: 'C',
  },
  semPraca: 'Sin plaza',
  deOndeVeio: {
    venda: 'Venta',
    nota: (numero: string) => (numero ? `Nota del consignado ${numero}` : 'Nota del consignado'),
    estorno: (numero: string) =>
      numero ? `Nota del consignado ${numero} (anulación)` : 'Nota del consignado (anulación)',
  },
};
