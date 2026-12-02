import type { ReactNode } from 'react';

export interface BarraDoFormularioProps {
  children: ReactNode;
  className?: string;
}

/** Barra de Cancelar e Guardar: em formulário longo fica presa no pé da janela. */
export function BarraDoFormulario({ children, className }: BarraDoFormularioProps) {
  return (
    <div className={['cs-barra-do-formulario', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}
