import { Icone, JanelaDeConfirmacao } from '@corona/ui';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { IDIOMAS, type Idioma } from '../idioma/idioma';
import { NOME_COMPLETO, trocarIdioma } from '../idioma/SeletorDeIdioma';
import { useIdioma } from '../idioma/useIdioma';
import { temAlteracoesNaoSalvas } from '../nucleo/guarda-de-saida';
import { TEXTOS } from '../textos';
import { TEXTOS_DA_CONTA } from '../textos-menu-da-conta';

export interface MenuDaContaProps {
  /** Nome da pessoa que entrou (null enquanto o servidor não disse). */
  nome: string | null;
  /** Tipo de conta como o servidor manda (ADMIN...). */
  perfil?: string | null;
  /** Sai do aplicativo, como o botão "Sair" de antes. */
  aoSair: () => void | Promise<void>;
  /** Só para os testes: o que fazer depois de trocar o idioma (no aplicativo, a tela recarrega). */
  aoTrocarIdioma?: () => void;
}

/**
 * O botão da conta no alto da tela: a inicial num círculo dourado e o nome. Abre um menu com o nome e o tipo de conta,
 * o idioma (Español / Português, o atual marcado) e, por último, "Sair". Fecha com Esc, com um clique fora e ao escolher;
 * funciona pelo teclado (setas, Home, End, Enter) e com leitor de tela (role="menu").
 */
export function MenuDaConta({ nome, perfil, aoSair, aoTrocarIdioma }: MenuDaContaProps) {
  const [aberto, setAberto] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const idDoMenu = useId();
  const idDoIdioma = useId();
  const atual = useIdioma();

  const itens = () =>
    Array.from(caixa.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);

  useEffect(() => {
    if (!aberto) return;
    itens()[0]?.focus();
    const aoTocarFora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (!caixa.current?.contains(alvo) && !botao.current?.contains(alvo)) setAberto(false);
    };
    document.addEventListener('pointerdown', aoTocarFora);
    return () => document.removeEventListener('pointerdown', aoTocarFora);
  }, [aberto]);

  function fechar(devolverOFoco: boolean) {
    setAberto(false);
    if (devolverOFoco) botao.current?.focus();
  }

  function teclaNoMenu(e: KeyboardEvent) {
    const lista = itens();
    if (lista.length === 0) return;
    const i = lista.indexOf(document.activeElement as HTMLElement);
    const ir = (n: number) => {
      e.preventDefault();
      lista[(n + lista.length) % lista.length]?.focus();
    };
    if (e.key === 'ArrowDown') ir(i + 1);
    else if (e.key === 'ArrowUp') ir(i - 1);
    else if (e.key === 'Home') ir(0);
    else if (e.key === 'End') ir(lista.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      fechar(true);
    } else if (e.key === 'Tab') setAberto(false);
  }

  function teclaNoBotao(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setAberto(true);
    }
  }

  function escolherIdioma(novo: Idioma) {
    fechar(true);
    trocarIdioma(novo, atual, aoTrocarIdioma);
  }

  function sair() {
    fechar(false);
    // Com alterações por salvar, pergunta antes, como ao trocar de tela pelo menu.
    if (temAlteracoesNaoSalvas()) setConfirmarSaida(true);
    else void aoSair();
  }

  const nomeNaTela = nome ?? TEXTOS_DA_CONTA.semNome;
  const inicial = (nome?.trim().charAt(0) || '?').toLocaleUpperCase();
  const tipoDeConta = perfil ? TEXTOS.usuarios.acesso[perfil] : undefined;

  return (
    <div className="gestao-conta">
      <button
        ref={botao}
        type="button"
        className="gestao-conta__botao"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idDoMenu : undefined}
        onClick={() => setAberto((a) => !a)}
        onKeyDown={teclaNoBotao}
      >
        <span className="gestao-conta__inicial" aria-hidden="true">
          {inicial}
        </span>
        <span className="gestao-conta__nome">{nomeNaTela}</span>
        <span className="gestao-conta__seta" aria-hidden="true">
          <Icone nome="abrirParaBaixo" tamanho={18} traco={2} />
        </span>
      </button>
      {aberto ? (
        <div ref={caixa} className="gestao-conta__caixa" onKeyDown={teclaNoMenu}>
          <div className="gestao-conta__quem">
            <span
              className="gestao-conta__inicial gestao-conta__inicial--grande"
              aria-hidden="true"
            >
              {inicial}
            </span>
            <div>
              <p className="gestao-conta__quem-nome">{nomeNaTela}</p>
              {tipoDeConta ? <p className="gestao-conta__quem-tipo">{tipoDeConta}</p> : null}
            </div>
          </div>
          <ul
            id={idDoMenu}
            role="menu"
            aria-label={TEXTOS_DA_CONTA.rotulo}
            className="gestao-conta__menu"
          >
            <li role="group" aria-labelledby={idDoIdioma}>
              <span id={idDoIdioma} className="gestao-conta__grupo">
                {TEXTOS_DA_CONTA.idioma}
              </span>
              {IDIOMAS.map((i) => (
                <button
                  key={i}
                  type="button"
                  role="menuitemradio"
                  aria-checked={i === atual}
                  tabIndex={-1}
                  className="gestao-conta__item"
                  onClick={() => escolherIdioma(i)}
                >
                  <span className="gestao-conta__marca" aria-hidden="true">
                    {i === atual ? <Icone nome="marcado" tamanho={18} traco={2.2} /> : null}
                  </span>
                  {NOME_COMPLETO[i]}
                </button>
              ))}
            </li>
            <li role="separator" className="gestao-conta__separador" />
            <li role="none">
              <button
                type="button"
                role="menuitem"
                tabIndex={-1}
                className="gestao-conta__item"
                onClick={sair}
              >
                <span className="gestao-conta__marca" aria-hidden="true">
                  <Icone nome="sair" tamanho={18} />
                </span>
                {TEXTOS.botoes.sair}
              </button>
            </li>
          </ul>
        </div>
      ) : null}
      {confirmarSaida ? (
        <JanelaDeConfirmacao
          titulo={TEXTOS.vendedores.sair.titulo}
          rotuloConfirmar={TEXTOS.vendedores.sair.sair}
          rotuloCancelar={TEXTOS.vendedores.sair.continuar}
          perigosa
          aoCancelar={() => setConfirmarSaida(false)}
          aoConfirmar={() => {
            setConfirmarSaida(false);
            void aoSair();
          }}
        >
          {TEXTOS.vendedores.sair.texto}
        </JanelaDeConfirmacao>
      ) : null}
    </div>
  );
}
