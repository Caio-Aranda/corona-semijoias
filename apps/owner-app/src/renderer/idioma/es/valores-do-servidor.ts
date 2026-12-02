/**
 * Textos que o SERVIDOR escreve em português nos relatórios (rótulos de totais e valores conhecidos das linhas), com o
 * espanhol da tela. A API não muda. Só se traduz o que está aqui: nome de pessoa, de peça ou texto digitado fica como veio.
 * "Vendedor" do servidor vira "representante" (glossário). `relatorios-es.test.ts` lê o código da API e falha se um rótulo de
 * total novo ficar sem tradução.
 */
const TOTAIS: Record<string, string> = {
  'A cobrar do representante nesta maleta': 'A cobrar al representante en esta maleta',
  'A cobrar do representante, somando todas as maletas':
    'A cobrar al representante, sumando todas las maletas',
  'A loja assumiu': 'La tienda asumió',
  'Ainda com os clientes': 'Todavía con los clientes',
  'Ainda em aberto': 'Todavía abierto',
  'Ainda não lidos': 'Todavía no leídos',
  Ajustes: 'Ajustes',
  Aniversariantes: 'Cumpleañeros',
  'Aprovados (ainda valem)': 'Aprobados (todavía valen)',
  Ativos: 'Activos',
  Atualizados: 'Actualizados',
  'Aumentos de custo': 'Aumentos de costo',
  Bloqueados: 'Bloqueados',
  Bloqueios: 'Bloqueos',
  Boleto: 'Boleto',
  'Cadastros e alterações': 'Registros y cambios',
  Cancelado: 'Cancelado',
  'Classe A': 'Clase A',
  'Classe B': 'Clase B',
  'Classe C': 'Clase C',
  Clientes: 'Clientes',
  'Cobradas do vendedor': 'Cobradas al representante',
  'Com código do fornecedor': 'Con código del proveedor',
  'Com divergência': 'Con diferencia',
  'Com envio com problema ou guardado à parte': 'Con envío con problema o guardado aparte',
  'Com estoque': 'Con stock',
  'Com estoque e sem custo informado': 'Con stock y sin costo informado',
  'Com maleta bloqueada': 'Con maleta bloqueada',
  'Com produtos ativos': 'Con productos activos',
  'Com restrição': 'Con restricción',
  'Com vendedor responsável': 'Con representante responsable',
  Comissão: 'Comisión',
  'Comissão do vendedor': 'Comisión del representante',
  'Comissão dos acertos que bateram a meta': 'Comisión de los acertos que alcanzaron la meta',
  'Comissão dos clientes': 'Comisión de los clientes',
  'Comissão paga (abatida no acerto)': 'Comisión pagada (descontada en el acerto)',
  'Compras estornadas (fora do total)': 'Compras anuladas (fuera del total)',
  'Compras listadas': 'Compras listadas',
  'Compras registradas (total geral)': 'Compras registradas (total general)',
  Computadores: 'Computadoras',
  Criados: 'Creados',
  Crédito: 'Crédito',
  'Créditos cancelados (fora do total)': 'Créditos cancelados (fuera del total)',
  'Créditos em aberto': 'Créditos abiertos',
  'Créditos gerados (valem no total)': 'Créditos generados (cuentan en el total)',
  'Créditos já usados': 'Créditos ya usados',
  'Custo das peças vendidas': 'Costo de las piezas vendidas',
  'Custos alterados': 'Costos cambiados',
  'Custos registrados': 'Costos registrados',
  'Código de barras inválido': 'Código de barras inválido',
  'Códigos em conflito': 'Códigos en conflicto',
  'Códigos quase iguais': 'Códigos casi iguales',
  'De trocas': 'De cambios',
  'Descontos concedidos': 'Descuentos concedidos',
  Devoluções: 'Devoluciones',
  'Devoluções canceladas (fora do total)': 'Devoluciones canceladas (fuera del total)',
  'Devoluções canceladas (o dinheiro voltou para a venda)':
    'Devoluciones canceladas (el dinero volvió a la venta)',
  'Devoluções feitas (valem no total)': 'Devoluciones hechas (cuentan en el total)',
  'Devolvidas pelos clientes': 'Devueltas por los clientes',
  Devolvido: 'Devuelto',
  'Diferença (lidas menos esperadas)': 'Diferencia (leídas menos esperadas)',
  'Diferença a pagar': 'Diferencia a pagar',
  Débito: 'Débito',
  Dinheiro: 'Dinero',
  'Dinheiro devolvido (já sem o que foi desfeito)': 'Dinero devuelto (ya sin lo que se deshizo)',
  'Em Pix': 'En Pix',
  'Em cheque': 'En cheque',
  'Em dinheiro': 'En efectivo',
  'Em uso': 'En uso',
  Entradas: 'Entradas',
  'Entradas (peças)': 'Entradas (piezas)',
  'Entradas e compras': 'Entradas y compras',
  'Esperando a sua liberação': 'Esperando su habilitación',
  'Entrou no caixa da loja': 'Entró en la caja de la tienda',
  'Esperando você': 'Esperándola a usted',
  'Falta pagar': 'Falta pagar',
  'Falta pagar nesta maleta': 'Falta pagar en esta maleta',
  'Falta pagar, somando todas as maletas': 'Falta pagar, sumando todas las maletas',
  'Falta receber': 'Falta cobrar',
  'Faltas (peças a menos)': 'Faltantes (piezas de menos)',
  'Faltas cobradas': 'Faltantes cobrados',
  'Feitos pelo servidor': 'Hechos por el servidor',
  'Feitos por pessoas': 'Hechos por personas',
  'Ficou de crédito': 'Quedó como crédito',
  'Ficou devendo': 'Quedó debiendo',
  Fornecedores: 'Proveedores',
  Inativos: 'Inactivos',
  Itens: 'Ítems',
  'Itens contados': 'Ítems contados',
  'Já existiam': 'Ya existían',
  'Já pago': 'Ya pagado',
  'Já recebido': 'Ya cobrado',
  'Lidas na volta': 'Leídas a la vuelta',
  'Limite de consignação somado': 'Límite de consignación sumado',
  'Linhas e fotos importadas': 'Líneas y fotos importadas',
  Lucro: 'Ganancia',
  'Lucro bruto': 'Ganancia bruta',
  'Maletas atrasadas': 'Maletas atrasadas',
  'Maletas canceladas (fora do total)': 'Maletas canceladas (fuera del total)',
  'Maletas em aberto': 'Maletas abiertas',
  'Maletas enviadas (valem no total)': 'Maletas enviadas (cuentan en el total)',
  'Maletas no prazo': 'Maletas en plazo',
  'Maletas novas': 'Maletas nuevas',
  'Mercadoria em maletas': 'Mercadería en maletas',
  'Mesmo código em fornecedores diferentes': 'Mismo código en proveedores diferentes',
  Movimentos: 'Movimientos',
  Negados: 'Rechazados',
  'No cartão': 'Con tarjeta',
  'Nunca tiveram saída': 'Nunca tuvieron salida',
  'Não aceitas': 'No aceptadas',
  'Pago pelo representante nesta maleta': 'Pagado por el representante en esta maleta',
  'Para revisão': 'Para revisión',
  'Pedidos feitos': 'Pedidos hechos',
  'Pendências a receber': 'Pendientes por cobrar',
  'Perdas e avarias': 'Pérdidas y averías',
  'Peças ainda com o vendedor': 'Piezas todavía con el representante',
  'Peças contadas': 'Piezas contadas',
  'Peças devolvidas à dona': 'Piezas devueltas a la dueña',
  'Peças e total da compra': 'Piezas y total de la compra',
  'Peças em estoque e valor a custo': 'Piezas en stock y valor al costo',
  'Peças encontradas': 'Piezas encontradas',
  'Peças enviadas': 'Piezas enviadas',
  'Peças esperadas': 'Piezas esperadas',
  'Peças paradas e valor a custo': 'Piezas sin movimiento y valor al costo',
  'Peças que faltam para chegar ao mínimo': 'Piezas que faltan para llegar al mínimo',
  'Peças que faltaram': 'Piezas que faltaron',
  'Peças que ficaram como perda da loja': 'Piezas que quedaron como pérdida de la tienda',
  'Peças que voltaram com defeito': 'Piezas que volvieron con defecto',
  'Por defeito': 'Por defecto',
  'Por desistência': 'Por arrepentimiento',
  'Por não ter servido': 'Porque no le quedó',
  'Por outro motivo': 'Por otro motivo',
  'Preços de venda alterados': 'Precios de venta cambiados',
  'Primeiro custo do produto': 'Primer costo del producto',
  Produtos: 'Productos',
  'Produtos cadastrados': 'Productos registrados',
  'Produtos com diferença': 'Productos con diferencia',
  'Produtos no mínimo ou abaixo': 'Productos en el mínimo o debajo',
  'Produtos parados': 'Productos sin movimiento',
  'Produtos sem código de barras': 'Productos sin código de barras',
  'Produtos sem foto': 'Productos sin foto',
  'Recebido no acerto': 'Cobrado en el acerto',
  'Recebido pelo representante das clientes': 'Cobrado por el representante de las clientes',
  'Receita líquida': 'Ingreso neto',
  Recusados: 'Rechazados',
  'Reduções de custo': 'Reducciones de costo',
  Registros: 'Registros',
  Remessas: 'Envíos',
  Reposições: 'Reposiciones',
  'Saldo do período': 'Saldo del período',
  Saídas: 'Salidas',
  'Saídas (peças)': 'Salidas (piezas)',
  'Sem estoque': 'Sin stock',
  'Sem produtos ativos': 'Sin productos activos',
  'Sem vendedor responsável': 'Sin representante responsable',
  'Senhas erradas': 'Contraseñas incorrectas',
  'Sobras (peças a mais)': 'Sobrantes (piezas de más)',
  'Soma dos custos': 'Suma de los costos',
  'Soma dos preços de venda': 'Suma de los precios de venta',
  'Só com código da loja': 'Solo con código de la tienda',
  Tentativas: 'Intentos',
  'Todas as pendências': 'Todos los pendientes',
  'Total da linha': 'Total de la línea',
  'Total geral das compras registradas': 'Total general de las compras registradas',
  'Total recebido': 'Total cobrado',
  'Total vencido': 'Total vencido',
  Transferência: 'Transferencia',
  'Trocas canceladas (fora do total)': 'Cambios cancelados (fuera del total)',
  'Trocas feitas (valem no total)': 'Cambios hechos (cuentan en el total)',
  Usados: 'Usados',
  'Valor das parcelas': 'Valor de las cuotas',
  'Valor do acerto': 'Valor del acerto',
  'Valor recebido': 'Valor cobrado',
  'Valor vendido (VD)': 'Valor vendido (VD)',
  Vencido: 'Vencido',
  'Vencido há 31 a 60 dias': 'Vencido hace 31 a 60 días',
  'Vencido há até 30 dias': 'Vencido hace hasta 30 días',
  'Vencido há mais de 60 dias': 'Vencido hace más de 60 días',
  Vencidos: 'Vencidos',
  'Vendas canceladas (fora do total)': 'Ventas canceladas (fuera del total)',
  Vendedores: 'Representantes',
  'Vendedores acima do limite': 'Representantes por encima del límite',
  'Vendedores com devolução': 'Representantes con devolución',
  'Vendedores com maleta atrasada': 'Representantes con maleta atrasada',
  Vendidas: 'Vendidas',
  Vendido: 'Vendido',
  'Vendido líquido': 'Vendido neto',
  'Voltou em crédito': 'Volvió como crédito',
  'Voltou em dinheiro': 'Volvió en efectivo',
};

