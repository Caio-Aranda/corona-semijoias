import { useId, type ReactNode } from 'react';
import { GradeDeCampos } from './GradeDeCampos';

export interface BlocoDoFormularioProps {
  /** Título pequeno do bloco (Dados pessoais, Contato, Endereço, Consignado). */
  titulo: string;
  children: ReactNode;
}

/** Um bloco do formulário: título pequeno e, embaixo, a grade de campos. */
export function BlocoDoFormulario({ titulo, children }: BlocoDoFormularioProps) {
  const id = useId();
  return (
    <fieldset className="cs-bloco" aria-labelledby={id}>
      <legend id={id} className="cs-bloco__titulo">
        {titulo}
      </legend>
      <GradeDeCampos>{children}</GradeDeCampos>
    </fieldset>
  );
}
