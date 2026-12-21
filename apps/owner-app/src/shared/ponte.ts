/**
 * Contrato da ponte entre a tela (React) e o processo principal. É a ÚNICA coisa que a tela
 * conhece do processo principal. Nada aqui carrega token: a tela só recebe o resultado.
 */

import { OPERACOES_DE_ACERTOS } from './acertos';
import { OPERACOES_DE_CADASTRO } from './cadastros';
import { OPERACOES_DE_COMPRAS } from './compras';
import { OPERACOES_DE_CONSIGNADO } from './consignado';
import { OPERACOES_DE_DEVOLUCOES } from './devolucoes';
import { OPERACOES_DE_ESTOQUE } from './estoque';
import { OPERACOES_DE_FINANCEIRO } from './financeiro';
import { OPERACOES_DE_MALETAS } from './maletas';
import { OPERACOES_DE_PRODUTOS } from './produtos';
import { OPERACOES_DE_RELATORIOS } from './relatorios';
import { OPERACOES_DE_SINCRONIZACAO } from './sincronizacao';
import { OPERACOES_DE_VENDEDORES } from './vendedores';

/** Operações de consulta que o processo principal aceita fazer em nome da tela. */
export const OPERACOES_DA_API = [
  'eu',
  'usuarios.listar',
  'usuarios.criar',
  'usuarios.editar',
  'usuarios.desativar',
  'usuarios.reativar',
  'usuarios.redefinirSenha',
  'usuarios.trocarLogin',
  'cotacao.hoje',
  'cotacao.converter',
  'cotacao.dia',
  'cotacao.previa',
  'cotacao.gravar',
  'avisos.listar',
  'conciliacoes.conferir',
  'conferencias.listar',
  'conferencias.ver',
  'conferencias.conferirAgora',
  'painel.semanal',
  'vendedores.escolha',
  ...OPERACOES_DE_CADASTRO,
  ...OPERACOES_DE_VENDEDORES,
  ...OPERACOES_DE_PRODUTOS,
  ...OPERACOES_DE_COMPRAS,
  ...OPERACOES_DE_ESTOQUE,
  ...OPERACOES_DE_MALETAS,
  ...OPERACOES_DE_ACERTOS,
  ...OPERACOES_DE_FINANCEIRO,
  ...OPERACOES_DE_RELATORIOS,
  ...OPERACOES_DE_SINCRONIZACAO,
  ...OPERACOES_DE_DEVOLUCOES,
  ...OPERACOES_DE_CONSIGNADO,
] as const;
export type OperacaoDaApi = (typeof OPERACOES_DA_API)[number];

/** Nomes dos canais. Só o processo principal e a ponte (preload) os usam. */
export const CANAIS = {
  entrar: 'corona:entrar',
  trocarSenha: 'corona:trocar-senha',
  sair: 'corona:sair',
  estouLogado: 'corona:estou-logado',
  chamarApi: 'corona:chamar-api',
  sessaoMudou: 'corona:sessao-mudou',
  atualizacaoEstado: 'corona:atualizacao-estado',
  atualizacaoMudou: 'corona:atualizacao-mudou',
  atualizacaoInstalar: 'corona:atualizacao-instalar',
  fecharPrograma: 'corona:fechar-programa',
  idiomaLer: 'corona:idioma-ler',
  idiomaGuardar: 'corona:idioma-guardar',
  copiarTexto: 'corona:copiar-texto',
  imprimirFolha: 'corona:imprimir-folha',
} as const;

/** A lista fixa de funções que a ponte oferece à tela. Acrescentar uma função exige mexer aqui. */
export const FUNCOES_DA_PONTE = [
  'entrar',
  'trocarSenha',
  'sair',
  'estouLogado',
  'chamarApi',
  'aoMudarASessao',
  'aoMudarAAtualizacao',
  'instalarAtualizacao',
  'fecharPrograma',
  'lerIdioma',
  'guardarIdioma',
  'copiarTexto',
  'imprimirFolha',
] as const;

/** Maior texto que a tela pode mandar para a área de transferência. */
export const LIMITE_DO_TEXTO_COPIADO = 2000;

/** Maior folha (HTML) que a tela pode mandar imprimir: uma nota de centenas de peças fica bem abaixo. */
export const LIMITE_DA_FOLHA = 5_000_000;

/**
 * Como terminou a impressão: foi para a impressora, a pessoa fechou a janela de impressão, o computador
 * não tem impressora instalada ou deu errado.
 */
export type ResultadoDaImpressao = 'impresso' | 'cancelado' | 'sem-impressora' | 'erro';

export interface DadosDeEntrada {
  usuario: string;
  senha: string;
}

export interface DadosDeNovaSenha {
  senhaNova: string;
}