/** Valores de linha: situações, resultados e descrições fixas (`ConsultasDe*`, `CodigosEmConflito`). */
const VALORES: Record<string, string> = {
  // computadores e acessos
  'Esperando a sua liberação': 'Esperando su habilitación',
  'Trocado por outro': 'Cambiada por otra',
  Bloqueado: 'Bloqueada',
  Entrou: 'Entró',
  'Senha errada': 'Contraseña incorrecta',
  'Recusada: acesso bloqueado': 'Rechazada: acceso bloqueado',
  'Usuário inativo': 'Usuario inactivo',
  'Programa muito antigo': 'Programa muy antiguo',
  'Senha temporária vencida': 'Contraseña temporal vencida',
  'Computador que não combina com o acesso': 'Computadora que no coincide con el acceso',
  'Bloqueio retirado ao redefinir a senha': 'Bloqueo quitado al cambiar la contraseña',
  'Corona Gestão': 'Corona Gestión',
  'Pelo servidor': 'Por el servidor',
  // mudanças nos produtos e importações
  'Produto cadastrado': 'Producto registrado',
  'Preço de venda alterado': 'Precio de venta cambiado',
  'Custo alterado': 'Costo cambiado',
  'Fotos em massa': 'Fotos en masa',
  'Planilha de produtos': 'Planilla de productos',
  Criado: 'Creado',
  Atualizado: 'Actualizado',
  'Já existia': 'Ya existía',
  Recusado: 'Rechazado',
  // códigos repetidos ou parecidos
  'Parecido com o código de outro fornecedor': 'Parecido al código de otro proveedor',
  'Parecido com outro código (muda só espaço, traço ou letra maiúscula)':
    'Parecido a otro código (solo cambia un espacio, un guion o una mayúscula)',
  'Código de barras com número errado ou incompleto':
    'Código de barras con número equivocado o incompleto',
  // resultado da loja
  Vendas: 'Ventas',
  'Devoluções e trocas': 'Devoluciones y cambios',
  'Receita líquida': 'Ingreso neto',
  'Custo das peças vendidas': 'Costo de las piezas vendidas',
  'Lucro bruto': 'Ganancia bruta',
  Comissões: 'Comisiones',
  Perdas: 'Pérdidas',
  'Cobrado do vendedor': 'Cobrado al representante',
  'Resultado do período': 'Resultado del período',
  Venda: 'Venta',
  'Devolução ou troca (abate o mês da venda)':
    'Devolución o cambio (descuenta del mes de la venta)',
  'Custo da peça vendida': 'Costo de la pieza vendida',
  'Comissão da venda': 'Comisión de la venta',
  'Estorno da comissão': 'Anulación de la comisión',
  'Falta no acerto': 'Faltante en el acerto',
  'Falta encontrada depois': 'Faltante encontrado después',
  'Avaria no estoque': 'Avería en el stock',
  'Avaria desfeita': 'Avería deshecha',
  'Inventário com menos peças': 'Inventario con menos piezas',
  'Inventário desfeito': 'Inventario deshecho',
  'Falta cobrada no acerto': 'Faltante cobrado en el acerto',
  'Nota do consignado acertada': 'Nota del consignado acertada',
  'Custo da peça vendida (nota do consignado)': 'Costo de la pieza vendida (nota del consignado)',
  'Falta da maleta cobrada do representante': 'Faltante de la maleta cobrado al representante',
};

