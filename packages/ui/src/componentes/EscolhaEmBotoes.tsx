import { useId, type ReactNode } from 'react';
import { ErroDeCampo } from './ErroDeCampo';
import { classeDaCelula, type LarguraDoCampo } from './largura';

export interface OpcaoEmBotao<V extends string> {
  valor: V;
  /** O que aparece no botão. */
  texto: string;
  /** Para texto curto (uma sigla): o nome lido em voz e mostrado ao passar o mouse. */
  nomeCompleto?: string;
  /** Idioma do texto da opção, quando difere do idioma da tela. */
  lang?: string;
  /** Dinheiro que entra (verde discreto) ou que sai (vermelho discreto). */
  tom?: 'entrada' | 'saida';
}

export interface EscolhaEmBotoesProps<V extends string> {
  /** O que se está escolhendo. É o título do grupo. */
  rotulo: string;
  /** O título não aparece na tela, mas continua sendo o nome do grupo. */
  rotuloEscondido?: boolean;
  opcoes: readonly OpcaoEmBotao<V>[];
  valor: V;
  aoMudar: (valor: V) => void;
  /** `pequeno`: para o alto da tela. */
  tamanho?: 'grande' | 'pequeno';
  /** O que fazer, em português simples. */
  erro?: string | undefined;
  /** Largura dentro da `GradeDeCampos`. */
  largura?: LarguraDoCampo;
  id?: string;
  className?: string;
  /** O que acompanha a escolha, dentro do grupo (um campo que depende dela, o aviso do que falta). */
  children?: ReactNode;
}

/**
 * Escolha entre poucas opções como botões lado a lado, com um só marcado. Por baixo são opções de marcar
 * do próprio navegador: o Tab entra na marcada, as setas andam e marcam, e o leitor de tela anuncia o grupo.
 */
export function EscolhaEmBotoes<V extends string>({
  rotulo,
  rotuloEscondido,
  opcoes,
  valor,
  aoMudar,
  tamanho = 'grande',
  erro,
  largura,
  id,
  className,
  children,
}: EscolhaEmBotoesProps<V>) {
  const nome = useId();
  const classes = [
    'cs-escolha',
    tamanho === 'pequeno' ? 'cs-escolha--pequena' : '',
    classeDaCelula(largura),
    erro ? 'cs-campo--erro' : '',
    className ?? '',
  ];
  return (
    <fieldset
      {...(id ? { id } : {})}
      role="radiogroup"
      className={classes.filter(Boolean).join(' ')}
      {...(rotuloEscondido ? { 'aria-label': rotulo } : {})}
    >
      {rotuloEscondido ? null : <legend>{rotulo}</legend>}
      <div className="cs-escolha__opcoes">
        {opcoes.map((o) => (
          <label
            key={o.valor}
            className={`cs-escolha__opcao${o.tom ? ` cs-escolha__opcao--${o.tom}` : ''}`}
            {...(o.nomeCompleto ? { title: o.nomeCompleto } : {})}
            {...(o.lang ? { lang: o.lang } : {})}
          >
            <input
              type="radio"
              name={nome}
              value={o.valor}
              checked={valor === o.valor}
              {...(o.nomeCompleto ? { 'aria-label': o.nomeCompleto } : {})}
              onChange={() => aoMudar(o.valor)}
            />
            {o.texto}
          </label>
        ))}
      </div>
      {erro ? <ErroDeCampo>{erro}</ErroDeCampo> : null}
      {children}
    </fieldset>
  );
}
