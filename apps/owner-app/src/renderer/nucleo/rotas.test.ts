import { describe, expect, it } from 'vitest';
import { ICONE_DO_MENU, MENU, menuDoGestao } from './rotas';

/** O título de cada grupo (o primeiro, sem título, é Início e Painel da semana). */
const titulos = (menu: typeof MENU) => menu.map((g) => ('titulo' in g ? g.titulo : undefined));

describe('menu do Gestão (issue #394)', () => {
  it('ordem dos grupos: Início e Painel, Maletas, Cadastros, Relatórios e o resto pelo uso', () => {
    expect(MENU[0]?.itens.map((i) => i.chave)).toEqual(['inicio', 'painel/semana']);
    expect(titulos(MENU)).toEqual([
      undefined,
      'Maletas',
      'Cadastros',
      'Relatórios',
      'Consignado',
      'Pessoas',
      'Estoque',
      'Financeiro',
      'Computadores dos representantes',
      'Acerto',
      'Devoluções e créditos',
    ]);
  });

  it('com o acerto antigo escondido, somem Acerto, Devoluções e "Vendas de computador bloqueado"; a ordem fica', () => {
    const menu = menuDoGestao(false);
    expect(titulos(menu)).toEqual([
      undefined,
      'Maletas',
      'Cadastros',
      'Relatórios',
      'Consignado',
      'Pessoas',
      'Estoque',
      'Financeiro',
      'Computadores dos representantes',
    ]);
    expect(menu.flatMap((g) => g.itens.map((i) => i.chave))).not.toContain('computadores/vendas');
    expect(menuDoGestao(true)).toBe(MENU);
  });

  it('todo item do menu tem o seu ícone', () => {
    const semIcone = MENU.flatMap((g) => g.itens.map((i) => i.chave)).filter(
      (chave) => !ICONE_DO_MENU[chave],
    );
    expect(semIcone).toEqual([]);
  });
});