/** Textos do resultado com o número da nota ou o código da maleta no meio (ADR-0017): troca só as palavras. */
const COM_NUMERO: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Comissão da cliente na nota (.+)$/, (m) => `Comisión de la cliente en la nota ${m[1]!}`],
  [
    /^Falta na maleta (.+) \(cobrada do representante\)$/,
    (m) => `Faltante en la maleta ${m[1]!} (cobrado al representante)`,
  ],
  [
    /^Falta na maleta (.+) \(perda da loja\)$/,
    (m) => `Faltante en la maleta ${m[1]!} (pérdida de la tienda)`,
  ],
];

/** O texto que o servidor escreve numa linha do resultado: a tabela dos fixos, depois os que levam número ou código. */
function descricaoDoResultado(texto: string): string {
  if (Object.hasOwn(VALORES, texto)) return VALORES[texto]!;
  for (const [padrao, traduzir] of COM_NUMERO) {
    const m = padrao.exec(texto);
    if (m) return traduzir(m);
  }
  return texto;
}

/** Auditoria: o nome da ação (`TextoDaAuditoria.acoes`). */
const ACOES: Record<string, string> = {
  'Usuário criado': 'Usuario creado',
  'Usuário alterado': 'Usuario cambiado',
  'Usuário inativado': 'Usuario desactivado',
  'Usuário reativado': 'Usuario reactivado',
  'Senha redefinida': 'Contraseña restablecida',
  'Cadastro reativado': 'Registro reactivado',
  'Cadastro inativado': 'Registro desactivado',
  'Produto cadastrado': 'Producto registrado',
  'Preço de venda alterado': 'Precio de venta cambiado',
  'Custo alterado': 'Costo cambiado',
  'Estoque mínimo alterado': 'Stock mínimo cambiado',
  'Venda registrada': 'Venta registrada',
  'Venda cancelada': 'Venta cancelada',
  'Devolução registrada': 'Devolución registrada',
  'Devolução cancelada': 'Devolución cancelada',
  'Devolução mantida pela dona': 'Devolución mantenida por la dueña',
  'Devolução desfeita': 'Devolución deshecha',
  'Troca registrada': 'Cambio registrado',
  'Troca cancelada': 'Cambio cancelado',
  'Autorização pedida': 'Autorización pedida',
  'Autorização aprovada': 'Autorización aprobada',
  'Autorização negada': 'Autorización rechazada',
  'Autorização vencida': 'Autorización vencida',
  'Crédito sem saldo na venda': 'Crédito sin saldo en la venta',
  'Crédito sem saldo mantido': 'Crédito sin saldo mantenido',
  'Crédito transferido': 'Crédito transferido',
  'Maleta começada': 'Maleta empezada',
  'Maleta começada descartada': 'Maleta empezada descartada',
  'Maleta enviada': 'Maleta enviada',
  'Maleta cancelada': 'Maleta cancelada',
  'Maleta passada para outro representante': 'Maleta pasada a otro representante',
  'Devolução de maleta registrada': 'Devolución de maleta registrada',
  'Devolução de maleta desfeita': 'Devolución de maleta deshecha',
  'Maleta conferida': 'Maleta verificada',
  'Acerto iniciado': 'Acerto iniciado',
  'Acerto desfeito': 'Acerto deshecho',
  'Acerto fechado': 'Acerto cerrado',
  'Pendência decidida': 'Pendiente decidido',
  'Regra da comissão alterada': 'Regla de la comisión cambiada',
  'Garantia alterada': 'Garantía cambiada',
  'Semana fechada': 'Semana cerrada',
  'Compra registrada': 'Compra registrada',
  'Compra cancelada': 'Compra cancelada',
  'Contas a pagar geradas': 'Cuentas por pagar generadas',
  'Contas a pagar canceladas': 'Cuentas por pagar canceladas',
  'Pagamento ao fornecedor registrado': 'Pago al proveedor registrado',
  'Pagamento ao fornecedor estornado': 'Pago al proveedor anulado',
  'Recebimento do cliente registrado': 'Cobro del cliente registrado',
  'Recebimento do cliente estornado': 'Cobro del cliente anulado',
  'Recebimento do vendedor registrado': 'Cobro del representante registrado',
  'Recebimento do vendedor estornado': 'Cobro del representante anulado',
  'Lançamento do caixa registrado': 'Movimiento de caja registrado',
  'Lançamento do caixa estornado': 'Movimiento de caja anulado',
  'Categoria do caixa criada': 'Categoría de caja creada',
  'Categoria do caixa alterada': 'Categoría de caja cambiada',
  'Contagem iniciada': 'Conteo iniciado',
  'Contagem fechada': 'Conteo cerrado',
  'Contagem cancelada': 'Conteo cancelado',
  'Computador liberado': 'Computadora habilitada',
  'Computador bloqueado': 'Computadora bloqueada',
  'Computador trocado': 'Computadora cambiada',
  'Envio tentado de novo': 'Envío reintentado',
  'Envio descartado': 'Envío descartado',
  'Envio guardado à parte': 'Envío guardado aparte',
  'Envio guardado aprovado': 'Envío guardado aprobado',
  'Envio guardado descartado': 'Envío guardado descartado',
  'Cliente cadastrado pelo vendedor': 'Cliente registrado por el representante',
  'Cliente alterado pelo vendedor': 'Cliente cambiado por el representante',
  'Dado do cliente substituído': 'Dato del cliente reemplazado',
  'Restrição do vendedor alterada': 'Restricción del representante cambiada',
  'Restrição alterada': 'Restricción cambiada',
};

