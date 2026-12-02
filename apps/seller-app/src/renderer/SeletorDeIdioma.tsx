import { EscolhaEmBotoes } from '@corona/ui';
import { definirIdioma, useIdioma, type Idioma } from './idioma';
import { TEXTOS } from './textos';

const OPCOES: readonly { idioma: Idioma; sigla: string }[] = [
  { idioma: 'es', sigla: 'ES' },
  { idioma: 'pt', sigla: 'PT' },
];

/**
 * "ES | PT": dois botões pequenos, na barra do topo (perto do "Sair") e na tela de entrada. O idioma de agora fica
 * marcado; o nome completo aparece ao passar o mouse e é o que o leitor de tela lê. Troca na hora e fica guardado.
 */
export function SeletorDeIdioma() {
  const atual = useIdioma();
  return (
    <EscolhaEmBotoes<Idioma>
      className="vendas-idiomas"
      tamanho="pequeno"
      rotulo={TEXTOS.comum.idioma}
      rotuloEscondido
      valor={atual}
      opcoes={OPCOES.map(({ idioma, sigla }) => ({
        valor: idioma,
        texto: sigla,
        nomeCompleto: TEXTOS.comum.idiomas[idioma],
        lang: idioma,
      }))}
      aoMudar={definirIdioma}
    />
  );
}
