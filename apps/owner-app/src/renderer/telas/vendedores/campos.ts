import {
  ABAS_DO_VENDEDOR,
  CAMPOS_DA_REFERENCIA,
  CAMPOS_DAS_ABAS,
  CAMPOS_DO_VENDEDOR,
  type AbaDoVendedor,
} from '../../../shared/vendedores';
import { DEPARTAMENTOS_E_ESTADOS, type LarguraDoCampo } from '@corona/ui';
import type { TipoDeMascara } from '@corona/shared/mascaras';
import { TEXTOS } from '../../textos';
import { daApi, type CampoDaFicha } from './dados';
import { TEXTOS_SOLTOS as SOLTOS } from '../../textos-soltos';

const T = TEXTOS.vendedores;

/** Ajustes da tela sobre os campos que a API conhece (obrigatório, listas, ajudas). */
const AJUSTES: Record<string, Partial<CampoDaFicha>> = {
  nome: { obrigatorio: true },
  sexo: { opcoes: T.sexo, semOpcao: T.semSexo },
  rgUf: { tipo: 'selecao', listaFixa: 'estadosDoRg' },
  uf: { sugestoes: DEPARTAMENTOS_E_ESTADOS },
  escolaridade: { tipo: 'selecao', listaFixa: 'escolaridade' },
  pracaId: { lista: 'pracas', semOpcao: T.semPraca },
  restricaoId: { lista: 'restricoes', semOpcao: T.semRestricao },
  limiteConsignacao: {
    ajuda: T.limiteAjuda,
    obrigatorio: true,
    obrigatorioExcetoSe: 'semLimite',
    mensagemObrigatorio: T.limiteObrigatorio,
    desabilitaSe: 'semLimite',
  },
};

/** Os campos com máscara, pelo nome que têm na API (o mesmo nome em abas diferentes é o mesmo tipo de dado). */
const MASCARAS: Partial<Record<string, TipoDeMascara>> = {
  telefone: 'telefone',
  telefone1: 'telefone',
  telefone2: 'telefone',
  whatsapp: 'telefone',
  contatoTelefone: 'telefone',
  cpfCnpj: 'cpfCnpj',
  cpf: 'cpf',
  cnpj: 'cnpj',
  cep: 'cep',
  rgIe: 'cedula',
  rg: 'cedula',
};

type Largura = LarguraDoCampo;
type Bloco = NonNullable<CampoDaFicha['bloco']>;

/**
 * Arrumação de cada aba na grade de 12 colunas (revisão 3, seção 3.1): a ordem, a largura pelo que se
 * digita e, na aba Cadastro, o bloco. Só layout: os campos e as regras são os mesmos da API.
 */
const ARRUMACAO_DO_CADASTRO: ReadonlyArray<readonly [string, Largura, Bloco]> = [
  ['nome', 'inteira', 'dadosPessoais'],
  ['dataNascimento', 'data', 'dadosPessoais'],
  ['sexo', 'terco', 'dadosPessoais'],
  ['estrangeiro', 'terco', 'dadosPessoais'],
  ['cpfCnpj', 'terco', 'dadosPessoais'],
  ['rgIe', 'terco', 'dadosPessoais'],
  ['rgUf', 'data', 'dadosPessoais'],
  ['naturalidade', 'metade', 'dadosPessoais'],
  ['escolaridade', 'metade', 'dadosPessoais'],
  ['telefone1', 'terco', 'contato'],
  ['telefone2', 'terco', 'contato'],
  ['whatsapp', 'terco', 'contato'],
  ['email', 'terco', 'contato'],
  ['facebook', 'terco', 'contato'],
  ['outrasMidias', 'terco', 'contato'],
  ['pracaId', 'metade', 'consignado'],
  ['restricaoId', 'metade', 'consignado'],
  ['limiteConsignacao', 'metade', 'consignado'],
  ['semLimite', 'metade', 'consignado'],
];

const ARRUMACAO_DAS_ABAS: Partial<
  Record<AbaDoVendedor | 'referencia', ReadonlyArray<readonly [string, Largura]>>
> = {
  endereco: [
    ['logradouro', 'larga'],
    ['numero', 'estreita'],
    ['complemento', 'metade'],
    ['bairro', 'metade'],
    ['cidade', 'terco'],
    ['uf', 'terco'],
    ['cep', 'estreita'],
    ['localReferencia', 'inteira'],
    ['residencia', 'metade'],
    ['valorResidencia', 'valor'],
  ],
  contato: [
    ['nomePai', 'metade'],
    ['nomeMae', 'metade'],
    ['contatoNome', 'terco'],
    ['contatoParentesco', 'terco'],
    ['contatoTelefone', 'terco'],
  ],
  trabalho: [
    ['empresa', 'metade'],
    ['funcao', 'metade'],
    ['telefone', 'terco'],
    ['dataAdmissao', 'data'],
    ['renda', 'valor'],
    ['endereco', 'inteira'],
  ],
  conjuge: [
    ['nome', 'metade'],
    ['dataNascimento', 'data'],
    ['cpf', 'terco'],
    ['rg', 'terco'],
    ['telefone', 'terco'],
    ['profissao', 'terco'],
    ['empresa', 'terco'],
    ['renda', 'valor'],
  ],
  mei: [
    ['cnpj', 'metade'],
    ['dataAbertura', 'data'],
    ['razaoSocial', 'metade'],
    ['nomeFantasia', 'metade'],
    ['atividade', 'inteira'],
  ],
  referencia: [
    ['nome', 'metade'],
    ['parentesco', 'terco'],
    ['telefone', 'terco'],
    ['observacao', 'inteira'],
  ],
};

