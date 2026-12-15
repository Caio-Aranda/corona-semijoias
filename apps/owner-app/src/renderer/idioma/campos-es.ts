/**
 * Os avisos de campo que o servidor manda em português (o motivo de cada campo recusado), em espanhol. `{}` marca o pedaço
 * que muda (número, código, nome) e vai para o mesmo lugar na frase em espanhol. `campos-em-espanhol.test.ts` lê o código
 * da API e acusa o aviso novo sem tradução.
 */
const FRASES: readonly (readonly [string, string])[] = [
  // Gerais
  ['Preencha este campo.', 'Complete este campo.'],
  ['Confira este campo e tente de novo.', 'Revise este campo e intente de nuevo.'],
  ['Atualize a tela e tente de novo.', 'Actualice la pantalla e intente de nuevo.'],
  [
    'Este identificador não é válido. Atualize o aplicativo e tente de novo.',
    'Este identificador no es válido. Actualice la aplicación e intente de nuevo.',
  ],
  [
    'Esta opção não existe mais. Atualize a tela e escolha de novo.',
    'Esta opción ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  ['A página não pode ser negativa.', 'La página no puede ser negativa.'],
  ['Escolha de 1 a {} itens por página.', 'Elija de 1 a {} ítems por página.'],
  ['Use no máximo {} caracteres.', 'Use como máximo {} caracteres.'],
  ['O valor não pode ser menor que zero.', 'El valor no puede ser menor que cero.'],
  ['Este valor é grande demais.', 'Este valor es demasiado grande.'],
  [
    'Use no máximo duas casas depois da vírgula.',
    'Use como máximo dos decimales después de la coma.',
  ],
  ['Use no máximo 2 casas depois da vírgula.', 'Use como máximo 2 decimales después de la coma.'],
  [
    'Use um valor em reais com no máximo duas casas depois da vírgula.',
    'Use un valor en reales con como máximo dos decimales después de la coma.',
  ],
  [
    'Digite um valor em reais, como 150 ou 150.50.',
    'Escriba un valor en reales, como 150 o 150.50.',
  ],
  [
    'Confira o valor: use só números, com ponto nos centavos.',
    'Revise el valor: use solo números, con punto en los centavos.',
  ],
  [
    'Informe um valor maior que zero, ou deixe vazio para não ter limite.',
    'Informe un valor mayor que cero, o deje vacío para no tener límite.',
  ],
  // Situações e filtros
  ['Escolha ATIVOS, INATIVOS ou TODOS.', 'Elija activos, inactivos o todos.'],
  ['Escolha ativos, inativos ou todos.', 'Elija activos, inactivos o todos.'],
  ['Escolha sim ou não.', 'Elija sí o no.'],
  ['Escolha uma situação da lista.', 'Elija un estado de la lista.'],
  ['Escolha uma das situações da lista.', 'Elija uno de los estados de la lista.'],
  ['Escolha uma das ações da lista.', 'Elija una de las acciones de la lista.'],
  ['Escolha um dos resultados da lista.', 'Elija uno de los resultados de la lista.'],
  ['Escolha um dos tipos de registro da lista.', 'Elija uno de los tipos de registro de la lista.'],
  ['Escolha um dos totais do relatório.', 'Elija uno de los totales del informe.'],
  [
    'Escolha uma das linhas do resultado: vendas, devoluções, custo, comissões, perdas, cobrado ou caixa.',
    'Elija una de las líneas del resultado: ventas, devoluciones, costo, comisiones, pérdidas, cobrado o caja.',
  ],
  [
    'Escolha uma das conferências da lista: C1, C2, C3, C4, C5, C7, C8, C9, C10, C11, C12 ou C13.',
    'Elija uno de los controles de la lista: C1, C2, C3, C4, C5, C7, C8, C9, C10, C11, C12 o C13.',
  ],
  [
    'Escolha uma das conferências da lista: K1, K2, K3, K4, K5, K6, K7, K8, K9 ou K10.',
    'Elija uno de los controles de la lista: K1, K2, K3, K4, K5, K6, K7, K8, K9 o K10.',
  ],
  ['Escolha um mês de 1 a 12.', 'Elija un mes de 1 a 12.'],
  ['Escolha de 0 a 365 dias.', 'Elija de 0 a 365 días.'],
  ['Escolha de 1 a 3650 dias.', 'Elija de 1 a 3650 días.'],
  ['Use um número de dias entre 1 e 365.', 'Use un número de días entre 1 y 365.'],
  ['Use de 1 a 365 dias para o retorno.', 'Use de 1 a 365 días para el retorno.'],
  ['Escolha: com foto ou sem foto.', 'Elija: con foto o sin foto.'],
  [
    'Escolha: sem estoque, abaixo do mínimo ou com estoque.',
    'Elija: sin stock, por debajo del mínimo o con stock.',
  ],
  ['Escolha representantes, clientes ou todos.', 'Elija representantes, clientes o todos.'],
  ['Escolha feitas, canceladas ou todas.', 'Elija hechas, canceladas o todas.'],
  ['Escolha concluída ou estornada.', 'Elija concluida o anulada.'],
  [
    'Escolha criado, atualizado, já existia ou recusado.',
    'Elija creado, actualizado, ya existía o rechazado.',
  ],
  ['Escolha em aberto, em acerto ou acertado.', 'Elija abierto, en acerto o acertado.'],
  ['Escolha o Corona Gestão ou o Corona Vendas.', 'Elija Corona Gestión o Corona Ventas.'],
  ['Escolha o período: de que dia até que dia.', 'Elija el período: desde qué día hasta qué día.'],
  [
    'A data final não pode ser antes da data inicial.',
    'La fecha final no puede ser antes de la fecha inicial.',
  ],
  [
    'A data final não pode ser antes da inicial.',
    'La fecha final no puede ser antes de la inicial.',
  ],
  [
    'A data inicial não pode ser depois da data final.',
    'La fecha inicial no puede ser después de la fecha final.',
  ],
  [
    'A data inicial não pode ser depois da final.',
    'La fecha inicial no puede ser después de la final.',
  ],
  [
    'O valor final não pode ser menor que o inicial.',
    'El valor final no puede ser menor que el inicial.',
  ],
  // Cliente, representante e acesso
  [
    'Confira o CPF ou o CNPJ: o número não parece estar certo.',
    'Revise el CPF o el CNPJ: el número no parece estar correcto.',
  ],
  ['Confira o CPF: ele não parece estar certo.', 'Revise el CPF: no parece estar correcto.'],
  ['Confira o CNPJ: ele não parece estar certo.', 'Revise el CNPJ: no parece estar correcto.'],
  ['Escolha o tipo do documento.', 'Elija el tipo de documento.'],
  [
    'Escolha o tipo do documento: CPF, RG, CI ou outro.',
    'Elija el tipo de documento: CPF, RG, CI u otro.',
  ],
  [
    'Escreva o número do documento ou deixe o tipo em branco.',
    'Escriba el número del documento o deje el tipo en blanco.',
  ],
  [
    'A data de nascimento não pode ser no futuro.',
    'La fecha de nacimiento no puede ser en el futuro.',
  ],
  [
    'Confira a data de nascimento: ela parece muito antiga.',
    'Revise la fecha de nacimiento: parece muy antigua.',
  ],
  ['Confira a data de nascimento.', 'Revise la fecha de nacimiento.'],
  [
    'O representante deste cliente não muda depois de escolhido. Deixe o mesmo representante.',
    'El representante de este cliente no cambia después de elegido. Deje el mismo representante.',
  ],
  ['Escolha uma das opções da lista.', 'Elija una de las opciones de la lista.'],
  [
    'Escolha um valor para o limite ou marque "Sem limite", não os dois.',
    'Escriba un valor para el límite o marque "Sin límite", no las dos cosas.',
  ],
  [
    'Informe o limite de consignação em reais ou marque "Sem limite".',
    'Informe el límite en reales o marque "Sin límite".',
  ],
  ['O limite não pode ser menor que zero.', 'El límite no puede ser menor que cero.'],
  ['A comissão deve ficar entre 0 e 100.', 'La comisión debe estar entre 0 y 100.'],
  ['Informe os dados do cliente.', 'Informe los datos del cliente.'],
  ['Informe o nome do cliente.', 'Informe el nombre del cliente.'],
  [
    'Informe o telefone ou o WhatsApp do cliente.',
    'Informe el teléfono o el WhatsApp del cliente.',
  ],
  ['Informe o cliente e o que mudou.', 'Informe el cliente y qué cambió.'],
  [
    'Escolha as três fotos: a do cliente e a frente e o verso do documento.',
    'Elija las tres fotos: la del cliente y el frente y el dorso del documento.',
  ],
  [
    'A foto do cliente não está correta. Tire a foto de novo.',
    'La foto del cliente no está bien. Saque la foto de nuevo.',
  ],
  ['Escolha o cliente que indicou.', 'Elija el cliente que lo recomendó.'],
  [
    'Escolha o cliente que indicou ou escreva o nome, não os dois.',
    'Elija el cliente que lo recomendó o escriba el nombre, no las dos cosas.',
  ],
  ['Escolha outro cliente em Indicado por.', 'Elija otro cliente en Recomendado por.'],
  ['Escolha um dos seus clientes.', 'Elija uno de sus clientes.'],
  [
    'Este cliente não está na lista da loja. Escolha ou cadastre o cliente.',
    'Este cliente no está en la lista de la tienda. Elija o registre el cliente.',
  ],
  ['Escolha um representante ativo.', 'Elija un representante activo.'],
  [
    'Este representante está desligado. Escolha um representante ativo.',
    'Este representante está inactivo. Elija un representante activo.',
  ],
  [
    'Este representante não existe mais. Atualize a tela e escolha de novo.',
    'Este representante ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  ['Escolha o representante.', 'Elija el representante.'],
  ['Escolha o vendedor deste acesso.', 'Elija el representante de este acceso.'],
  // Semana e praça
  [
    'O último dia não pode ser antes do primeiro dia.',
    'El último día no puede ser antes del primer día.',
  ],
  ['Para fechar a semana, use Fechar semana.', 'Para cerrar la semana, use Cerrar semana.'],
  ['Use um número a partir de 1.', 'Use un número a partir de 1.'],
  ['Use um número até 100000.', 'Use un número hasta 100000.'],
  [
    'Esta semana não existe mais. Atualize a tela e escolha de novo.',
    'Esta semana ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  [
    'Esta praça não existe mais. Atualize a tela e escolha de novo.',
    'Esta plaza ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  // Peça, fotos e importação
  ['Informe pelo menos um código para a peça.', 'Informe por lo menos un código para la pieza.'],
  ['Preencha o código da peça.', 'Complete el código de la pieza.'],
  ['Use no máximo {} caracteres em cada código.', 'Use como máximo {} caracteres en cada código.'],
  [
    'Escolha de onde vem o código: da loja, do fornecedor ou de barras.',
    'Elija de dónde viene el código: de la tienda, del proveedor o de barras.',
  ],
  [
    'O código de barras {} não confere. Leia o código de novo ou confira os números.',
    'El código de barras {} no coincide. Lea el código de nuevo o revise los números.',
  ],
  [
    'O código {} aparece mais de uma vez nesta peça.',
    'El código {} aparece más de una vez en esta pieza.',
  ],
  [
    'O fornecedor deste código não existe mais. Atualize a tela e escolha de novo.',
    'El proveedor de este código ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  ['O código principal não pode estar inativo.', 'El código principal no puede estar inactivo.'],
  ['Escolha apenas um código principal.', 'Elija solo un código principal.'],
  ['Deixe pelo menos um código ativo na peça.', 'Deje por lo menos un código activo en la pieza.'],
  ['O estoque mínimo não pode ser menor que zero.', 'El stock mínimo no puede ser menor que cero.'],
  [
    'Esta categoria não existe mais. Atualize a tela e escolha de novo.',
    'Esta categoría ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  [
    'Este fornecedor não existe mais. Atualize a tela e escolha de novo.',
    'Este proveedor ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  ['Use no máximo 30 letras em Tam./Ton.', 'Use como máximo 30 letras en Talle/Tono.'],
  ['Este arquivo está vazio. Escolha outro.', 'Este archivo está vacío. Elija otro.'],
  ['Envie a foto em JPG, PNG ou WebP.', 'Envíe la foto en JPG, PNG o WebP.'],
  ['A foto está vazia. Escolha a foto de novo.', 'La foto está vacía. Elija la foto de nuevo.'],
  [
    'A foto está vazia ou grande demais. Tire a foto de novo.',
    'La foto está vacía o es demasiado grande. Saque la foto de nuevo.',
  ],
  ['Escolha pelo menos uma foto para conferir.', 'Elija por lo menos una foto para revisar.'],
  ['Confira no máximo {} fotos por vez.', 'Revise como máximo {} fotos por vez.'],
  ['Escolha pelo menos uma foto para enviar.', 'Elija por lo menos una foto para enviar.'],
  ['Envie no máximo {} fotos por vez.', 'Envíe como máximo {} fotos por vez.'],
  ['Escolha planilha ou fotos.', 'Elija planilla o fotos.'],
  ['Não há nada para registrar.', 'No hay nada para registrar.'],
  ['Registre no máximo {} linhas por vez.', 'Registre como máximo {} líneas por vez.'],
  [
    'Cada linha precisa dizer de qual linha ou foto se trata.',
    'Cada línea tiene que decir de qué línea o foto se trata.',
  ],
  [
    'O resultado de cada linha deve ser criado, atualizado, já existia ou recusado.',
    'El resultado de cada línea debe ser creado, actualizado, ya existía o rechazado.',
  ],
  [
    'Este lote de importação já existe com outros dados. Comece uma importação nova.',
    'Este lote de importación ya existe con otros datos. Comience una importación nueva.',
  ],
  // Estoque e compras
  [
    'Informe a nova quantidade ou a diferença, só uma das duas.',
    'Informe la cantidad nueva o la diferencia, solo una de las dos.',
  ],
  ['Escolha entrada, saída ou perda.', 'Elija entrada, salida o pérdida.'],
  [
    'Escolha todas as peças, uma categoria ou um fornecedor.',
    'Elija todas las piezas, una categoría o un proveedor.',
  ],
  [
    'Escolha o que vai ser contado: todas as peças, uma categoria ou um fornecedor.',
    'Elija qué va a contar: todas las piezas, una categoría o un proveedor.',
  ],
  [
    'Para contar todas as peças, não escolha categoria nem fornecedor.',
    'Para contar todas las piezas, no elija categoría ni proveedor.',
  ],
  ['Escolha a categoria.', 'Elija la categoría.'],
  ['Escolha o fornecedor.', 'Elija el proveedor.'],
  ['Informe pelo menos uma peça.', 'Informe por lo menos una pieza.'],
  ['O mesmo lançamento aparece mais de uma vez.', 'El mismo movimiento aparece más de una vez.'],
  ['A quantidade não pode ser menor que zero.', 'La cantidad no puede ser menor que cero.'],
  [
    'O estoque já está com essa quantidade. Informe outra.',
    'El stock ya tiene esa cantidad. Informe otra.',
  ],
  [
    'Informe quantas peças a mais ou a menos. Não pode ser zero.',
    'Informe cuántas piezas de más o de menos. No puede ser cero.',
  ],
  ['Diga o motivo de desfazer este lançamento.', 'Diga el motivo para deshacer este movimiento.'],
  [
    'Diga o motivo do ajuste. Isso ajuda a entender a mudança depois.',
    'Diga el motivo del ajuste. Eso ayuda a entender el cambio después.',
  ],
  ['Escolha o produto e o tipo do lançamento.', 'Elija el producto y el tipo de movimiento.'],
  ['A quantidade é grande demais.', 'La cantidad es demasiado grande.'],
  [
    'A quantidade é grande demais. Confira o número.',
    'La cantidad es demasiado grande. Revise el número.',
  ],
  [
    'Não há peças nesta seleção para contar. Escolha outra.',
    'No hay piezas en esta selección para contar. Elija otra.',
  ],
  ['Informe quantas peças você contou.', 'Informe cuántas piezas contó.'],
  [
    'Informe quantas peças você contou (zero ou mais).',
    'Informe cuántas piezas contó (cero o más).',
  ],
  ['Informe uma quantidade maior que zero.', 'Informe una cantidad mayor que cero.'],
  [
    'A quantidade contada não pode ser menor que zero.',
    'La cantidad contada no puede ser menor que cero.',
  ],
  [
    'A quantidade contada é grande demais. Confira o número.',
    'La cantidad contada es demasiado grande. Revise el número.',
  ],
  ['Esta peça não faz parte desta contagem.', 'Esta pieza no es parte de este conteo.'],
  [
    'Não encontramos nenhuma peça com o código {}. Confira o código ou cadastre a peça.',
    'No encontramos ninguna pieza con el código {}. Revise el código o registre la pieza.',
  ],
  [
    'Não encontramos nenhuma peça com o código {}. Cadastre a peça antes de receber a compra.',
    'No encontramos ninguna pieza con el código {}. Registre la pieza antes de recibir la compra.',
  ],
  [
    'Esta peça não existe mais. Atualize a tela e escolha de novo.',
    'Esta pieza ya no existe. Actualice la pantalla y elija de nuevo.',
  ],
  [
    'O total da compra é grande demais. Confira as quantidades e os custos.',
    'El total de la compra es demasiado grande. Revise las cantidades y los costos.',
  ],
  ['Escolha o fornecedor da compra.', 'Elija el proveedor de la compra.'],
  ['Informe a data da compra.', 'Informe la fecha de la compra.'],
  ['A data da compra não pode ser no futuro.', 'La fecha de la compra no puede ser en el futuro.'],
  [
    'Use no máximo 60 caracteres no número da nota.',
    'Use como máximo 60 caracteres en el número de la nota.',
  ],
  [
    'Use no máximo 1000 caracteres nas observações.',
    'Use como máximo 1000 caracteres en las observaciones.',
  ],
  ['Informe pelo menos uma peça na compra.', 'Informe por lo menos una pieza en la compra.'],
  ['Use no máximo {} peças por compra.', 'Use como máximo {} piezas por compra.'],
  ['Preencha a linha ou tire ela da compra.', 'Complete la línea o quítela de la compra.'],
  [
    'Informe a peça pelo código ou escolhendo o produto, só um dos dois.',
    'Informe la pieza por el código o eligiendo el producto, solo una de las dos.',
  ],
  [
    'Informe o custo da peça. Pode ser zero, nunca menor.',
    'Informe el costo de la pieza. Puede ser cero, nunca menor.',
  ],
  ['O custo é grande demais. Confira o valor.', 'El costo es demasiado grande. Revise el valor.'],
  [
    'A peça "{}" aparece mais de uma vez nesta compra. Some as quantidades numa linha só.',
    'La pieza "{}" aparece más de una vez en esta compra. Sume las cantidades en una sola línea.',
  ],
  ['Diga o motivo de desfazer esta compra.', 'Diga el motivo para deshacer esta compra.'],
  // Maleta, fechamento e consignado
  [
    'Informe uma quantidade diferente de zero, de até {} peças.',
    'Informe una cantidad distinta de cero, de hasta {} piezas.',
  ],
  ['Informe pelo menos uma peça para devolver.', 'Informe por lo menos una pieza para devolver.'],
  ['Escolha a peça que está voltando.', 'Elija la pieza que está volviendo.'],
  [
    'A mesma peça aparece mais de uma vez. Junte as quantidades numa linha só.',
    'La misma pieza aparece más de una vez. Junte las cantidades en una sola línea.',
  ],
  [
    'Esta peça não está nesta maleta. Atualize a tela e confira.',
    'Esta pieza no está en esta maleta. Actualice la pantalla y revise.',
  ],
  [
    'Esta peça não está na maleta. Atualize a tela.',
    'Esta pieza no está en la maleta. Actualice la pantalla.',
  ],
  [
    'Esta peça não falta na maleta. Atualize a tela e confira.',
    'Esta pieza no falta en la maleta. Actualice la pantalla y revise.',
  ],
  [
    'Escolha o representante que vai receber a maleta.',
    'Elija el representante que va a recibir la maleta.',
  ],
  ['Escolha a semana para onde a maleta vai.', 'Elija la semana a la que va la maleta.'],
  ['Escolha o representante da maleta.', 'Elija el representante de la maleta.'],
  ['Escolha a semana da maleta.', 'Elija la semana de la maleta.'],
  ['Escolha se a maleta é nova ou uma reposição.', 'Elija si la maleta es nueva o una reposición.'],
  [
    'Use no máximo {} peças diferentes por maleta.',
    'Use como máximo {} piezas distintas por maleta.',
  ],
  [
    'Coloque pelo menos uma peça na maleta antes de enviar.',
    'Ponga por lo menos una pieza en la maleta antes de enviar.',
  ],
  ['Informe pelo menos uma peça lida.', 'Informe por lo menos una pieza leída.'],
  [
    'Informe pelo menos uma peça lida na volta.',
    'Informe por lo menos una pieza leída a la vuelta.',
  ],
  ['Confira a peça e a quantidade lidas.', 'Revise la pieza y la cantidad leídas.'],
  [
    'Confira a peça e a quantidade lidas na volta.',
    'Revise la pieza y la cantidad leídas a la vuelta.',
  ],
  ['A mesma leitura aparece duas vezes.', 'La misma lectura aparece dos veces.'],
  [
    'Para cada peça que falta, escolha Cobrar do representante ou Perda da loja.',
    'Para cada pieza que falta, elija Cobrar al representante o Pérdida de la tienda.',
  ],
  [
    'Diga o motivo da perda da loja. Isso ajuda a entender depois.',
    'Diga el motivo de la pérdida de la tienda. Eso ayuda a entender después.',
  ],
  [
    'A mesma peça aparece duas vezes. Escolha uma decisão só para cada peça.',
    'La misma pieza aparece dos veces. Elija una sola decisión para cada pieza.',
  ],
  ['Informe o valor pago.', 'Informe el valor pagado.'],
  [
    'Escolha como o representante pagou: Dinheiro ou Transferência.',
    'Elija cómo pagó el representante: efectivo o transferencia.',
  ],
  [
    'Esta falta ficou como perda da loja: não há o que cobrar do representante.',
    'Este faltante quedó como pérdida de la tienda: no hay nada que cobrar al representante.',
  ],
  ['Diga o motivo de desfazer este pagamento.', 'Diga el motivo para deshacer este pago.'],
  ['O motivo pode ter no máximo 500 letras.', 'El motivo puede tener como máximo 500 letras.'],
  ['Informe a nota e a semana do acerto.', 'Informe la nota y la semana del acerto.'],
  ['Informe o número do recibo.', 'Informe el número del recibo.'],
  ['Confira as peças devolvidas.', 'Revise las piezas devueltas.'],
  ['Informe os dados da nota.', 'Informe los datos de la nota.'],
  [
    'Informe a semana, o número, o cliente e a data de cobrança.',
    'Informe la semana, el número, el cliente y la fecha de cobro.',
  ],
  ['A nota de origem é de outro cliente.', 'La nota de origen es de otro cliente.'],
  ['Informe a nota.', 'Informe la nota.'],
  [
    'Informe a nota, a peça que volta e a peça que entra.',
    'Informe la nota, la pieza que vuelve y la pieza que entra.',
  ],
  ['Informe as duas peças da troca.', 'Informe las dos piezas del cambio.'],
  ['Informe a nova data de cobrança.', 'Informe la nueva fecha de cobro.'],
  ['Confira as peças do pedido.', 'Revise las piezas del pedido.'],
  ['Confira o preço das peças.', 'Revise el precio de las piezas.'],
  [
    'Informe o cliente, a semana e o número do recibo.',
    'Informe el cliente, la semana y el número del recibo.',
  ],
  ['Informe o recibo.', 'Informe el recibo.'],
  ['Informe o número da semana.', 'Informe el número de la semana.'],
  ['Informe as peças contadas.', 'Informe las piezas contadas.'],
  ['Escolha agrupar por cliente, peça ou dia.', 'Elija agrupar por cliente, pieza o día.'],
  [
    'Confira no máximo {} peças diferentes por vez.',
    'Revise como máximo {} piezas distintas por vez.',
  ],
  ['Escolha a peça conferida.', 'Elija la pieza revisada.'],
  // Acerto
  [
    'Use uma meta entre 1 e 1.000.000.000 de Guaranis.',
    'Use una meta entre 1 y 1.000.000.000 de Guaraníes.',
  ],
  ['Use uma porcentagem entre 0 e 100.', 'Use un porcentaje entre 0 y 100.'],
  ['Use uma porcentagem entre 0 e 40.', 'Use un porcentaje entre 0 y 40.'],
  ['Use uma porcentagem entre 1 e 100.', 'Use un porcentaje entre 1 y 100.'],
  [
    'A porcentagem abaixo da meta não pode ser maior que a porcentagem na meta.',
    'El porcentaje por debajo de la meta no puede ser mayor que el porcentaje en la meta.',
  ],
  ['Informe o acerto.', 'Informe el acerto.'],
  ['Escolha o representante do acerto.', 'Elija el representante del acerto.'],
  ['Diga o motivo de desistir do acerto.', 'Diga el motivo para desistir del acerto.'],
  ['Informe a leitura.', 'Informe la lectura.'],
  ['Escolha a peça lida.', 'Elija la pieza leída.'],
  ['Diga se a peça está boa ou com defeito.', 'Diga si la pieza está buena o con defecto.'],
  ['Informe o fechamento.', 'Informe el cierre.'],
  ['Confira o acerto antes de fechar.', 'Revise el acerto antes de cerrar.'],
  ['Escolha o que fazer com cada peça que faltou.', 'Elija qué hacer con cada pieza que faltó.'],
  ['Diga quantas peças com defeito você aprova.', 'Diga cuántas piezas con defecto usted aprueba.'],
  [
    'Você aprovou mais peças com defeito do que foram contadas.',
    'Usted aprobó más piezas con defecto de las que se contaron.',
  ],
  [
    'Escolha o que fazer com cada devolução que você não aceitou.',
    'Elija qué hacer con cada devolución que usted no aceptó.',
  ],
  [
    'Escolha cobrar agora ou manter cada pendência antiga.',
    'Elija cobrar ahora o mantener cada pendiente anterior.',
  ],
  ['Diga o motivo de a loja assumir.', 'Diga el motivo para que la tienda lo asuma.'],
  [
    'Informe cada recebimento com o valor e a forma.',
    'Informe cada cobro con el valor y la forma.',
  ],
  ['O mesmo recebimento foi informado duas vezes.', 'El mismo cobro se informó dos veces.'],
  ['Informe o vencimento do boleto.', 'Informe el vencimiento del boleto.'],
  [
    'Escolha a conta que o representante está pagando.',
    'Elija la cuenta que el representante está pagando.',
  ],
  [
    'Escolha deixar de crédito para o próximo acerto ou pagar na hora.',
    'Elija dejarlo como crédito para el próximo acerto o pagar en el momento.',
  ],
  [
    'Escolha se o pagamento ao representante é em dinheiro ou Transferência (PIX).',
    'Elija si el pago al representante es en efectivo o Transferencia (PIX).',
  ],
  ['Não há valor para parcelar.', 'No hay valor para dividir en cuotas.'],
  [
    'O valor que ficou devendo é pequeno demais para tantas parcelas. Use menos parcelas.',
    'El valor que quedó debiendo es muy pequeño para tantas cuotas. Use menos cuotas.',
  ],
  ['Informe o que fazer com a pendência.', 'Informe qué hacer con el pendiente.'],
  [
    'Escolha se a loja assume ou se a peça foi encontrada.',
    'Elija si la tienda lo asume o si la pieza apareció.',
  ],
  ['Diga o motivo.', 'Diga el motivo.'],
  ['Escreva o motivo com até 500 letras.', 'Escriba el motivo con hasta 500 letras.'],
  // Caixa
  ['Informe o nome da categoria.', 'Informe el nombre de la categoría.'],
  [
    'Escolha se a categoria é de entrada ou de saída de dinheiro.',
    'Elija si la categoría es de entrada o de salida de dinero.',
  ],
  ['Informe o lançamento.', 'Informe el movimiento.'],
  ['Escolha se o dinheiro entrou ou saiu.', 'Elija si el dinero entró o salió.'],
  [
    'Escolha como o dinheiro entrou ou saiu: dinheiro, Transferência (PIX) ou boleto.',
    'Elija cómo entró o salió el dinero: efectivo, Transferencia (PIX) o boleto.',
  ],
  ['Escolha a categoria do lançamento.', 'Elija la categoría del movimiento.'],
  ['Informe a data do lançamento.', 'Informe la fecha del movimiento.'],
  [
    'A data do lançamento não pode ser no futuro.',
    'La fecha del movimiento no puede ser en el futuro.',
  ],
  ['Descreva o lançamento.', 'Describa el movimiento.'],
  ['Diga o motivo de estornar o lançamento.', 'Diga el motivo para anular el movimiento.'],
  [
    'Esta categoria é do sistema. Escolha uma das suas categorias.',
    'Esta categoría es del sistema. Elija una de sus categorías.',
  ],
  [
    'Esta categoria está inativa. Reative a categoria ou escolha outra.',
    'Esta categoría está inactiva. Reactive la categoría o elija otra.',
  ],
  [
    'Esta categoria é de entrada de dinheiro. Escolha uma categoria do mesmo tipo.',
    'Esta categoría es de entrada de dinero. Elija una categoría del mismo tipo.',
  ],
  [
    'Esta categoria é de saída de dinheiro. Escolha uma categoria do mesmo tipo.',
    'Esta categoría es de salida de dinero. Elija una categoría del mismo tipo.',
  ],
  ['Informe o valor, maior que zero.', 'Informe el valor, mayor que cero.'],
  // Contas a pagar e a receber
  [
    'Informe em quantas parcelas a compra será paga.',
    'Informe en cuántas cuotas se pagará la compra.',
  ],
  ['Escolha de 1 a {} parcelas.', 'Elija de 1 a {} cuotas.'],
  ['Informe o vencimento da primeira parcela.', 'Informe el vencimiento de la primera cuota.'],
  [
    'O valor da compra é pequeno demais para tantas parcelas. Escolha menos parcelas.',
    'El valor de la compra es muy pequeño para tantas cuotas. Elija menos cuotas.',
  ],
  ['Informe o pagamento.', 'Informe el pago.'],
  ['A data do pagamento não pode ser no futuro.', 'La fecha del pago no puede ser en el futuro.'],
  ['Diga o motivo de estornar o pagamento.', 'Diga el motivo para anular el pago.'],
  [
    'Escolha como você pagou: dinheiro, Transferência (PIX) ou boleto.',
    'Elija cómo pagó usted: efectivo, Transferencia (PIX) o boleto.',
  ],
  ['Informe o valor pago, maior que zero.', 'Informe el valor pagado, mayor que cero.'],
  [
    'Escolha o nível: o que os clientes devem ou o que o representante deve à loja.',
    'Elija el nivel: lo que deben los clientes o lo que el representante debe a la tienda.',
  ],
  [
    'Escolha a situação: em aberto, vencida, paga ou cancelada.',
    'Elija el estado: abierta, vencida, pagada o cancelada.',
  ],
  ['Diga o motivo de estornar o recebimento.', 'Diga el motivo para anular el cobro.'],
  ['Informe o recebimento.', 'Informe el cobro.'],
  ['Esta venda já está paga. Não há parcelas.', 'Esta venta ya está pagada. No hay cuotas.'],
  ['O número de parcelas vai de 1 a {}.', 'El número de cuotas va de 1 a {}.'],
  [
    'O primeiro vencimento não pode ser antes do dia da venda.',
    'El primer vencimiento no puede ser antes del día de la venta.',
  ],
  [
    'O primeiro vencimento está longe demais. Escolha uma data até um ano depois da venda.',
    'El primer vencimiento está demasiado lejos. Elija una fecha hasta un año después de la venta.',
  ],
  [
    'O valor a prazo (R$ {}) é pequeno demais para {} parcelas. Use menos parcelas.',
    'El valor a plazo (R$ {}) es muy pequeño para {} cuotas. Use menos cuotas.',
  ],
  [
    'O valor que ficou devendo (R$ {}) é pequeno demais para {} parcelas. Use menos parcelas.',
    'El valor que quedó debiendo (R$ {}) es muy pequeño para {} cuotas. Use menos cuotas.',
  ],
  ['Informe o valor recebido, maior que zero.', 'Informe el valor cobrado, mayor que cero.'],
  [
    'O recebimento é só em dinheiro ou transferência.',
    'El cobro es solo en efectivo o transferencia.',
  ],
  ['O valor do boleto não pode ser negativo.', 'El valor del boleto no puede ser negativo.'],
  [
    'A data de pagamento não pode ser antes de hoje.',
    'La fecha de pago no puede ser antes de hoy.',
  ],
  [
    'A data de pagamento está longe demais. Escolha uma data até um ano a partir de hoje.',
    'La fecha de pago está demasiado lejos. Elija una fecha hasta un año a partir de hoy.',
  ],
  [
    'Escolha como o vendedor pagou: dinheiro, Transferência (PIX) ou boleto.',
    'Elija cómo pagó el representante: efectivo, Transferencia (PIX) o boleto.',
  ],
  [
    'O pagamento no acerto é em dinheiro ou Transferência (PIX). O boleto vira uma conta a receber.',
    'El pago en el acerto es en efectivo o Transferencia (PIX). El boleto se vuelve una cuenta por cobrar.',
  ],
  [
    'Escolha a moeda do recebimento: Real, Dólar ou Guarani.',
    'Elija la moneda del cobro: Real, Dólar o Guaraní.',
  ],
  ['Em reais, informe só o valor.', 'En reales, informe solo el valor.'],
  [
    'Em Dólar ou Guarani, informe só o valor na moeda: o sistema converte para reais.',
    'En Dólar o Guaraní, informe solo el valor en la moneda: el sistema convierte a reales.',
  ],
  [
    'O Guarani não tem centavos: informe o valor sem vírgula.',
    'El Guaraní no tiene centavos: informe el valor sin coma.',
  ],
  [
    'Use um valor em Dólar com no máximo duas casas depois da vírgula.',
    'Use un valor en Dólar con como máximo dos decimales después de la coma.',
  ],
  [
    'O valor é pequeno demais para virar reais. Confira o valor.',
    'El valor es muy pequeño para convertirlo a reales. Revise el valor.',
  ],
  [
    'O valor passa do máximo que o sistema aceita. Confira o valor.',
    'El valor pasa del máximo que acepta el sistema. Revise el valor.',
  ],
  // Cotação
  [
    'Mude o valor do dólar, do guarani ou dos dois.',
    'Cambie el valor del dólar, del guaraní o de los dos.',
  ],
  ['Informe quantos reais vale 1 dólar.', 'Informe cuántos reales vale 1 dólar.'],
  ['Informe quantos guaranis vale 1 real.', 'Informe cuántos guaraníes vale 1 real.'],
  [
    'Use no máximo 4 casas depois da vírgula no valor do dólar.',
    'Use como máximo 4 decimales después de la coma en el valor del dólar.',
  ],
  [
    'O valor do dólar precisa estar entre R$ 0,01 e R$ 999,99.',
    'El valor del dólar tiene que estar entre R$ 0,01 y R$ 999,99.',
  ],
  [
    'Use no máximo 2 casas depois da vírgula no valor do guarani.',
    'Use como máximo 2 decimales después de la coma en el valor del guaraní.',
  ],
  [
    'O valor do guarani precisa estar entre Gs. 1 e Gs. 99.999 por real.',
    'El valor del guaraní tiene que estar entre Gs. 1 y Gs. 99.999 por real.',
  ],
  // Créditos, devoluções e trocas
  [
    'Escolha a situação: em aberto, usado ou cancelado.',
    'Elija el estado: abierto, usado o cancelado.',
  ],
  [
    'Escolha o representante que vai receber o crédito.',
    'Elija el representante que va a recibir el crédito.',
  ],
  [
    'Escolha a situação: para revisar, mantida ou não aceita.',
    'Elija el estado: por revisar, mantenida o no aceptada.',
  ],
  [
    'Diga por que a venda com crédito não foi aceita.',
    'Diga por qué no se aceptó la venta con crédito.',
  ],
  [
    'O crédito já é deste representante. Escolha outro representante.',
    'El crédito ya es de este representante. Elija otro representante.',
  ],
  ['Informe o pedido de autorização.', 'Informe el pedido de autorización.'],
  [
    'Escolha a situação: esperando a dona, aprovado, negado, usado ou vencido.',
    'Elija el estado: esperando a la dueña, aprobado, negado, usado o vencido.',
  ],
  [
    'Escolha a situação: aceita, para revisão, mantida, não aceita ou cancelada.',
    'Elija el estado: aceptada, para revisión, mantenida, no aceptada o cancelada.',
  ],
  ['Informe a devolução.', 'Informe la devolución.'],
  ['Leia o código da peça ou escolha a peça.', 'Lea el código de la pieza o elija la pieza.'],
  ['Diga o motivo de cancelar a devolução.', 'Diga el motivo para cancelar la devolución.'],
  [
    'Escolha o motivo da devolução: desistência, defeito, não serviu ou outro.',
    'Elija el motivo de la devolución: arrepentimiento, defecto, no sirvió u otro.',
  ],
  [
    'Conte o motivo da devolução no campo de observação.',
    'Cuente el motivo de la devolución en el campo de observación.',
  ],
  ['Informe pelo menos uma peça devolvida.', 'Informe por lo menos una pieza devuelta.'],
  [
    'Devolva no máximo {} peças diferentes por vez.',
    'Devuelva como máximo {} piezas distintas por vez.',
  ],
  ['Escolha a peça devolvida.', 'Elija la pieza devuelta.'],
  ['Diga se a peça voltou boa ou com defeito.', 'Diga si la pieza volvió buena o con defecto.'],
  [
    'Com o motivo defeito, marque as peças como com defeito.',
    'Con el motivo defecto, marque las piezas como con defecto.',
  ],
  [
    'A mesma peça aparece mais de uma vez com o mesmo estado. Junte as quantidades numa linha só.',
    'La misma pieza aparece más de una vez con el mismo estado. Junte las cantidades en una sola línea.',
  ],
  ['Esta peça não consta nesta venda.', 'Esta pieza no figura en esta venta.'],
  ['Escolha a venda da devolução.', 'Elija la venta de la devolución.'],
  ['Diga o motivo de negar o pedido.', 'Diga el motivo para negar el pedido.'],
  [
    'Escolha como o dinheiro foi devolvido: dinheiro, Pix, cartão ou cheque.',
    'Elija cómo se devolvió el dinero: efectivo, Pix, tarjeta o cheque.',
  ],
  ['O valor conferido não pode ser negativo.', 'El valor revisado no puede ser negativo.'],
  ['Diga por que a devolução não foi aceita.', 'Diga por qué no se aceptó la devolución.'],
  ['Escolha a situação: feita ou cancelada.', 'Elija el estado: hecha o cancelada.'],
  ['Informe a troca.', 'Informe el cambio.'],
  ['Informe as peças que o cliente devolveu.', 'Informe las piezas que devolvió el cliente.'],
  ['Informe as peças que o cliente levou.', 'Informe las piezas que llevó el cliente.'],
  ['Escolha a maleta da venda.', 'Elija la maleta de la venta.'],
  ['Diga o motivo de cancelar a troca.', 'Diga el motivo para cancelar el cambio.'],
  // Vendas
  ['Informe a venda.', 'Informe la venta.'],
  ['Escolha o cliente da venda.', 'Elija el cliente de la venta.'],
  [
    'O crédito da troca não é escolhido na venda: ele entra sozinho.',
    'El crédito del cambio no se elige en la venta: entra solo.',
  ],
  ['O total conferido não pode ser negativo.', 'El total revisado no puede ser negativo.'],
  ['Esta peça não consta na sua maleta.', 'Esta pieza no figura en su maleta.'],
  [
    'O desconto de "{}" é maior que o valor da peça.',
    'El descuento de "{}" es mayor que el valor de la pieza.',
  ],
  [
    'A peça nova vale menos que a devolvida: não há diferença a pagar. A sobra fica de crédito.',
    'La pieza nueva vale menos que la devuelta: no hay diferencia a pagar. El sobrante queda como crédito.',
  ],
  [
    'O valor pago passa do total da venda (R$ {}). Confira os pagamentos.',
    'El valor pagado pasa del total de la venta (R$ {}). Revise los pagos.',
  ],
  ['Diga o motivo de estornar a venda.', 'Diga el motivo para anular la venta.'],
  ['Informe pelo menos uma peça na venda.', 'Informe por lo menos una pieza en la venta.'],
  [
    'Venda no máximo {} peças diferentes por vez.',
    'Venda como máximo {} piezas distintas por vez.',
  ],
  ['Escolha a peça vendida.', 'Elija la pieza vendida.'],
  ['O desconto não pode ser negativo.', 'El descuento no puede ser negativo.'],
  ['Informe no máximo {} pagamentos.', 'Informe como máximo {} pagos.'],
  [
    'Escolha como o cliente pagou: dinheiro, Pix, cartão, cheque ou crédito do cliente.',
    'Elija cómo pagó el cliente: efectivo, Pix, tarjeta, cheque o crédito del cliente.',
  ],
  [
    'Escolha o crédito do cliente usado no pagamento.',
    'Elija el crédito del cliente usado en el pago.',
  ],
  [
    'O crédito só vale com a forma de pagamento crédito do cliente.',
    'El crédito solo vale con la forma de pago crédito del cliente.',
  ],
  [
    'O mesmo crédito aparece mais de uma vez. Use o crédito uma vez só.',
    'El mismo crédito aparece más de una vez. Use el crédito una sola vez.',
  ],
  ['O mesmo pagamento aparece mais de uma vez.', 'El mismo pago aparece más de una vez.'],
  // Computadores e envios
  [
    'Atualize o aplicativo e tente de novo: faltou o número do pedido de conferência.',
    'Actualice la aplicación e intente de nuevo: faltó el número del pedido de control.',
  ],
  ['Diga o motivo de descartar este envio.', 'Diga el motivo para descartar este envío.'],
];

const exatos = new Map<string, string>();
const desenhos: (readonly [RegExp, string])[] = [];
for (const [pt, es] of FRASES) {
  if (!pt.includes('{}')) {
    exatos.set(pt, es);
    continue;
  }
  const desenho = pt
    .split('{}')
    .map((p) => p.replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
    .join('(.+?)');
  desenhos.push([new RegExp(`^${desenho}$`), es]);
}

export function campoEmEspanhol(mensagem: string): string {
  const exato = exatos.get(mensagem);
  if (exato) return exato;
  for (const [desenho, frase] of desenhos) {
    const pedacos = desenho.exec(mensagem)?.slice(1);
    if (pedacos) return pedacos.reduce((texto, pedaco) => texto.replace('{}', () => pedaco), frase);
  }
  return mensagem;
}