/** Auditoria: o registro mexido (`TextoDaAuditoria.areas`). */
const AREAS: Record<string, string> = {
  Produto: 'Producto',
  Usuário: 'Usuario',
  Venda: 'Venta',
  Devolução: 'Devolución',
  Troca: 'Cambio',
  Maleta: 'Maleta',
  Acerto: 'Acerto',
  'Pendência do acerto': 'Pendiente del acerto',
  Compra: 'Compra',
  'Conta a pagar': 'Cuenta por pagar',
  'Pagamento a fornecedor': 'Pago a proveedor',
  'Recebimento do cliente': 'Cobro del cliente',
  'Recebimento do vendedor': 'Cobro del representante',
  Caixa: 'Caja',
  'Categoria do caixa': 'Categoría de caja',
  Configuração: 'Configuración',
  Semana: 'Semana',
  'Contagem do estoque': 'Conteo del stock',
  Estoque: 'Stock',
  Autorização: 'Autorización',
  'Crédito do cliente': 'Crédito del cliente',
  'Crédito sem saldo': 'Crédito sin saldo',
  Computador: 'Computadora',
  'Envio do computador': 'Envío de la computadora',
  'Envio guardado à parte': 'Envío guardado aparte',
  Cliente: 'Cliente',
  'Conferência da maleta': 'Verificación de la maleta',
  Vendedor: 'Representante',
  Restrição: 'Restricción',
  Praça: 'Plaza',
  Categoria: 'Categoría',
  Fornecedor: 'Proveedor',
};