/** Uma operação com os dados que ela precisa. Os dados são conferidos de novo no processo principal. */
export interface PedidoDeChamada {
  operacao: OperacaoDaApi;
  parametros?: Record<string, unknown>;
}

/** Um campo que o servidor recusou, com o texto em português que ele devolveu. */
export interface CampoRecusado {
  campo: string;
  mensagem: string;
}

export interface UsuarioLogado {
  nome: string;
  /** Tipo de conta como o servidor manda (ADMIN, VENDEDOR); a tela mostra o nome dele na língua da loja. */
  perfil?: string;
}

/**
 * Resultado de entrar ou de trocar a senha. As mensagens (`mensagem`) vêm da API:
 * o aplicativo nunca monta texto de erro.
 */
export type ResultadoDeEntrada =
  | { tipo: 'entrou' }
  | { tipo: 'trocar-senha' }
  | { tipo: 'recusado'; mensagem: string; codigo?: string }
  | { tipo: 'app-desatualizado'; mensagem: string }
  | { tipo: 'sem-conexao' }
  | { tipo: 'erro-inesperado' };

export type EstadoDaSessao =
  | { estado: 'fora' }
  | { estado: 'trocar-senha' }
  | { estado: 'sem-conexao' }
  | { estado: 'dentro'; usuario: UsuarioLogado | null }
  | { estado: 'app-desatualizado'; mensagem: string };

export type ResultadoDeChamada =
  | { ok: true; dados: unknown; criado?: boolean }
  | {
      ok: false;
      motivo: 'sessao-terminou' | 'sem-conexao' | 'app-desatualizado' | 'erro';
      mensagem?: string;
      /** Código HTTP da recusa (400, 403, 409...), quando o servidor respondeu. */
      status?: number;
      /** Código do erro (ex.: CADASTRO_ALTERADO), só para a tela decidir o que mostrar. */
      codigo?: string;
      campos?: CampoRecusado[];
    };

/** Aviso do processo principal de que a pessoa precisa entrar de novo. */
export interface AvisoDeSessao {
  estado: 'fora' | 'app-desatualizado';
  mensagem?: string;
}

/** Estado da atualização automática do aplicativo (ADR-0009). Só o processo principal decide. */
export type AvisoDeAtualizacao =
  | { estado: 'nenhuma' }
  /** Ao abrir: perguntando ao servidor se há versão nova (no máximo uns segundos). */
  | { estado: 'procurando' }
  /** `obrigatoria`: achada ao abrir; a tela só deixa entrar depois de atualizar. */
  | { estado: 'baixando'; percentual: number; obrigatoria?: true }
  | { estado: 'pronta'; versao: string; obrigatoria?: true }
  | { estado: 'erro' };

/** O que a tela enxerga em `window.corona`. */
export interface PonteDoCorona {
  entrar(dados: DadosDeEntrada): Promise<ResultadoDeEntrada>;
  trocarSenha(dados: DadosDeNovaSenha): Promise<ResultadoDeEntrada>;
  sair(): Promise<void>;
  estouLogado(): Promise<EstadoDaSessao>;
  chamarApi(pedido: PedidoDeChamada): Promise<ResultadoDeChamada>;
  /** Avisa quando a sessão terminar sozinha. Devolve a função que cancela o aviso. */
  aoMudarASessao(ouvinte: (aviso: AvisoDeSessao) => void): () => void;
  /**
   * Avisa o estado da atualização automática: já na hora de assinar (se uma versão nova já foi baixada) e
   * sempre que mudar. Devolve a função que cancela o aviso.
   */
  aoMudarAAtualizacao(ouvinte: (aviso: AvisoDeAtualizacao) => void): () => void;
  /** "Atualizar agora": fecha o programa, instala a versão já baixada e abre o programa de novo. Sem versão pronta, não faz nada. */
  instalarAtualizacao(): Promise<void>;
  /** Fecha o programa inteiro (a seta da tela de atualização). Com download em andamento, o programa pergunta antes. */
  fecharPrograma?(): Promise<void>;
  /** O idioma guardado neste computador ("es" ou "pt"), lido na hora; outro valor quer dizer que não há escolha. */
  lerIdioma?(): string;
  /** Guarda o idioma escolhido neste computador. */
  guardarIdioma?(idioma: string): void;
  /**
   * Põe um texto na área de transferência do Windows. Responde `false` quando não copiou. A tela não pode
   * usar a área de transferência do navegador: o app nega todas as permissões do Chromium.
   */
  copiarTexto?(texto: string): Promise<boolean>;
  /**
   * Abre a janela de impressão do Windows com a folha (um documento HTML pronto, sem script). A folha é
   * aberta numa janela escondida e sem acesso a nada de fora (issue 406).
   */
  imprimirFolha?(html: string): Promise<ResultadoDaImpressao>;
}
