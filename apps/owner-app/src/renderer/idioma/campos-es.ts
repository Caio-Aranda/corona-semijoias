/**
 * Os avisos de campo que o servidor manda em português nos formulários de cadastro, em espanhol (pelo texto exato; os que
 * levam um número ou um código, pelo desenho da frase). `campos-em-espanhol.test.ts` acusa o aviso novo sem tradução.
 */
const EXATOS: Readonly<Record<string, string>> = {
  'Preencha este campo.': 'Complete este campo.',
  'O valor não pode ser menor que zero.': 'El valor no puede ser menor que cero.',
  'Este valor é grande demais.': 'Este valor es demasiado grande.',
  'Use no máximo duas casas depois da vírgula.':
    'Use como máximo dos decimales después de la coma.',
  'Esta opção não existe mais. Atualize a tela e escolha de novo.':
    'Esta opción ya no existe. Actualice la pantalla y elija de nuevo.',
  'Este identificador não é válido. Atualize o aplicativo e tente de novo.':
    'Este identificador no es válido. Actualice la aplicación e intente de nuevo.',
  'Atualize a tela e tente de novo.': 'Actualice la pantalla e intente de nuevo.',
  'A página não pode ser negativa.': 'La página no puede ser negativa.',
  'Escolha ATIVOS, INATIVOS ou TODOS.': 'Elija activos, inactivos o todos.',
  'Este arquivo está vazio. Escolha outro.': 'Este archivo está vacío. Elija otro.',
  // Cliente e representante
  'Confira o CPF ou o CNPJ: o número não parece estar certo.':
    'Revise el CPF o el CNPJ: el número no parece estar correcto.',
  'Confira o CPF: ele não parece estar certo.': 'Revise el CPF: no parece estar correcto.',
  'Confira o CNPJ: ele não parece estar certo.': 'Revise el CNPJ: no parece estar correcto.',
  'Escolha o tipo do documento: CPF, RG, CI ou outro.':
    'Elija el tipo de documento: CPF, RG, CI u otro.',
  'Escreva o número do documento ou deixe o tipo em branco.':
    'Escriba el número del documento o deje el tipo en blanco.',
  'A data de nascimento não pode ser no futuro.':
    'La fecha de nacimiento no puede ser en el futuro.',
  'Confira a data de nascimento: ela parece muito antiga.':
    'Revise la fecha de nacimiento: parece muy antigua.',
  'O representante deste cliente não muda depois de escolhido. Deixe o mesmo representante.':
    'El representante de este cliente no cambia después de elegido. Deje el mismo representante.',
  'Escolha uma das opções da lista.': 'Elija una de las opciones de la lista.',
  'Escolha um valor para o limite ou marque "Sem limite", não os dois.':
    'Escriba un valor para el límite o marque "Sin límite", no las dos cosas.',
  'Informe o limite de consignação em reais ou marque "Sem limite".':
    'Informe el límite en reales o marque "Sin límite".',
  'O limite não pode ser menor que zero.': 'El límite no puede ser menor que cero.',
  'Use no máximo 2 casas depois da vírgula.': 'Use como máximo 2 decimales después de la coma.',
  'A comissão deve ficar entre 0 e 100.': 'La comisión debe estar entre 0 y 100.',
  // Semana
  'O último dia não pode ser antes do primeiro dia.':
    'El último día no puede ser antes del primer día.',
  'Para fechar a semana, use Fechar semana.': 'Para cerrar la semana, use Cerrar semana.',
  'Use um número a partir de 1.': 'Use un número a partir de 1.',
  'Use um número até 100000.': 'Use un número hasta 100000.',
  // Peça
  'Informe pelo menos um código para a peça.': 'Informe por lo menos un código para la pieza.',
  'Preencha o código da peça.': 'Complete el código de la pieza.',
  'Escolha de onde vem o código: da loja, do fornecedor ou de barras.':
    'Elija de dónde viene el código: de la tienda, del proveedor o de barras.',
  'O fornecedor deste código não existe mais. Atualize a tela e escolha de novo.':
    'El proveedor de este código ya no existe. Actualice la pantalla y elija de nuevo.',
  'O código principal não pode estar inativo.': 'El código principal no puede estar inactivo.',
  'Escolha apenas um código principal.': 'Elija solo un código principal.',
  'Deixe pelo menos um código ativo na peça.': 'Deje por lo menos un código activo en la pieza.',
  'O estoque mínimo não pode ser menor que zero.': 'El stock mínimo no puede ser menor que cero.',
  'Esta categoria não existe mais. Atualize a tela e escolha de novo.':
    'Esta categoría ya no existe. Actualice la pantalla y elija de nuevo.',
  'Este fornecedor não existe mais. Atualize a tela e escolha de novo.':
    'Este proveedor ya no existe. Actualice la pantalla y elija de nuevo.',
  'Use no máximo 30 letras em Tam./Ton.': 'Use como máximo 30 letras en Talle/Tono.',
};

/** Avisos com um pedaço que muda (número, código): o desenho em português e a frase em espanhol. */
const DESENHOS: readonly (readonly [RegExp, (pedaco: string) => string])[] = [
  [/^Use no máximo (\d+) caracteres\.$/, (n) => `Use como máximo ${n} caracteres.`],
  [
    /^Use no máximo (\d+) caracteres em cada código\.$/,
    (n) => `Use como máximo ${n} caracteres en cada código.`,
  ],
  [/^Escolha de 1 a (\d+) itens por página\.$/, (n) => `Elija de 1 a ${n} ítems por página.`],
  [
    /^O código de barras (.+) não confere\. Leia o código de novo ou confira os números\.$/,
    (c) => `El código de barras ${c} no coincide. Lea el código de nuevo o revise los números.`,
  ],
  [
    /^O código (.+) aparece mais de uma vez nesta peça\.$/,
    (c) => `El código ${c} aparece más de una vez en esta pieza.`,
  ],
];

export function campoEmEspanhol(mensagem: string): string {
  const exato = EXATOS[mensagem];
  if (exato) return exato;
  for (const [desenho, frase] of DESENHOS) {
    const pedaco = desenho.exec(mensagem)?.[1];
    if (pedaco !== undefined) return frase(pedaco);
  }
  return mensagem;
}