/** Auditoria: o nome do campo no antes e no depois (`TextoDaAuditoria.campos`). */
const CAMPOS: Record<string, string> = {
  'Preço de venda': 'Precio de venta',
  'Preço de custo': 'Precio de costo',
  'Estoque mínimo': 'Stock mínimo',
  'Dentro da garantia': 'Dentro de la garantía',
  'Valor reembolsado': 'Valor reembolsado',
  'Valor devolvido': 'Valor devuelto',
  'Valor em crédito': 'Valor en crédito',
  'Valor abatido': 'Valor descontado',
  'Forma do reembolso': 'Forma del reembolso',
  'Motivos da revisão': 'Motivos de la revisión',
  Situação: 'Estado',
  Ativo: 'Activo',
  Login: 'Usuario',
  Nome: 'Nombre',
  Restrição: 'Restricción',
  'Bloqueia nova maleta': 'Bloquea nueva maleta',
  Desconto: 'Descuento',
  Subtotal: 'Subtotal',
  Total: 'Total',
  Motivo: 'Motivo',
  Destino: 'Destino',
  Venda: 'Venta',
  Crédito: 'Crédito',
  Autorização: 'Autorización',
  'Tipo de acesso': 'Tipo de acceso',
  Vendedor: 'Representante',
  Código: 'Código',
  Descrição: 'Descripción',
  Quantidade: 'Cantidad',
  Valor: 'Valor',
  Tipo: 'Tipo',
  'Forma de pagamento': 'Forma de pago',
  'Registrada pela dona': 'Registrada por la dueña',
};

