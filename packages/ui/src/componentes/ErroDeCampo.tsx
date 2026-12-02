import { useEffect, useRef, type ReactNode } from 'react';
import { levarAteOPrimeiroCampoComErro } from './levar-ate';

export interface ErroDeCampoProps {
  /** O que fazer, em português simples (glossário, parte 5). */
  children: ReactNode;
  id?: string;
  /** Classe a mais, só para ajuste de lugar (a aparência de erro já vem pronta). */
  className?: string;
}

/**
 * Mensagem de erro de um campo, no mesmo tratamento do Aviso: quando aparece (ou o texto muda),
 * leva a tela até o primeiro campo com erro e dá o foco a ele. Sem campo ao lado (erro de uma
 * linha de lista), leva até a própria mensagem. Não tira o foco de quem está digitando, a não ser
 * logo depois de salvar com Enter dentro de um campo do mesmo formulário.
 * Toda mensagem de erro de campo escrita à mão nas telas usa este componente.
 */
export function ErroDeCampo({ id, className, children }: ErroDeCampoProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const textoAnterior = useRef<string | null>(null);
  // Sem lista de dependências de propósito: confere o texto a cada desenho e só age quando ele mudou.
  useEffect(() => {
    const texto = ref.current?.textContent ?? '';
    const mudou = textoAnterior.current !== texto;
    textoAnterior.current = texto;
    if (mudou) levarAteOPrimeiroCampoComErro();
  });
  return (
    <span
      ref={ref}
      {...(id ? { id } : {})}
      tabIndex={-1}
      role="alert"
      className={`cs-campo__erro${className ? ` ${className}` : ''}`}
    >
      {children}
    </span>
  );
}
