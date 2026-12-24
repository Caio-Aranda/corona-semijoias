import { ESTADOS_DO_BRASIL } from '@corona/ui';
/** Formatos que a API de vendedores devolve, lidos com cuidado, e as conversões entre tela e API. */
import type { LarguraDoCampo } from '@corona/ui';
import { paraTela, type TipoDeMascara } from '@corona/shared/mascaras';
import type { CampoDaApi } from '../../../shared/cadastros';
import { centavosDeTexto, formatarReais, lerReaisDigitados } from '../../nucleo/moedas';
import { TEXTOS } from '../../textos';
import { dataDeBrasilia } from '../usuarios/dados';

const T = TEXTOS.vendedores;

export interface Registro {
  id?: string;
  version: number;
  [campo: string]: unknown;
}

export interface Vendedor extends Registro {
  id: string;
  codigo: number;
  nome: string;
  ativo: boolean;
}

export interface PaginaDeVendedores {
  itens: Vendedor[];
  pagina: number;
  tamanho: number;
  total: number;
}

const objeto = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function lerRegistro(bruto: unknown): Registro {
  const o = objeto(bruto);
  return { ...o, version: typeof o.version === 'number' ? o.version : 0 };
}

export function lerVendedor(bruto: unknown): Vendedor | null {
  // A resposta de salvar traz o `acesso` com a senha temporária: ele não fica no cadastro guardado na tela.
  const o = { ...objeto(bruto) };
  delete o.acesso;
  if (typeof o.id !== 'string' || typeof o.nome !== 'string') return null;
  return {
    ...o,
    id: o.id,
    nome: o.nome,
    codigo: typeof o.codigo === 'number' ? o.codigo : 0,
    ativo: o.ativo !== false,
    version: typeof o.version === 'number' ? o.version : 0,
  };
}

export function lerPaginaDeVendedores(bruto: unknown): PaginaDeVendedores {
  const p = objeto(bruto);
  const itens = (Array.isArray(p.itens) ? p.itens : [])
    .map(lerVendedor)
    .filter((v): v is Vendedor => v !== null);
  return {
    itens,
    pagina: typeof p.pagina === 'number' ? p.pagina : 0,
    tamanho: typeof p.tamanho === 'number' && p.tamanho > 0 ? p.tamanho : 20,
    total: typeof p.total === 'number' ? p.total : itens.length,
  };
}

export function lerLista(bruto: unknown): Registro[] {
  return Array.isArray(bruto) ? bruto.map(lerRegistro) : [];
}

export function texto(r: Registro, campo: string): string {
  const v = r[campo];
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
}

/** Um campo de tela da ficha. */
export interface CampoDaFicha {
  nome: string;
  /** Rótulo próprio da aba (quando o nome do campo da API se repete em outra aba). */
  rotulo?: string;
  tipo: 'texto' | 'data' | 'area' | 'selecao' | 'sim-nao' | 'dinheiro';
  obrigatorio?: boolean;
  max?: number;
  ajuda?: string;
  /** Nome da lista de opções (vem de fora, por exemplo as praças). */
  lista?: string;
  opcoes?: readonly { valor: string; rotulo: string }[];
  /** Texto da primeira opção, a que significa "nenhuma". */
  semOpcao?: string;
  /** Campo "sim ou não" que, marcado, dispensa este campo obrigatório (ex.: "Sem limite"). */
  obrigatorioExcetoSe?: string;
  /** Texto próprio de campo obrigatório vazio. */
  mensagemObrigatorio?: string;
  /** Campo "sim ou não" que, marcado, desabilita e esvazia este campo. */
  desabilitaSe?: string;
  /** Largura na grade de 12 colunas (pelo que se digita); sem ela, linha inteira. */
  largura?: LarguraDoCampo;
  /** Bloco da ficha (título pequeno) onde o campo fica; os campos seguidos do mesmo bloco andam juntos. */
  bloco?: 'dadosPessoais' | 'contato' | 'consignado';
  /**
   * Lista fixa da própria tela (estados do RG, escolaridade), lida no idioma de agora a cada desenho. O valor
   * gravado que não está nela (texto antigo) aparece como está, até a dona escolher outro.
   */
  listaFixa?: 'estadosDoRg' | 'escolaridade';
  /** Campo de texto livre com sugestões ao digitar. */
  sugestoes?: readonly string[];
  /** Máscara de celular, documento, CNPJ ou CEP (só de tela). */
  mascara?: TipoDeMascara;
}

/** As escolhas de uma lista fixa, no idioma de agora (lido a cada desenho, não ao carregar o programa). */
export function opcoesDaListaFixa(qual: NonNullable<CampoDaFicha['listaFixa']>): {
  opcoes: readonly { valor: string; rotulo: string }[];
  semOpcao: string;
} {
  return qual === 'estadosDoRg'
    ? {
        opcoes: ESTADOS_DO_BRASIL.map((sigla) => ({ valor: sigla, rotulo: sigla })),
        semOpcao: T.semEstadoDoRg,
      }
    : { opcoes: T.escolaridade, semOpcao: T.semEscolaridade };
}

/** O mesmo campo pelo que a API conhece, para o tipo e o tamanho. */
export function daApi(campos: readonly CampoDaApi[]): CampoDaFicha[] {
  return campos.map((c): CampoDaFicha => {
    const base = { nome: c.nome, ...(c.max ? { max: c.max } : {}) };
    switch (c.tipo) {
      case 'data':
        return { ...base, tipo: 'data' };
      case 'dinheiro':
        return { ...base, tipo: 'dinheiro' };
      case 'booleano':
        return { ...base, tipo: 'sim-nao' };
      case 'sexo':
        return { ...base, tipo: 'selecao' };
      case 'uuid':
        return { ...base, tipo: 'selecao' };
      default:
        return { ...base, tipo: 'texto' };
    }
  });
}

