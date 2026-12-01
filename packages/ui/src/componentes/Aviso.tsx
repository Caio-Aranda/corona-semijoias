import { useEffect, useRef, type ReactNode } from 'react';
import { levarAteOAviso } from './levar-ate';

export interface AvisoProps {
  tipo?: 'informacao' | 'sucesso' | 'atencao' | 'erro';
  /** O que aconteceu, em uma frase curta. */
  titulo?: string;
  /**
   * Levar a pessoa até o aviso quando ele aparece (ou o texto muda): rola a tela e dá o foco a ele.
   * Por padrão, só os avisos verdes (sucesso) e vermelhos (erro), que são o resultado de uma ação.
   * Aviso fixo da tela, que já está lá quando ela abre, usa `rolar={false}`.
   */
  rolar?: boolean;
  /** O que fazer (glossário, parte 5): "você", verbo no imperativo, sem termo técnico. */
  children: ReactNode;
}

/** Mensagem na tela. Erros avisam na hora (role "alert"); os demais, com calma (role "status"). */
export function Aviso({ tipo = 'informacao', titulo, rolar, children }: AvisoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const textoAnterior = useRef<string | null>(null);
  const deveRolar = rolar ?? (tipo === 'sucesso' || tipo === 'erro');
  // Sem lista de dependências de propósito: confere o texto a cada desenho e só age quando ele mudou.
  useEffect(() => {
    const aviso = ref.current;
    if (!aviso) return;
    const texto = aviso.textContent ?? '';
    const mudou = textoAnterior.current !== texto;
    textoAnterior.current = texto;
    if (mudou && deveRolar) levarAteOAviso(aviso);
  });
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={`cs-aviso cs-aviso--${tipo}`}
      role={tipo === 'erro' ? 'alert' : 'status'}
    >
      {titulo ? <p className="cs-aviso__titulo">{titulo}</p> : null}
      <p className="cs-aviso__texto">{children}</p>
    </div>
  );
}
