import type { ReactNode } from 'react';

export interface GradeDeCamposProps {
  children: ReactNode;
  className?: string;
}

/**
 * Grade de 12 colunas: campos que andam juntos ficam na mesma linha. Cada filho escolhe a largura
 * (`largura` do `Campo`, ou `classeDaCelula`); sem escolha, ocupa a linha inteira. Em janela estreita
 * tudo volta para uma coluna só.
 */
export function GradeDeCampos({ children, className }: GradeDeCamposProps) {
  return <div className={['cs-grade', className].filter(Boolean).join(' ')}>{children}</div>;
}
