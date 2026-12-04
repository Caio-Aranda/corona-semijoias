import { textosVivos } from './idioma/idioma';

/** Textos do menu da conta, no alto da tela (nome, idioma e sair). */
export const TEXTOS_DA_CONTA = textosVivos(
  'menuDaConta',
  {
    /** Nome do menu para quem usa leitor de tela. */
    rotulo: 'Sua conta',
    /** Quando o servidor ainda não disse o nome. */
    semNome: 'Sua conta',
    idioma: 'Idioma',
  },
  {
    rotulo: 'Su cuenta',
    semNome: 'Su cuenta',
    idioma: 'Idioma',
  },
);
