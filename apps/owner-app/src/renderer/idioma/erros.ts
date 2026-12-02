import {
  ERROS_EM_ESPANHOL,
  erroDeBloqueio,
  erroDePecaDeOutraMaleta,
  erroDoLimite,
} from './erros-es';
import { idiomaAtual } from './idioma';

/**
 * O texto de um erro recusado pela API. Em espanhol vale o texto do código de erro; em português (ou com um
 * código que não conhecemos) vale o que a API mandou.
 */
export function mensagemDaApi(r: {
  mensagem?: string | undefined;
  codigo?: string | undefined;
}): string | undefined {
  if (idiomaAtual() === 'es' && r.codigo) {
    if (r.codigo === 'ACESSO_BLOQUEADO') return erroDeBloqueio(r.mensagem);
    if (r.codigo === 'PECA_NAO_E_DESTA_MALETA') return erroDePecaDeOutraMaleta(r.mensagem);
    if (r.codigo === 'LIMITE_DE_CONSIGNACAO_EXCEDIDO') return erroDoLimite(r.mensagem);
    const texto = ERROS_EM_ESPANHOL[r.codigo];
    if (texto) return texto;
  }
  return r.mensagem;
}

/** Textos de campo que o servidor manda em português e que a tela em espanhol traduz (pelo texto exato). */
const CAMPOS_EM_ESPANHOL: Record<string, string> = {
  'Confira o CPF ou o CNPJ: o número não parece estar certo.':
    'Revise el CPF o el CNPJ: el número no parece estar correcto.',
  // Panel de la semana: hoy no cae en ninguna semana registrada (ConsultasDoPainelSemanal.SEM_SEMANA_PARA_HOJE).
  'Não há semana cadastrada para hoje. Cadastre a semana em Cadastros › Semanas ou escolha outra na lista.':
    'No hay una semana registrada para hoy. Registre la semana en Registros › Semanas o elija otra de la lista.',
};

/** A mensagem de um campo recusado: em espanhol, a tradução conhecida; senão, a que a API mandou. */
export function mensagemDeCampo(mensagem: string): string {
  return idiomaAtual() === 'es' ? (CAMPOS_EM_ESPANHOL[mensagem] ?? mensagem) : mensagem;
}
