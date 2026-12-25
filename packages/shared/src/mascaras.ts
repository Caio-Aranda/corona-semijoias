import { lerReaisDigitados, type MoedaDoRecebimento } from './moedas';
/**
 * Máscaras de celular, documento, CNPJ e CEP. São só de tela: o que se grava são os dígitos (e o "+", se digitado) quando o
 * valor é reconhecido; o que não é reconhecido (outro país, fixo paraguaio, documento com letra) fica exatamente como foi
 * digitado. A máscara nunca impede salvar.
 */

export type TipoDeMascara = 'telefone' | 'cedula' | 'cpf' | 'cnpj' | 'cpfCnpj' | 'cep';

/** Os separadores que a própria máscara põe (e que a pessoa pode digitar no lugar dela). */
const SEPARADORES: Record<TipoDeMascara, RegExp> = {
  telefone: /[ ()\-.]/g,
  cedula: /[. ]/g,
  cpf: /[.\- ]/g,
  cnpj: /[.\-/ ]/g,
  cpfCnpj: /[.\-/ ]/g,
  cep: /[.\- ]/g,
};

/** O que pode sobrar sem os separadores para o valor ainda poder ser reconhecido. */
const CARACTERES: Record<TipoDeMascara, RegExp> = {
  telefone: /^\+?\d*$/,
  cedula: /^\d*$/,
  cpf: /^\d*$/,
  cnpj: /^[0-9A-Z]*$/i,
  cpfCnpj: /^[0-9A-Z]*$/i,
  cep: /^\d*$/,
};

/** Divide em grupos, pondo o separador antes de cada grupo que já começou: "09811" em [4,3,3] → "0981 1". */
function agrupar(texto: string, tamanhos: readonly number[], separadores: readonly string[]) {
  let saida = '';
  let inicio = 0;
  for (let i = 0; i < tamanhos.length && inicio < texto.length; i++) {
    saida += (i > 0 ? (separadores[i - 1] ?? '') : '') + texto.slice(inicio, inicio + tamanhos[i]!);
    inicio += tamanhos[i]!;
  }
  return saida;
}

function brasileiro(d: string, completo: boolean): string | null {
  if (d.startsWith('0')) return null;
  if (d.length === 11 && d[2] === '9') return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  // Com 10 dígitos ainda pode vir o 11º: só se decide quando a pessoa termina.
  if (d.length === 10 && completo) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return null;
}

function telefone(nucleo: string, completo: boolean): string | null {
  const mais = nucleo.startsWith('+');
  const d = mais ? nucleo.slice(1) : nucleo;
  const paraguaio = (resto: string) => agrupar(`595${resto}`, [3, 3, 3, 3], [' ', ' ', ' ']);
  if (mais) {
    if (/^595(9\d{0,8})?$/.test(d) && (!completo || d.length === 12))
      return `+${paraguaio(d.slice(3))}`;
  } else {
    if (/^09\d{0,8}$/.test(d) && (!completo || d.length === 10))
      return agrupar(d, [4, 3, 3], [' ', ' ']);
    if (/^5959\d{8}$/.test(d)) return `+${paraguaio(d.slice(3))}`;
  }
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) {
    const nacional = brasileiro(d.slice(2), completo);
    if (nacional) return `+55 ${nacional}`;
  }
  return mais ? null : brasileiro(d, completo);
}

function cedula(d: string, completo: boolean): string | null {
  const reconhecida = completo ? /^[1-9]\d{4,7}$/ : /^[1-9]\d{0,7}$/;
  return reconhecida.test(d) ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : null;
}

function cpf(d: string, completo: boolean): string | null {
  const reconhecido = completo ? /^\d{11}$/ : /^\d{1,11}$/;
  return reconhecido.test(d) ? agrupar(d, [3, 3, 3, 2], ['.', '.', '-']) : null;
}

/** O CNPJ pode ter letras nas 12 primeiras posições; enquanto se digita, só se começar por número. */
function cnpj(c: string, completo: boolean): string | null {
  const reconhecido = completo ? /^[0-9A-Z]{12}\d{2}$/ : /^\d[0-9A-Z]{0,13}$/;
  return reconhecido.test(c) ? agrupar(c, [2, 3, 3, 4, 2], ['.', '.', '/', '-']) : null;
}

/** Só o CEP brasileiro, de 8 números; o código postal paraguaio fica como foi digitado. */
function cep(d: string): string | null {
  return /^\d{8}$/.test(d) ? `${d.slice(0, 5)}-${d.slice(5)}` : null;
}

const FORMATOS: Record<TipoDeMascara, (nucleo: string, completo: boolean) => string | null> = {
  telefone,
  cedula,
  cpf,
  cnpj,
  cpfCnpj: (c, completo) => (/^\d{1,11}$/.test(c) ? cpf(c, completo) : cnpj(c, completo)),
  cep,
};

