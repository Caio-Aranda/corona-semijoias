import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface ItemDoMenu {
  chave: string;
  rotulo: string;
  /** Desenho pequeno antes do rótulo (por exemplo, um <Icone />). Opcional: sem ele o item fica só com o texto. */
  icone?: ReactNode;
}

export interface GrupoDoMenu {
  /** Título do grupo, ex.: "Cadastros". Sem título, os itens ficam soltos no topo. */
  titulo?: string;
  itens: readonly ItemDoMenu[];
}

export interface MenuLateralProps {
  grupos: readonly GrupoDoMenu[];
  /** Chave do item aberto agora. */
  atual: string;
  aoEscolher: (chave: string) => void;
  /** Descrição para leitores de tela. */
  rotulo?: string;
  /** Algo fixo no alto do menu, antes dos grupos (por exemplo, a marca). Opcional. */
  topo?: ReactNode;
}

/**
 * Menu lateral: grupos de itens, sempre abertos, o item aberto marcado e o grupo dele destacado, tudo navegável pelo
 * teclado. O menu nunca passa do pé da janela (rola sozinho) e, enquanto houver itens mais abaixo, ganha a classe
 * `cs-menu--tem-mais` (o app desenha o aviso, por exemplo um esmaecido no pé).
 */
export function MenuLateral({
  grupos,
  atual,
  aoEscolher,
  rotulo = 'Menu',
  topo,
}: MenuLateralProps) {
  const ref = useRef<HTMLElement>(null);
  const [temMais, setTemMais] = useState(false);

  useEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const medir = () => {
      // Enquanto o cabeçalho aparece, o menu começa mais abaixo: ele vai só até o pé da janela.
      const topoNaJanela = Math.max(0, menu.getBoundingClientRect().top);
      const estilo = getComputedStyle(menu);
      // A altura máxima vale só para o miolo: desconta o respiro e a borda de cima e de baixo.
      const bordas = [
        'paddingTop',
        'paddingBottom',
        'borderTopWidth',
        'borderBottomWidth',
      ] as const;
      const extra =
        estilo.boxSizing === 'border-box'
          ? 0
          : bordas.reduce((soma, p) => soma + (parseFloat(estilo[p]) || 0), 0);
      menu.style.maxHeight = `${Math.max(0, window.innerHeight - topoNaJanela - extra)}px`;
      setTemMais(menu.scrollTop + menu.clientHeight < menu.scrollHeight - 2);
    };
    medir();
    menu.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    return () => {
      menu.removeEventListener('scroll', medir);
      window.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
    };
  }, [grupos]);

  return (
    <nav ref={ref} className={`cs-menu${temMais ? ' cs-menu--tem-mais' : ''}`} aria-label={rotulo}>
      {topo}
      {grupos.map((grupo, i) => {
        const temOAtual = grupo.itens.some((item) => item.chave === atual);
        return (
          <div
            key={grupo.titulo ?? `grupo-${i}`}
            className={`cs-menu__grupo${temOAtual ? ' cs-menu__grupo--atual' : ''}`}
          >
            {grupo.titulo ? <p className="cs-menu__titulo">{grupo.titulo}</p> : null}
            <ul>
              {grupo.itens.map((item) => (
                <li key={item.chave}>
                  <button
                    type="button"
                    className="cs-menu__item"
                    aria-current={item.chave === atual ? 'page' : undefined}
                    onClick={() => aoEscolher(item.chave)}
                  >
                    {item.icone ? <span className="cs-menu__icone">{item.icone}</span> : null}
                    <span className="cs-menu__rotulo">{item.rotulo}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
