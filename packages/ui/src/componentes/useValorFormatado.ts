import { useLayoutEffect, useRef, useState, type FocusEvent } from 'react';

/**
 * Mostra um valor formatado enquanto o campo não está em uso; com o cursor nele, mostra exatamente o que se guarda. Só de
 * tela: quem usa o campo nunca recebe o texto formatado, então abrir ou passar por ele não muda nem marca nada.
 */
export function useValorFormatado(valor: string, formatar: (valor: string) => string) {
  const [emUso, setEmUso] = useState(false);
  const selecionarTudo = useRef<HTMLInputElement | null>(null);

  // Quem chega com Tab seleciona o campo inteiro; a troca do texto não pode perder a seleção.
  useLayoutEffect(() => {
    selecionarTudo.current?.select();
    selecionarTudo.current = null;
  });

  return {
    value: emUso ? valor : formatar(valor),
    onFocus: (e: FocusEvent<HTMLInputElement>) => {
      const c = e.target;
      if (c.value !== '' && c.selectionStart === 0 && c.selectionEnd === c.value.length) {
        selecionarTudo.current = c;
      }
      setEmUso(true);
    },
    onBlur: () => setEmUso(false),
  };
}
