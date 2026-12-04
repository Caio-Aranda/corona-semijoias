import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import {
  CHAVES_DAS_AREAS,
  cartoesDaArea,
  rotuloDaArea,
  type ChaveDeArea,
} from './nucleo/areas-de-relatorios';
import { TEXTOS } from './textos';
import { TEXTOS_RELATORIOS } from './textos-relatorios';
import { TEXTOS_DE_AREAS_DE_RELATORIOS } from './textos-areas-de-relatorios';

/** Só para os testes: abre um relatório (ou conferência) como a pessoa faz, pela área do menu "Relatórios" e pelo cartão. */
export async function abrirRelatorioPeloMenu(u: UserEvent, titulo: string): Promise<void> {
  for (const chave of CHAVES_DAS_AREAS) {
    if (!cartoesDaArea(chave).some((c) => c.titulo === titulo)) continue;
    const grupo = grupoDoMenuRelatorios(
      await screen.findByRole('navigation', { name: TEXTOS.menu.rotulo }),
    );
    await u.click(within(grupo).getByRole('button', { name: rotuloDaArea(chave) }));
    await screen.findByRole('heading', {
      level: 1,
      name: TEXTOS_DE_AREAS_DE_RELATORIOS.tituloDaPagina(rotuloDaArea(chave)),
    });
    const cartoes = await screen.findByRole('group', {
      name: TEXTOS_DE_AREAS_DE_RELATORIOS.rotuloDosCartoes,
    });
    await u.click(within(cartoes).getByText(titulo));
    return;
  }
  throw new Error(`Nenhuma área tem o relatório "${titulo}".`);
}

/** Só para os testes: abre a página de uma área pelo menu e devolve o bloco dos cartões. */
export async function abrirAreaDoMenu(u: UserEvent, chave: ChaveDeArea): Promise<HTMLElement> {
  const grupo = grupoDoMenuRelatorios(
    await screen.findByRole('navigation', { name: TEXTOS.menu.rotulo }),
  );
  await u.click(within(grupo).getByRole('button', { name: rotuloDaArea(chave) }));
  return screen.findByRole('group', { name: TEXTOS_DE_AREAS_DE_RELATORIOS.rotuloDosCartoes });
}

/**
 * O item do menu com esse nome que não é uma área de Relatórios. "Estoque" e "Compras" aparecem também no grupo
 * Relatórios, que fica antes deles no menu (issue #394).
 */
export function itemDoMenuForaDosRelatorios(menu: HTMLElement, nome: string): HTMLElement {
  const relatorios = grupoDoMenuRelatorios(menu);
  const item = within(menu)
    .getAllByRole('button', { name: nome })
    .find((botao) => !relatorios.contains(botao));
  if (!item) throw new Error(`O menu não tem "${nome}" fora de Relatórios.`);
  return item;
}

/** O bloco "Relatórios" do menu lateral (o texto também aparece num atalho da tela inicial). */
export function grupoDoMenuRelatorios(menu: HTMLElement): HTMLElement {
  return within(menu)
    .getByText(TEXTOS_DE_AREAS_DE_RELATORIOS.grupoDoMenu)
    .closest('.cs-menu__grupo') as HTMLElement;
}

/** Só para os testes: abre "Mais filtros" e "Escolher datas" de um informe, como a pessoa faz. */
export async function mostrarTodosOsFiltros(u: UserEvent): Promise<void> {
  const filtros = within(await screen.findByRole('search'));
  const T = TEXTOS_RELATORIOS.filtros;
  const mais = filtros.queryByRole('button', { name: /^Mais filtros/ });
  if (mais?.getAttribute('aria-expanded') === 'false') await u.click(mais);
  const datas = filtros.queryByRole('radio', { name: T.atalhos.datas });
  if (datas) await u.click(datas);
}