export interface Mascarado {
  /** O que aparece no campo. */
  texto: string;
  /** O que se grava. */
  valor: string;
  /** Se o texto do campo foi montado pela máscara. */
  formatado: boolean;
}

/**
 * O campo depois de uma digitação. `eraMascara`: o texto anterior tinha sido montado pela máscara (então os separadores que
 * sobrarem são dela e saem). `completo`: a pessoa terminou (saiu do campo), e o que era ambíguo se decide.
 */
export function mascarar(
  tipo: TipoDeMascara,
  texto: string,
  eraMascara: boolean,
  completo = false,
): Mascarado {
  const semSeparadores = texto.replace(SEPARADORES[tipo], '');
  if (!CARACTERES[tipo].test(semSeparadores)) return { texto, valor: texto, formatado: false };
  const nucleo = semSeparadores.toUpperCase();
  const formatado = FORMATOS[tipo](nucleo, completo);
  if (formatado !== null) return { texto: formatado, valor: nucleo, formatado: true };
  const sobra = eraMascara ? nucleo : texto;
  return { texto: sobra, valor: sobra, formatado: false };
}

/** Um valor gravado como aparece na tela (lista, ficha, PDF). Sem máscara ou não reconhecido: como está. */
export function paraTela(tipo: TipoDeMascara | null, valor: string | null | undefined): string {
  const texto = valor ?? '';
  return tipo ? mascarar(tipo, texto, false, true).texto : texto;
}

/** A máscara do número pelo tipo do documento do cliente; RG muda de estado para estado e "Outro" é livre. */
export function mascaraDoDocumento(tipo: string | null | undefined): TipoDeMascara | null {
  return tipo === 'CPF' ? 'cpf' : tipo === 'CI' ? 'cedula' : null;
}

/**
 * Onde o cursor fica depois de a máscara reescrever o campo: depois do mesmo número (ou letra) de antes.
 * `paraFrente`: a pessoa apagou para a frente (tecla Delete), então o cursor passa dos separadores.
 */
export function posicaoDoCursor(
  digitado: string,
  cursor: number,
  formatado: string,
  paraFrente = false,
): number {
  // O "+" que a máscara acrescenta na tela não conta.
  const conta = digitado.includes('+') ? /[0-9A-Za-z+]/ : /[0-9A-Za-z]/;
  let faltam = [...digitado.slice(0, cursor)].filter((c) => conta.test(c)).length;
  let posicao = 0;
  while (faltam > 0 && posicao < formatado.length) {
    if (conta.test(formatado[posicao]!)) faltam--;
    posicao++;
  }
  if (paraFrente) while (posicao < formatado.length && !conta.test(formatado[posicao]!)) posicao++;
  return posicao;
}

/** "1.234.567" e "1234567" são o mesmo documento. Vazio: não há o que comparar. */
export function chaveDoDocumento(valor: unknown): string {
  return typeof valor === 'string' ? valor.toUpperCase().replace(/[^0-9A-Z]/g, '') : '';
}

/**
 * Os dígitos por que uma busca compara telefone e documento, ou "" quando o texto tem letra (ou não tem número) e a busca
 * segue só pelo texto. Quem usa nunca compara com o vazio (traria todo mundo).
 */
export function digitosDaBusca(busca: string): string {
  return /\p{L}/u.test(busca) ? '' : busca.replace(/\D/g, '');
}

/** "1500" → "1.500", sem número fracionário: só mexe no texto. */
const comPontosDeMilhar = (inteiro: string): string =>
  inteiro.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, '.');

/**
 * Como o dinheiro digitado aparece fora do campo em uso: "1.500,00" em Real e Dólar, "5.000.000" em Guarani (sem
 * centavos). Lê como a tela já lê hoje; o que não é um valor volta como está. É só de tela: o que se guarda não muda.
 */
export function formatarDinheiro(digitado: string, moeda: MoedaDoRecebimento): string {
  if (moeda === 'GUARANI') {
    const limpo = digitado.trim().replace(/^Gs\.?\s*/i, '');
    if (!/^(\d{1,3}(?:\.\d{3})+|\d+)$/.test(limpo)) return digitado;
    const inteiro = limpo.replace(/\./g, '').replace(/^0+(?=\d)/, '');
    return inteiro.length <= 12 ? comPontosDeMilhar(inteiro) : digitado;
  }
  const texto = moeda === 'DOLAR' ? digitado.trim().replace(/^US\$\s*/i, '') : digitado;
  const valor = lerReaisDigitados(texto);
  if (valor === null) return digitado;
  const [inteiro = '', centavos = ''] = valor.split('.');
  return `${comPontosDeMilhar(inteiro)},${centavos}`;
}
