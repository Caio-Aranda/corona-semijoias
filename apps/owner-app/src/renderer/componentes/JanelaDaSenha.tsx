import { useEffect, useRef, type KeyboardEvent } from 'react';
import { SenhaTemporaria, type SenhaTemporariaProps } from './SenhaTemporaria';

/**
 * A senha temporária numa janela que só a dona fecha: Esc e clique fora não fazem nada e o Tab não
 * sai dela, porque a senha aparece uma única vez e não pode se perder.
 */
export function JanelaDaSenha(props: SenhaTemporariaProps) {
  const janela = useRef<HTMLDivElement>(null);
  // O foco vai para a janela, e não para um botão: um Enter sem querer não a fecha.
  useEffect(() => janela.current?.focus(), []);

  function prenderOTab(e: KeyboardEvent) {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const botoes = Array.from(janela.current?.querySelectorAll('button') ?? []);
    const atual = botoes.indexOf(document.activeElement as HTMLButtonElement);
    const proximo = atual === -1 && e.shiftKey ? -1 : atual + (e.shiftKey ? -1 : 1);
    botoes[(proximo + botoes.length) % botoes.length]?.focus();
  }

  return (
    <div
      className="cs-janela__fundo"
      // Clicar fora não tira o foco da janela.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <div
        ref={janela}
        className="gestao-janela-senha"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-senha-temporaria"
        tabIndex={-1}
        onKeyDown={prenderOTab}
      >
        <SenhaTemporaria {...props} />
      </div>
    </div>
  );
}
