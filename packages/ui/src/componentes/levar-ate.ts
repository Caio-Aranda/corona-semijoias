import { useEffect } from 'react';

/**
 * Levar a pessoa até o que acabou de aparecer (aviso verde ou vermelho, primeiro campo com erro).
 * Regras: respeita "reduzir movimento" (rola sem animação) e nunca tira o foco de um campo
 * em que a pessoa está digitando.
 */

const TIPOS_QUE_NAO_SAO_DE_DIGITAR = new Set([
  'button',
  'submit',
  'reset',
  'checkbox',
  'radio',
  'file',
  'image',
  'color',
  'range',
]);

/** Verdadeiro quando o foco está num lugar onde a pessoa digita ou escolhe (campo, lista, área de texto). */
export function estaDigitando(ativo: Element | null = document.activeElement): boolean {
  if (!ativo) return false;
  if (ativo instanceof HTMLTextAreaElement || ativo instanceof HTMLSelectElement) return true;
  if (ativo instanceof HTMLInputElement) return !TIPOS_QUE_NAO_SAO_DE_DIGITAR.has(ativo.type);
  return ativo instanceof HTMLElement && ativo.isContentEditable === true;
}

/** Há uma janela aberta por cima e o elemento está fora dela: não faz sentido (nem se deve) levar a pessoa até ele. */
function atrasDeUmaJanela(elemento: HTMLElement): boolean {
  const janela = document.querySelector('[aria-modal="true"]');
  return janela !== null && !janela.contains(elemento);
}

function rolarAte(elemento: HTMLElement): void {
  const reduzir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  // O jsdom (testes) não implementa scrollIntoView.
  elemento.scrollIntoView?.({ behavior: reduzir ? 'auto' : 'smooth', block: 'nearest' });
}

/** Rola até o aviso e dá o foco a ele (leitor de tela), a não ser que a pessoa esteja digitando. */
export function levarAteOAviso(aviso: HTMLElement): void {
  if (atrasDeUmaJanela(aviso)) return;
  rolarAte(aviso);
  if (!estaDigitando()) aviso.focus({ preventScroll: true });
}

let ultimoCampo: { campo: HTMLElement; quando: number } | null = null;

/** Rola até o campo com erro e dá o foco a ele, a não ser que a pessoa esteja digitando em outro campo. */
export function levarAteOCampo(campo: HTMLElement): void {
  if (atrasDeUmaJanela(campo)) return;
  const ativo = document.activeElement;
  if (estaDigitando(ativo) && ativo !== campo) return;
  // Vários avisos do mesmo envio pedem o mesmo campo: leva uma vez só.
  const agora = Date.now();
  if (ultimoCampo?.campo === campo && agora - ultimoCampo.quando < 300) return;
  ultimoCampo = { campo, quando: agora };
  rolarAte(campo);
  campo.focus({ preventScroll: true });
}

/** Campos (de texto, lista ou área) marcados com erro pelo componente Campo ou pelas telas (`cs-campo--erro`). */
const SELETOR_DO_ERRO =
  '.cs-campo--erro :is(input, select, textarea), :is(input, select, textarea)[aria-invalid="true"]';

/** Mensagem de erro de campo sem campo ao lado (erro de uma linha de lista, por exemplo). */
const SELETOR_DA_MENSAGEM = '.cs-campo__erro';

/**
 * Leva até o primeiro campo com erro da tela, na ordem em que aparecem. Sem nenhum campo marcado
 * (erro de uma linha de lista), leva até a primeira mensagem de erro de campo.
 */
export function levarAteOPrimeiroCampoComErro(): void {
  const primeiro =
    document.querySelector<HTMLElement>(SELETOR_DO_ERRO) ??
    document.querySelector<HTMLElement>(SELETOR_DA_MENSAGEM);
  if (primeiro) levarAteOCampo(primeiro);
}

/**
 * Para formulários que montam os próprios campos: quando a pessoa tenta salvar (algum dos
 * `gatilhos` muda) e há erro de campo, leva até o primeiro. Passe só o que muda ao salvar,
 * nunca o que muda a cada letra digitada.
 */
export function useLevarAteOPrimeiroCampoComErro(gatilhos: readonly unknown[]): void {
  // A lista de dependências é a dos gatilhos de quem chama.
  useEffect(levarAteOPrimeiroCampoComErro, gatilhos);
}