const SIM_NAO: Record<string, string> = { Sim: 'Sí', Não: 'No', 'sem valor': 'sin valor' };

const buscar = (mapa: Record<string, string>, texto: string) =>
  Object.hasOwn(mapa, texto) ? mapa[texto]! : texto;

/** O rótulo de um total em espanhol, ou o próprio texto quando não é um dos conhecidos. */
export function doServidor(rotulo: string): string {
  return buscar(TOTAIS, rotulo);
}

/** "Campo: valor; Campo: valor" (`TextoDaAuditoria.dosCampos`): troca o nome do campo e os valores fixos. */
function camposDaAuditoria(texto: string): string {
  return texto
    .split('; ')
    .map((parte) => {
      const corte = parte.indexOf(': ');
      if (corte < 0) return parte;
      const campo = parte.slice(0, corte);
      if (!Object.hasOwn(CAMPOS, campo)) return parte;
      return `${CAMPOS[campo]!}: ${buscar(SIM_NAO, parte.slice(corte + 2))}`;
    })
    .join('; ');
}

type Linha = Record<string, unknown>;

/** Que campos de cada relatório o servidor escreve em palavras, e com qual tabela. */
const CAMPOS_DAS_LINHAS: Record<string, Record<string, (texto: string) => string>> = {
  'alteracoes-de-produtos': { descricao: (t) => buscar(VALORES, t) },
  'resultado-das-importacoes': {
    tipoNaTela: (t) => buscar(VALORES, t),
    resultadoNaTela: (t) => buscar(VALORES, t),
  },
  'codigos-em-conflito': { descricao: (t) => buscar(VALORES, t) },
  'controle-auditoria': {
    oQueFoi: (t) => buscar(ACOES, t),
    area: (t) => buscar(AREAS, t),
    antes: camposDaAuditoria,
    depois: camposDaAuditoria,
  },
  'controle-computadores': { situacaoNaTela: (t) => buscar(VALORES, t) },
  'controle-acessos': {
    resultadoNaTela: (t) => buscar(VALORES, t),
    aplicativo: (t) => buscar(VALORES, t),
  },
  // A linha do caixa traz o nome da categoria, que a dona cadastra: só os nomes fixos estão na tabela.
  'financeiro-resultado': { titulo: (t) => buscar(VALORES, t) },
  'financeiro-resultado-registros': { descricao: descricaoDoResultado },
};

/** A linha como veio do servidor, com os valores conhecidos em espanhol. */
export function linhaDoServidor(relatorio: string, linha: Linha): Linha {
  const campos = CAMPOS_DAS_LINHAS[relatorio];
  if (!campos) return linha;
  const saida: Linha = { ...linha };
  for (const [campo, traduzir] of Object.entries(campos)) {
    const v = saida[campo];
    if (typeof v === 'string') saida[campo] = traduzir(v);
  }
  // "Pelo servidor" só quando não foi uma pessoa: um nome de pessoa nunca é trocado.
  if (
    relatorio === 'controle-auditoria' &&
    saida.origem === 'COMANDO' &&
    typeof saida.quem === 'string'
  )
    saida.quem = buscar(VALORES, saida.quem);
  if (relatorio === 'financeiro-resultado' && saida.chave === 'CAIXA') saida.titulo = linha.titulo;
  return saida;
}