/** Põe os campos na ordem da arrumação e dá a cada um a sua largura; o que não está na lista fica no fim, em linha inteira. */
function arrumar(
  campos: CampoDaFicha[],
  ordem: ReadonlyArray<readonly [string, Largura, Bloco?]>,
): CampoDaFicha[] {
  const posicao = (nome: string) => {
    const i = ordem.findIndex(([n]) => n === nome);
    return i < 0 ? ordem.length : i;
  };
  return [...campos]
    .sort((a, b) => posicao(a.nome) - posicao(b.nome))
    .map((c) => {
      const regra = ordem.find(([n]) => n === c.nome);
      return regra
        ? { ...c, largura: regra[1], ...(regra[2] ? { bloco: regra[2] } : {}) }
        : { ...c, largura: 'inteira' };
    });
}

function comAjustes(campos: readonly CampoDaFicha[]): CampoDaFicha[] {
  return campos.map((c) => ({ ...c, ...(AJUSTES[c.nome] ?? {}) }));
}

function comMascaras(campos: readonly CampoDaFicha[]): CampoDaFicha[] {
  return campos.map((c) => {
    const mascara = MASCARAS[c.nome];
    return mascara ? { ...c, mascara } : c;
  });
}

/** Aba "Cadastro": na ordem em que a pessoa preenche. */
const ORDEM_DO_CADASTRO = [
  'nome',
  'dataNascimento',
  'sexo',
  'estrangeiro',
  'cpfCnpj',
  'rgIe',
  'rgUf',
  'naturalidade',
  'escolaridade',
  'telefone1',
  'telefone2',
  'whatsapp',
  'email',
  'facebook',
  'outrasMidias',
  'pracaId',
  'limiteConsignacao',
  'semLimite',
  'restricaoId',
];

export const CAMPOS_DO_CADASTRO: CampoDaFicha[] = arrumar(
  comMascaras(comAjustes(daApi(CAMPOS_DO_VENDEDOR))).filter((c) =>
    ORDEM_DO_CADASTRO.includes(c.nome),
  ),
  ARRUMACAO_DO_CADASTRO,
);

/** Nomes de campo que se repetem em abas diferentes e precisam de um rótulo próprio. */
const ROTULOS_DAS_ABAS: Partial<Record<AbaDoVendedor, Record<string, string>>> = {
  trabalho: { telefone: SOLTOS.vendedores.telefoneDoTrabalho },
  conjuge: { ...SOLTOS.vendedores.conjuge },
};

export const CAMPOS_DA_TELA_DAS_ABAS: Record<AbaDoVendedor, CampoDaFicha[]> = Object.fromEntries(
  ABAS_DO_VENDEDOR.map((aba) => [
    aba,
    aba === 'observacoes'
      ? [{ nome: 'texto', tipo: 'area', max: 4000 } satisfies CampoDaFicha]
      : arrumar(
          comMascaras(daApi(CAMPOS_DAS_ABAS[aba])).map((c) => {
            const rotulo = ROTULOS_DAS_ABAS[aba]?.[c.nome];
            return rotulo ? { ...c, rotulo } : c;
          }),
          ARRUMACAO_DAS_ABAS[aba] ?? [],
        ),
  ]),
) as Record<AbaDoVendedor, CampoDaFicha[]>;

export const CAMPOS_DA_TELA_DA_REFERENCIA: CampoDaFicha[] = arrumar(
  comMascaras(daApi(CAMPOS_DA_REFERENCIA)).map((c) =>
    c.nome === 'nome'
      ? { ...c, obrigatorio: true, rotulo: SOLTOS.vendedores.nomeDaPessoa }
      : c.nome === 'observacao'
        ? { ...c, tipo: 'area' }
        : c,
  ),
  ARRUMACAO_DAS_ABAS.referencia ?? [],
);

/** As abas da ficha, na ordem em que aparecem. */
export const ABAS_DA_FICHA = [
  'cadastro',
  'endereco',
  'contato',
  'trabalho',
  'conjuge',
  'mei',
  'referencias',
  'observacoes',
  'documentos',
] as const;
export type ChaveDaAba = (typeof ABAS_DA_FICHA)[number];
