import { textosVivos } from './idioma/idioma';
import { ES_TEXTOS_DE_RELATORIOS_FINANCEIROS } from './idioma/es/relatorios-financeiros';
/**
 * Textos dos relatórios financeiros da dona (tarefa 7.12), do glossário da interface ("Relatórios financeiros"). A dona é
 * tratada por "você". Na tela nunca aparecem os nomes técnicos das situações, das origens nem das formas.
 */
export const PT_TEXTOS_DE_RELATORIOS_FINANCEIROS = {
  grupoDoMenu: 'Relatórios financeiros',
  resultadoNota:
    'A devolução abate o mês em que a venda foi feita; por isso o resultado de um mês pode mudar depois. O custo das peças é o da compra mais recente até o dia da venda; onde não há compra, vale o custo do cadastro (aparece avisado), que muda se o cadastro mudar. Perdas, cobrado e caixa são da loja: não se dividem por peça nem por representante. Nas vendas das notas dos clientes, o que o representante fica do valor vendido não é descontado aqui: o acerto em dinheiro com ele é feito fora do sistema.',
  recebimentosNota:
    'O que os clientes pagaram ao representante fica com ele até o acerto em dinheiro, que é feito fora do sistema: não entra no caixa da loja nem no resultado.',
  lucroNota:
    'Receita líquida (vendas menos devoluções e trocas) menos o custo das peças vendidas. "Custo do cadastro" quer dizer que não havia compra registrada até a venda: é uma estimativa.',
  sinaisDaLinha: { SOMA: '(+) ', SUBTRAI: '(−) ', TOTAL: '= ', AVISO: '' } as Record<
    string,
    string
  >,
  cotacao:
    'Dólar e Guarani pela cotação do Banco Central do dia de cada lançamento. Tudo é gravado em Real.',
  cotacaoDoAcerto:
    'Dólar e Guarani pela cotação do Banco Central do dia em que cada acerto foi fechado. Tudo é gravado em Real.',
  situacoesDaConta: {
    ABERTA: 'Em aberto',
    PARCIAL: 'Pago em parte',
    PAGA: 'Paga',
    CANCELADA: 'Cancelada',
    VENCIDA: 'Vencida',
  } as Record<string, string>,
  quemDeve: {
    CLIENTE: 'Cliente',
    VENDEDOR: 'Representante',
    FORNECEDOR: 'Fornecedor',
  } as Record<string, string>,
  tiposDaPendencia: {
    FALTA: 'Peça que faltou',
    DEFEITO: 'Peça com defeito',
    DEVOLUCAO_NAO_ACEITA: 'Devolução não aceita',
    CREDITO_SEM_SALDO_NAO_ACEITO: 'Crédito sem saldo',
  } as Record<string, string>,
  situacoesDaPendencia: {
    ABERTA: 'Em aberto',
    COBRADA: 'Cobrada do representante',
    ASSUMIDA_PELA_LOJA: 'A loja assumiu',
    ENCONTRADA: 'Peça encontrada',
    APROVADA: 'Defeito aprovado',
    RECUSADA: 'Defeito recusado',
  } as Record<string, string>,
  formas: {
    DINHEIRO: 'Dinheiro',
    PIX: 'Transferência',
    BOLETO: 'Boleto',
    DEBITO: 'Débito',
    CREDITO: 'Crédito',
  } as Record<string, string>,
  tiposDoCaixa: { ENTRADA: 'Entrada', SAIDA: 'Saída' } as Record<string, string>,
  origensDoCaixa: {
    RECEBIMENTO_VENDEDOR: 'Recebido do representante',
    ACERTO_A_FAVOR_DO_VENDEDOR: 'Pago ao representante no acerto',
    PAGAMENTO_FORNECEDOR: 'Pago a fornecedor',
    MANUAL: 'Lançado por você',
  } as Record<string, string>,
  /** A coluna "De onde veio" (ADR-0017): a venda de sempre, a nota do consignado, o recibo do cliente, a falta da maleta. */
  deOndeVeio: {
    venda: 'Venda',
    nota: (numero: string) => (numero ? `Nota do consignado ${numero}` : 'Nota do consignado'),
    falta: (maleta: string) => (maleta ? `Falta da maleta ${maleta}` : 'Falta da maleta'),
    repasse: 'Repassado pelo representante',
    recibo: (cliente: string, numero: string) =>
      [cliente, numero ? `recibo R ${numero}` : ''].filter(Boolean).join(', ') ||
      'Pago pelo cliente',
    cobranca: (maleta: string) =>
      maleta ? `Cobrança da falta da maleta ${maleta}` : 'Cobrança da falta da maleta',
  },
  momentos: { ACERTO: 'No acerto', AVULSO: 'Depois do acerto' } as Record<string, string>,
  estorno: 'Estorno',
  comissaoPaga: 'Paga no acerto',
} as const;

export const TEXTOS_DE_RELATORIOS_FINANCEIROS = textosVivos(
  'rel-financeiros',
  PT_TEXTOS_DE_RELATORIOS_FINANCEIROS,
  ES_TEXTOS_DE_RELATORIOS_FINANCEIROS,
);
