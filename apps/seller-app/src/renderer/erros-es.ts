/**
 * Mensagens de erro em ESPANHOL, pelo código do erro (`CodigoErro` da API e os códigos que o próprio computador
 * dá quando recusa uma gravação). Em português a tela mostra a mensagem que veio da API ou do computador, que já é
 * o texto do glossário. Código que não está aqui: a tela mostra a mensagem como veio (nada se perde).
 * Os textos seguem docs/glossario-interface.md (coluna em espanhol).
 */
export const ERROS_ES: Readonly<Record<string, string>> = Object.freeze({
  // --- Gerais e entrada ---
  ERRO_INTERNO:
    'Algo salió mal ahora. Intente de nuevo. Si sigue igual, hable con el soporte del sistema.',
  ROTA_NAO_ENCONTRADA:
    'No encontramos lo que pidió. Actualice la aplicación e intente de nuevo. Si sigue igual, hable con el soporte del sistema.',
  DADOS_INVALIDOS: 'Algunos datos no están correctos. Revise lo que completó e intente de nuevo.',
  PEDIDO_INVALIDO:
    'No se pudo entender el pedido. Actualice la aplicación e intente de nuevo. Si sigue igual, hable con el soporte del sistema.',
  SEM_PERMISSAO:
    'No tiene acceso a esta parte del sistema. Actualice la aplicación e intente de nuevo. Si sigue igual, hable con el soporte del sistema.',
  LOGIN_INVALIDO:
    'No se pudo entrar. Usuario o contraseña incorrectos. Revise lo que escribió e intente de nuevo.',
  USUARIO_DESATIVADO:
    'Su acceso está inactivo. Hable con la dueña de la tienda para volver a usar el sistema.',
  SESSAO_TERMINADA:
    'Su sesión terminó. Entre de nuevo con su usuario y su contraseña para continuar.',
  ACESSO_BLOQUEADO:
    'Acceso bloqueado por unos minutos. Usted se equivocó de contraseña varias veces. Por seguridad, espere unos minutos e intente de nuevo.',
  SENHA_TEMPORARIA_VENCIDA:
    'Su contraseña temporal venció. La contraseña que recibió vale solo por unos días, y ese plazo terminó. Pídale otra a la dueña.',
  TROCA_DE_SENHA_OBRIGATORIA:
    'Cree su contraseña nueva. La contraseña que recibió es temporal. Para continuar, cree una contraseña nueva que solo usted sepa.',
  SENHA_LONGA_DEMAIS:
    'Esta contraseña es demasiado larga. Elija una más corta, de 36 caracteres como máximo.',
  SENHA_FRACA:
    'La contraseña nueva todavía no está bien. Tiene que tener por lo menos 8 caracteres, con letras y números.',
  SENHA_IGUAL_A_TEMPORARIA:
    'La contraseña nueva tiene que ser distinta de la temporal. Elija otra.',
  APP_TIPO_INVALIDO:
    'No se pudo entender el pedido. Actualice la aplicación e intente de nuevo. Si sigue igual, hable con el soporte del sistema.',
  APP_DESATUALIZADO: 'Su aplicación está desactualizada. Actualícela para seguir usándola.',
  APP_INCOMPATIVEL:
    'Esta no es la aplicación de su acceso. Abra la otra aplicación de Corona Semijoias.',
  // --- Vendas, clientes e maleta (API) ---
  VENDA_NAO_ENCONTRADA: 'No encontramos esta venta. Actualice la pantalla e intente de nuevo.',
  VENDEDOR_DESATIVADO: 'Este representante está inactivo. Hable con la dueña.',
  VENDA_JA_REGISTRADA_DIFERENTE:
    'Esta venta ya fue registrada con otros datos. Revise sus ventas antes de registrar de nuevo.',
  VENDA_SEM_SALDO: 'No hay piezas suficientes en su maleta para esta venta.',
  DESCONTO_ACIMA_DO_LIMITE: 'El descuento pasa del límite que definió la dueña. Baje el descuento.',
  VENDA_JA_ESTORNADA: 'Esta venta ya fue anulada y no puede cambiar.',
  ESTORNO_SO_DA_DONA: 'Solo se puede anular la venta el mismo día. Pídale a la dueña que la anule.',
  MALETA_NAO_ESTA_COM_VOCE: 'Esta maleta no está disponible para vender. Actualice la pantalla.',
  MALETA_EM_OUTRO_APARELHO:
    'Esta maleta ya está en otra computadora. Pídale a la dueña que libere esta computadora.',
  PECA_NAO_ENCONTRADA: 'Esta pieza no consta en su maleta.',
  MALETA_JA_CONFERIDA:
    'Esta maleta ya fue controlada. Actualice la pantalla para ver el resultado.',
  CLIENTE_CPF_JA_CADASTRADO:
    'Este cliente ya está registrado. Elija el cliente que ya existe, en vez de registrarlo de nuevo.',
  CLIENTE_JA_REGISTRADO_DIFERENTE:
    'Este cliente ya fue registrado con otros datos. Revise la lista de clientes antes de registrar de nuevo.',
  CLIENTE_DE_OUTRO_VENDEDOR:
    'Este cliente lo atiende otro representante. Solo quien atiende al cliente cambia su registro. Hable con la dueña.',
  MALETA_NAO_CONFERIDA:
    'Esta maleta todavía no fue controlada. Controle todas las piezas de la maleta antes de vender.',
  MALETA_EM_ACERTO: 'Esta maleta está en acerto. Espere a que la dueña termine el acerto.',
  // --- Devolução, troca e crédito ---
  DEVOLUCAO_NAO_ENCONTRADA:
    'No encontramos esta devolución. Actualice la pantalla e intente de nuevo.',
  DEVOLUCAO_JA_REGISTRADA_DIFERENTE:
    'Esta devolución ya fue registrada con otros datos. Revise las devoluciones antes de registrar de nuevo.',
  DEVOLUCAO_ACIMA_DO_VENDIDO:
    'Esta cantidad pasa de lo que el cliente compró en esta venta. Revise la cantidad.',
  GARANTIA_VENCIDA: 'Pasó el plazo de la garantía. Pídale autorización a la dueña.',
  VENDA_A_PRAZO: 'Esta venta tiene cuotas; su devolución llega pronto.',
  VENDA_A_PRAZO_SEM_DEVOLUCAO: 'Esta venta tiene cuotas; su devolución llega pronto.',
  VENDA_COM_DEVOLUCAO: 'Esta venta ya tiene devolución. Cancele la devolución antes de anular.',
  CANCELAR_DEVOLUCAO_SO_DA_DONA:
    'Solo se puede cancelar la devolución el mismo día. Pídale a la dueña que la cancele.',
  DEVOLUCAO_JA_CANCELADA: 'Esta devolución ya fue cancelada y no puede cambiar.',
  DEVOLUCAO_NAO_PODE_SER_CANCELADA:
    'La dueña ya decidió sobre esta devolución y ya no se puede cancelar.',
  PECA_DA_DEVOLUCAO_JA_VENDIDA:
    'La pieza de esta devolución ya se vendió de nuevo y la devolución no se puede cancelar. Hable con la dueña.',
  AUTORIZACAO_NAO_ENCONTRADA:
    'No encontramos este pedido de autorización. Actualice la pantalla e intente de nuevo.',
  AUTORIZACAO_JA_REGISTRADA_DIFERENTE:
    'Este pedido de autorización ya fue hecho con otros datos. Revise los pedidos antes de pedir de nuevo.',
  AUTORIZACAO_DESNECESSARIA:
    'Esta devolución está dentro del plazo. Registre la devolución directamente.',
  AUTORIZACAO_JA_PEDIDA:
    'Ya hay un pedido de autorización para esta venta. Espere la respuesta de la dueña o use la autorización aprobada.',
  AUTORIZACAO_JA_DECIDIDA:
    'La dueña ya decidió este pedido de autorización y la decisión no cambia.',
  AUTORIZACAO_NAO_APROVADA:
    'Este pedido de autorización todavía no fue aprobado o fue negado. Espere la respuesta de la dueña.',
  AUTORIZACAO_JA_USADA:
    'Esta autorización ya se usó en una devolución. Pídale otra autorización a la dueña.',
  AUTORIZACAO_VENCIDA:
    'La autorización vale 7 días y ya venció. Pídale otra autorización a la dueña.',
  AUTORIZACAO_NAO_CONFERE:
    'Use la misma venta, el mismo motivo y como máximo las piezas que autorizó la dueña.',
  DEVOLUCAO_PRECISA_DE_AUTORIZACAO:
    'Esta devolución pasa del valor que la dueña aprueba antes. Pídale autorización a la dueña.',
  TROCA_NAO_ENCONTRADA: 'No encontramos este cambio. Actualice la pantalla e intente de nuevo.',
  TROCA_JA_REGISTRADA_DIFERENTE:
    'Este cambio ya fue registrado con otros datos. Revise los cambios antes de registrar de nuevo.',
  TROCA_NAO_CONFERE:
    'Los valores de este cambio no cerraron y no se guardó nada. Intente de nuevo; si sigue igual, hable con la dueña.',
  DEVOLUCAO_NAO_CONFERE:
    'Los valores de esta devolución no cerraron y no se guardó nada. Intente de nuevo; si sigue igual, hable con la dueña.',
  TROCA_JA_CANCELADA: 'Este cambio ya fue cancelado y no puede cambiar.',
  TROCA_NAO_PODE_SER_CANCELADA: 'La dueña ya decidió sobre este cambio y ya no se puede cancelar.',
  CANCELAR_TROCA_SO_DA_DONA:
    'Solo se puede cancelar el cambio el mismo día. Pídale a la dueña que lo cancele.',
  CREDITO_DA_TROCA_JA_USADO:
    'El crédito que sobró de este cambio ya se usó en otra compra y el cambio no se puede cancelar. Hable con la dueña.',
  CREDITO_DA_DEVOLUCAO_JA_USADO:
    'El crédito de esta devolución ya se usó en otra compra y la devolución no se puede cancelar. Hable con la dueña.',
  VENDA_DE_TROCA: 'Esta venta es parte de un cambio. Use Cancelar cambio.',
  DEVOLUCAO_DE_TROCA: 'Esta devolución es parte de un cambio. Use Cancelar cambio.',
  CREDITO_NAO_ENCONTRADO:
    'No encontramos este crédito del cliente. Actualice la pantalla e intente de nuevo.',
  CREDITO_DE_OUTRO_CLIENTE:
    'Este crédito es de otro cliente. Use solo el crédito del cliente de esta venta.',
  CREDITO_SEM_SALDO: 'Este crédito ya se usó todo o fue cancelado. Elija otra forma de pago.',
  CREDITO_ACIMA_DO_SALDO:
    'El valor pasa de lo que queda en este crédito. Baje el valor y pague el resto de otra forma.',
  CREDITO_REPETIDO: 'El mismo crédito aparece más de una vez. Use el crédito una sola vez.',
  CREDITO_SEM_ID: 'Elija el crédito del cliente que se usó en el pago.',
  CREDITO_EM_OUTRA_FORMA: 'El crédito solo vale con la forma de pago crédito del cliente.',
  PAGO_SEM_DIFERENCA:
    'La pieza nueva vale menos que la devuelta: no hay diferencia a pagar. Lo que sobra queda de crédito.',
  // --- Cuotas y cobros ---
  RECEBIMENTO_ACIMA_DO_EM_ABERTO:
    'El valor pasa de lo que falta pagar en esta venta. Revise el valor.',
  VENDA_SEM_VALOR_EM_ABERTO: 'Esta venta no tiene nada por cobrar.',
  RECEBIMENTO_JA_REGISTRADO_DIFERENTE:
    'Este cobro ya fue registrado con otros datos. Revise los cobros antes de registrar de nuevo.',
  RECEBIMENTO_NAO_ENCONTRADO:
    'No encontramos este cobro. Actualice la pantalla e intente de nuevo.',
  RECEBIMENTO_JA_ESTORNADO: 'Este cobro ya fue anulado y no puede cambiar.',
  ESTORNO_DE_RECEBIMENTO_SO_DA_DONA:
    'Solo se puede anular el cobro el mismo día. Pídale a la dueña que lo anule.',
  PAGAMENTO_NA_VENDA_SO_PELO_ESTORNO_DA_VENDA:
    'Este pago se hizo en el momento de la venta. Para corregirlo, anule la venta.',
  PARCELAMENTO_SEM_SALDO: 'Esta venta ya está pagada. No hay cuotas.',
  VENCIMENTO_NO_PASSADO: 'El primer vencimiento no puede ser antes del día de la venta.',
  VENCIMENTO_LONGE_DEMAIS:
    'El primer vencimiento está demasiado lejos. Elija una fecha hasta un año después de la venta.',
  MOTIVO_DO_ESTORNO_DO_RECEBIMENTO: 'Escriba el motivo de anular el cobro.',
  // --- Acerto ---
  ACERTO_NAO_ENCONTRADO: 'No encontramos este acerto. Actualice la lista e intente de nuevo.',
  ACERTO_NAO_ENCONTRADO_NO_COMPUTADOR:
    'No encontramos este acerto en esta computadora. Actualice la pantalla e intente de nuevo.',
  ACERTO_EM_ANDAMENTO: 'Ya tiene un acerto en marcha. Termine ese acerto antes de empezar otro.',
  ACERTO_NAO_ESTA_EM_ANDAMENTO:
    'Este acerto ya terminó o fue deshecho. Abra la lista de acertos para ver cómo quedó.',
  ACERTO_DA_SEMANA_JA_EXISTE: 'Ya tiene acerto en esta semana.',
  SEM_MALETA_PARA_ACERTO: 'No tiene maleta para hacer el acerto ahora. Hable con la dueña.',
  ENVIOS_AGUARDANDO:
    'Todavía hay ventas en esta computadora esperando para ser enviadas. Conéctese a internet, espere a que termine el envío e intente de nuevo.',
  ACERTO_JA_FECHADO: 'Este acerto ya fue cerrado. Abra la lista de acertos para ver cómo quedó.',
  LEITURA_DEIXA_CONTAGEM_NEGATIVA:
    'No se pueden sacar más piezas de las que se contaron. Revise el conteo.',
  // --- Computador e envio ---
  APARELHO_NAO_LIBERADO:
    'Esta computadora todavía no fue habilitada por la dueña. Avísele a la dueña para que la habilite.',
  APARELHO_SUBSTITUIDO:
    'La dueña cambió esta computadora por otra. Use la computadora nueva para vender.',
  APARELHO_BLOQUEADO: 'La dueña desconectó esta computadora de la tienda. Hable con la dueña.',
  APARELHO_DE_OUTRA_PESSOA:
    'Esta computadora ya la usa otro representante. Cada representante usa su propia computadora. Hable con la dueña.',
  APARELHO_NAO_PODE_SER_LIBERADO:
    'Esta computadora fue bloqueada o cambiada y no puede volver a vender. Entre en la computadora que le dio la dueña.',
  FORMATO_NAO_ACEITO:
    'Este envío se hizo con una versión vieja de la aplicación y no se pudo aceptar. La dueña ya fue avisada.',
  CURSOR_INVALIDO:
    'Los datos de esta computadora se van a bajar de nuevo. Sus ventas guardadas siguen guardadas.',
  ENVIO_EM_ANDAMENTO: 'Sus ventas ya se están enviando. Espere un instante.',
  LOTE_GRANDE_DEMAIS:
    'Muchas ventas de una vez. El Corona Vendas va a enviar en partes más chicas.',
  DEPENDE_DE_ENVIO_RECUSADO:
    'Esta venta depende de otro registro que no fue aceptado. La dueña ya fue avisada.',
  // --- Só no computador (recusas locais) ---
  // --- Consignado al cliente (tarea 9.2): lo que el propio computador no deja guardar ---
  SEM_SEMANA_ABERTA: 'No hay una semana abierta. Toque "Nueva semana" para empezar.',
  PEDIDO_SEM_CLIENTE: 'Elija el cliente del pedido.',
  PEDIDO_SEM_MALETA: 'Elija la maleta antes de leer las piezas.',
  DATA_DO_PAGAMENTO_INVALIDA:
    'La fecha del pago no puede ser posterior a hoy. Elija hoy o un día que ya pasó.',
  DATA_DO_ACERTO_INVALIDA:
    'La fecha de cobranza no puede ser posterior a hoy. Elija hoy o un día que ya pasó.',
  DATA_DO_ACERTO_ANTES_DA_SAIDA:
    'La fecha de cobranza no puede ser anterior al día en que salió la nota. Elija el día de la salida o uno posterior.',
  DATA_DE_COBRANCA_INVALIDA: 'Revise la fecha de cobro.',
  PAGO_ACIMA_DO_DEVIDO: 'El valor pagado pasa de lo que el cliente debe. Revise los valores.',
  CLIENTE_SEM_PENDENCIA: 'Este cliente no debe nada.',
  CADASTRO_DO_CLIENTE_INCOMPLETO:
    'Complete el nombre, la dirección (calle, número, barrio, ciudad y estado) y el teléfono del cliente.',
  FOTOS_DO_CLIENTE_FALTAM:
    'Faltan fotos: saque la foto del cliente y el frente y el dorso del documento.',
  FOTO_INVALIDA: 'No se pudo usar esta foto. Saque otra o elija otro archivo.',
  PECA_NAO_ESTA_NA_NOTA: 'Esta pieza no está en la nota del cliente.',
  NUMERO_DA_SEMANA_INVALIDO: 'Revise el número de la semana.',
  ITEM_DO_PEDIDO_NAO_ENCONTRADO: 'No encontramos esta pieza en el pedido. Actualice la pantalla.',
  CLIENTE_DE_OUTRO_REPRESENTANTE: 'Este cliente no es suyo.',
  NOTA_SEM_ACERTO:
    'Este pedido todavía no fue cobrado. Haga la cobranza para generar el informe del cobro.',
  PECA_FORA_DA_MALETA: 'Esta pieza no consta en su maleta.',
  SEM_SALDO: 'Ya no hay piezas de esta en su maleta. Revise la cantidad.',
  DESCONTO_MAIOR_QUE_A_PECA: 'El descuento es mayor que el valor de la pieza.',
  PAGO_PASSA_DO_TOTAL: 'El valor pagado pasa del total de la venta. Revise los pagos.',
  PAGAMENTO_SEM_VALOR: 'El valor del pago tiene que ser mayor que cero.',
  CLIENTE_JA_CADASTRADO: 'Este cliente ya está registrado.',
  CLIENTE_NAO_ENCONTRADO:
    'No encontramos este cliente en esta computadora. Actualice la pantalla e intente de nuevo.',
  MALETA_NAO_ENCONTRADA:
    'No encontramos esta maleta en esta computadora. Actualice la pantalla e intente de nuevo.',
  CADASTRO_NAO_ENCONTRADO:
    'No encontramos este cliente. Puede que la dueña lo haya quitado. Actualice la pantalla e intente de nuevo.',
  SEMANA_NAO_ENCONTRADA:
    'No encontramos la semana de este pedido. Actualice la pantalla e intente de nuevo. Si sigue igual, hable con la dueña.',
  REMESSA_NAO_ENCONTRADA: 'No encontramos esta maleta. Actualice la pantalla e intente de nuevo.',
  PRAZO_ESGOTADO:
    'Esta computadora estuvo muchos días sin internet. Conéctese a internet para hacer ventas nuevas.',
  RELOGIO_ERRADO:
    'La fecha de esta computadora parece estar mal. Revise la fecha y la hora de la computadora y conéctese a internet para continuar.',
  COMPUTADOR_DESLIGADO: 'Esta computadora ya no puede registrar ventas. Hable con la dueña.',
  MALETA_SEM_CONFERENCIA: 'Esta maleta todavía no fue controlada.',
  CONSULTA_SO_COM_INTERNET: 'Esta consulta no se hace en la computadora.',
  SEM_BANCO_LOCAL:
    'Esta computadora todavía no está lista para guardar sus ventas. Conéctese a internet y entre de nuevo.',
  FORA_DO_PRAZO: 'Pasó el plazo de la garantía. Pídale autorización a la dueña.',
  ACIMA_DO_VENDIDO: 'Esta cantidad pasa de lo que el cliente compró. Revise la cantidad.',
  MOTIVO_INVALIDO: 'Elija el motivo de la devolución: desistimiento, defecto, no le quedó u otro.',
  OBSERVACAO_OBRIGATORIA: 'Cuente el motivo de la devolución en el campo de observación.',
  TEXTO_LONGO: 'Use como máximo 400 caracteres.',
  DEFEITO_COM_PECA_BOA: 'Con el motivo defecto, marque las piezas como con defecto.',
  ESTADO_INVALIDO: 'Diga si la pieza volvió buena o con defecto.',
  QUANTIDADE_INVALIDA: 'Indique una cantidad mayor que cero.',
  PECA_REPETIDA:
    'La misma pieza aparece más de una vez con el mismo estado. Junte las cantidades en una sola línea.',
  PECA_FORA_DA_VENDA: 'Esta pieza no consta en esta venta.',
  FORMA_DO_REEMBOLSO:
    'Elija cómo se devolvió el dinero: efectivo, transferencia, tarjeta o cheque.',
  SEM_PECAS: 'Indique por lo menos una pieza devuelta.',
  SEM_PECAS_NOVAS: 'Indique las piezas que se llevó el cliente.',
  MOTIVO_DO_CANCELAMENTO_DA_DEVOLUCAO: 'Escriba el motivo para cancelar la devolución.',
  MOTIVO_DO_CANCELAMENTO_DA_TROCA: 'Escriba el motivo para cancelar el cambio.',
  // --- Senha sem internet e banco local ---
  SENHA_ERRADA: 'Usuario o contraseña incorrectos. Revise lo que escribió e intente de nuevo.',
  SENHA_BLOQUEADA:
    'La contraseña se escribió mal muchas veces. Conéctese a internet y entre de nuevo para continuar.',
  OUTRO_USUARIO:
    'Esta computadora ya tiene los datos de otra persona. Entre con el usuario que se muestra en la pantalla. Si esta computadora ahora es suya, use "Esta computadora es de otra persona". Si tiene dudas, hable con la dueña de la tienda.',
  BANCO_NAO_ABRIU:
    'No se pudieron abrir los datos de esta computadora. Cierre el Corona Vendas y ábralo de nuevo. Si sigue igual, hable con la dueña de la tienda.',
  SEM_DADOS:
    'Para entrar al Corona Vendas por primera vez hace falta internet. Conéctese e intente de nuevo.',
  BANCO_ILEGIVEL:
    'No pudimos abrir los datos de esta computadora. Conéctese a internet para bajar todo de nuevo. Si había ventas sin enviar, avísele a la dueña.',
  MIGRACAO_EDITADA:
    'No se pudieron preparar los datos de esta computadora. Cierre y abra el Corona Vendas de nuevo. Si sigue igual, avísele a la dueña.',
  BANCO_MAIS_NOVO:
    'Este Corona Vendas es más viejo que los datos de esta computadora. Actualice el Corona Vendas para continuar.',
  MIGRACAO_FALHOU:
    'No se pudieron preparar los datos de esta computadora. Cierre y abra el Corona Vendas de nuevo. Si sigue igual, avísele a la dueña.',
  DISCO_CHEIO: 'La computadora no tiene espacio. Libere espacio e intente de nuevo.',
  NOTA_NAO_ENCONTRADA: 'No encontramos esta nota. Actualice la pantalla e intente de nuevo.',
  NOTA_JA_ACERTADA:
    'Esta nota ya fue liquidada. Para cambiar, anule la liquidación y hágala de nuevo.',
  SEMANA_DA_NOTA_FECHADA:
    'Esta semana ya fue cerrada. Abra una semana nueva para hacer otro pedido.',
  NUMERO_REPETIDO:
    'Este número de nota o de recibo ya fue usado por otro registro. Avise a la dueña de la tienda: el número ya está impreso.',
  DEVOLUCAO_MAIOR_QUE_O_LEVADO:
    'La devolución pasa de lo que el cliente se llevó en esta nota. Revise las cantidades devueltas.',
  COMISSAO_FORA_DO_LIMITE:
    'La comisión debe quedar entre 0% y 40%. Corrija el porcentaje e intente de nuevo.',
  DATA_DO_PAGAMENTO_NO_FUTURO:
    'La fecha del pago no puede ser posterior a hoy. Elija hoy o un día que ya pasó.',
  DATA_DO_ACERTO_NO_FUTURO:
    'La fecha de cobranza no puede ser posterior a hoy. Elija hoy o un día que ya pasó.',
  CONSIGNADO_JA_REGISTRADO_DIFERENTE:
    'Este registro ya fue hecho con otros datos. Revise los pedidos y las liquidaciones antes de registrar de nuevo.',
  ACERTO_JA_ESTORNADO:
    'Esta liquidación ya fue anulada y no se puede cambiar. Haga una nueva, si lo necesita.',
  RECIBO_NAO_ENCONTRADO: 'No encontramos este recibo. Actualice la pantalla e intente de nuevo.',
  RECIBO_JA_ESTORNADO_DO_CONSIGNADO:
    'Este recibo ya fue anulado y no se puede cambiar. Registre un pago nuevo, si lo necesita.',
  RECIBO_DO_ACERTO: 'Este recibo es de una liquidación. Para deshacerlo, anule la liquidación.',
  PAGAMENTO_INVALIDO:
    'Revise el pago: use efectivo, Pix, débito o crédito al contado, con valor mayor que cero y como máximo dos decimales.',
  MOTIVO_OBRIGATORIO: 'Cuente el motivo de la anulación para continuar.',
  PEDIDO_SEM_PECAS: 'El pedido no tiene piezas. Agregue al menos una pieza.',
  CLIENTE_AINDA_NAO_CHEGOU:
    'El registro del cliente aún no llegó al servidor. Intente de nuevo más tarde.',
  FOTO_DIFERENTE_DO_CADASTRO:
    'La foto enviada no es la del registro del cliente. Saque la foto de nuevo.',
  FOTO_DO_CLIENTE_NAO_ENCONTRADA: 'Este cliente no tiene esta foto.',
  FECHAMENTO_JA_EM_ANDAMENTO:
    'Ya hay un cierre en curso para esta maleta. Continúe desde donde quedó.',
  FECHAMENTO_NAO_ENCONTRADO: 'No hay un cierre en curso para esta maleta. Comience uno nuevo.',
  MALETA_JA_FECHADA: 'Esta maleta ya fue cerrada.',
  MALETA_NAO_PODE_FECHAR:
    'Solo se puede cerrar la maleta que está con el representante (enviada o conferida).',
});

/**
 * Junta à frase geral o motivo de verdade da recusa (o texto de cada campo, como o servidor manda, sem repetir).
 * Em espanhol, só a frase geral é traduzida; traduzir cada motivo fica para quando o servidor mandar uma chave estável.
 */
export function comMotivos(
  mensagem: string,
  campos: readonly { campo: string; mensagem: string }[] | undefined,
): string {
  const motivos = [
    ...new Set((campos ?? []).map((c) => c.mensagem.trim()).filter((m) => m && m !== mensagem)),
  ];
  return motivos.length > 0 ? `${mensagem} ${motivos.join(' ')}` : mensagem;
}

/**
 * A mensagem para a pessoa: em espanhol, pelo código (sem código conhecido, a mensagem como veio); em português,
 * a própria mensagem da API ou do computador. Nada de código técnico na tela.
 */
export function mensagemDoErro(
  idioma: 'es' | 'pt',
  codigo: string | undefined,
  mensagem: string | undefined,
  padrao: string,
): string {
  if (idioma === 'es' && codigo && Object.prototype.hasOwnProperty.call(ERROS_ES, codigo)) {
    return ERROS_ES[codigo] as string;
  }
  return mensagem ?? padrao;
}