/** "1500.00" → "1500,00" (o que a pessoa vê e edita). */
export function reaisParaTela(v: unknown): string {
  return typeof v === 'string' || typeof v === 'number' ? String(v).replace('.', ',') : '';
}

export function valoresIniciais(
  campos: readonly CampoDaFicha[],
  registro: Registro,
): Record<string, string> {
  const saida: Record<string, string> = {};
  for (const c of campos) {
    const v = registro[c.nome];
    switch (c.tipo) {
      case 'sim-nao':
        saida[c.nome] = v === true ? 'sim' : 'nao';
        break;
      case 'dinheiro':
        saida[c.nome] = reaisParaTela(v);
        break;
      default:
        saida[c.nome] = typeof v === 'string' ? v : '';
    }
  }
  return saida;
}

/**
 * Converte o que está na tela no corpo da API. Campo vazio não vai (a API entende como "limpar").
 * Devolve também as mensagens dos campos que a pessoa digitou errado, antes de falar com o servidor.
 */
export function montarCorpo(
  campos: readonly CampoDaFicha[],
  valores: Record<string, string>,
): { corpo: Record<string, unknown>; erros: Record<string, string> } {
  const corpo: Record<string, unknown> = {};
  const erros: Record<string, string> = {};
  for (const c of campos) {
    const bruto = valores[c.nome] ?? '';
    const v = bruto.trim();
    if (c.tipo === 'sim-nao') {
      corpo[c.nome] = v === 'sim';
      continue;
    }
    if (c.desabilitaSe && valores[c.desabilitaSe] === 'sim') continue;
    if (v === '') {
      const dispensado = c.obrigatorioExcetoSe && valores[c.obrigatorioExcetoSe] === 'sim';
      if (c.obrigatorio && !dispensado) {
        erros[c.nome] = c.mensagemObrigatorio ?? TEXTOS.formulario.obrigatorio;
      }
      continue;
    }
    if (c.tipo === 'dinheiro') {
      const reais = lerReaisDigitados(v);
      if (reais === null) erros[c.nome] = TEXTOS.dinheiro.invalido;
      else corpo[c.nome] = reais;
    } else {
      corpo[c.nome] = v;
    }
  }
  return { corpo, erros };
}

/** Telefone para a lista: o primeiro que houver. */
/**
 * O limite de consignação na lista: o valor em reais, "Sem limite" (escolha da dona) ou "Limite não
 * definido" (cadastro antigo: não recebe maleta até a dona escolher). Zero vale zero, nunca "Sem limite".
 */
export function limiteDaLista(v: Vendedor): string {
  if (v.semLimite === true) return T.limiteDaLista.semLimite;
  const centavos =
    typeof v.limiteConsignacao === 'string' ? centavosDeTexto(v.limiteConsignacao) : null;
  return centavos === null ? T.limiteDaLista.naoDefinido : formatarReais(centavos);
}

export function telefoneDaLista(v: Vendedor): string {
  return paraTela(
    'telefone',
    texto(v, 'telefone1') || texto(v, 'whatsapp') || texto(v, 'telefone2'),
  );
}

/** O acesso que acabou de nascer (ou a senha nova): a senha só existe nesta resposta. */
export interface AcessoNovo {
  login: string;
  senha: string;
  /** dd/mm/aaaa */
  validaAte: string | null;
}

/** O `acesso` da resposta de salvar o representante; vem só quando o acesso acabou de nascer. */
export function lerAcessoNovo(bruto: unknown): AcessoNovo | null {
  const a = objeto(objeto(bruto).acesso);
  if (typeof a.login !== 'string' || typeof a.senhaTemporaria !== 'string' || !a.senhaTemporaria) {
    return null;
  }
  return {
    login: a.login,
    senha: a.senhaTemporaria,
    validaAte: typeof a.venceEm === 'string' ? dataDeBrasilia(a.venceEm) : null,
  };
}

/** O acesso do representante como a ficha mostra (nunca tem a senha). */
export interface AcessoDaFicha {
  existe: boolean;
  usuarioId: string | null;
  login: string;
  ativo: boolean;
  senhaTemporaria: boolean;
  /** dd/mm/aaaa */
  validaAte: string | null;
}

export function lerAcessoDaFicha(bruto: unknown): AcessoDaFicha {
  const a = objeto(bruto);
  return {
    existe: a.existe === true,
    usuarioId: typeof a.usuarioId === 'string' ? a.usuarioId : null,
    login: typeof a.login === 'string' ? a.login : '',
    ativo: a.ativo !== false,
    senhaTemporaria: a.trocaDeSenhaObrigatoria === true,
    validaAte:
      typeof a.senhaTemporariaVenceEm === 'string'
        ? dataDeBrasilia(a.senhaTemporariaVenceEm)
        : null,
  };
}

const preenchido = (v: unknown): boolean => typeof v === 'string' && v.trim() !== '';

/** O que falta para o acesso nascer: telefone (telefone1 ou WhatsApp) e documento (CPF/CNPJ ou RG/cédula). */
export function oQueFalta(v: Record<string, unknown>): { telefone: boolean; documento: boolean } {
  return {
    telefone: !(preenchido(v.telefone1) || preenchido(v.whatsapp)),
    documento: !(preenchido(v.cpfCnpj) || preenchido(v.rgIe)),
  };
}
