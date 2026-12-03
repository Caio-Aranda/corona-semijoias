import { TEXTOS } from '../textos';

/** A explicação do " *" que aparece depois do rótulo dos campos obrigatórios (`aria-required`). */
export function AvisoDosObrigatorios() {
  return <p className="cs-campo__ajuda">{TEXTOS.formulario.comAsterisco}</p>;
}
