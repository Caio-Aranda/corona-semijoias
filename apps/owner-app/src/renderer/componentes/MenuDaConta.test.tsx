// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { definirIdioma, idiomaAtual } from '../idioma/idioma';
import { useGuardaDeSaida } from '../nucleo/guarda-de-saida';
import { MenuDaConta } from './MenuDaConta';

const semPressa = () => true;

/** Os itens do menu na ordem da tela: os dois idiomas e, por último, Sair. */
function itensDo(menu: HTMLElement): HTMLElement[] {
  return Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));
}
function TelaComAlteracoes() {
  useGuardaDeSaida(semPressa);
  return null;
}

function abrirOMenu(aoSair = vi.fn(), aoTrocarIdioma = vi.fn()) {
  render(
    <>
      <MenuDaConta nome="Maria" perfil="ADMIN" aoSair={aoSair} aoTrocarIdioma={aoTrocarIdioma} />
      <p>fora do menu</p>
    </>,
  );
  return { aoSair, aoTrocarIdioma, botao: screen.getByRole('button', { name: /Maria/ }) };
}

describe('menu da conta (alto da tela)', () => {
  afterEach(() => definirIdioma('pt'));

  it('mostra a inicial e o nome; abre com nome, tipo de conta, idioma e Sair', async () => {
    const u = userEvent.setup();
    const { botao } = abrirOMenu();
    expect(botao).toHaveAttribute('aria-haspopup', 'menu');
    expect(botao).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await u.click(botao);
    const menu = screen.getByRole('menu', { name: 'Sua conta' });
    expect(botao).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Dona')).toBeInTheDocument();
    const idioma = within(menu).getByRole('group', { name: 'Idioma' });
    expect(within(idioma).getByRole('menuitemradio', { name: 'Português' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(idioma).getByRole('menuitemradio', { name: 'Español' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    // O primeiro item recebe o foco; "Sair" é o último.
    expect(within(menu).getByRole('menuitemradio', { name: 'Español' })).toHaveFocus();
    const itens = itensDo(menu);
    expect(itens.at(-1)).toHaveAccessibleName('Sair');
  });

  it('fecha com Esc (o foco volta ao botão), com um clique fora e com o botão de novo', async () => {
    const u = userEvent.setup();
    const { botao } = abrirOMenu();
    await u.click(botao);
    await u.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(botao).toHaveFocus();

    await u.click(botao);
    await u.click(screen.getByText('fora do menu'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await u.click(botao);
    await u.click(botao);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('anda pelo teclado: seta para baixo abre, setas percorrem e dão a volta, Home e End', async () => {
    const u = userEvent.setup();
    const { botao } = abrirOMenu();
    botao.focus();
    await u.keyboard('{ArrowDown}');
    const menu = screen.getByRole('menu');
    const [espanhol, portugues, sair] = itensDo(menu);
    expect(espanhol).toHaveFocus();
    await u.keyboard('{ArrowDown}');
    expect(portugues).toHaveFocus();
    await u.keyboard('{ArrowDown}');
    expect(sair).toHaveFocus();
    await u.keyboard('{ArrowDown}');
    expect(espanhol).toHaveFocus();
    await u.keyboard('{ArrowUp}');
    expect(sair).toHaveFocus();
    await u.keyboard('{Home}');
    expect(espanhol).toHaveFocus();
    await u.keyboard('{End}');
    expect(sair).toHaveFocus();
  });

  it('troca o idioma pelo menu (Enter) e fecha', async () => {
    const u = userEvent.setup();
    const { botao, aoTrocarIdioma } = abrirOMenu();
    await u.click(botao);
    await u.keyboard('{Enter}');
    expect(idiomaAtual()).toBe('es');
    expect(aoTrocarIdioma).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('escolher o idioma que já está não faz nada além de fechar', async () => {
    const u = userEvent.setup();
    const { botao, aoTrocarIdioma } = abrirOMenu();
    await u.click(botao);
    await u.click(screen.getByRole('menuitemradio', { name: 'Português' }));
    expect(aoTrocarIdioma).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('Sair chama a saída do aplicativo', async () => {
    const u = userEvent.setup();
    const { botao, aoSair } = abrirOMenu();
    await u.click(botao);
    await u.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(aoSair).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('com alterações por salvar, Sair pergunta antes; "Continuar editando" não sai', async () => {
    const u = userEvent.setup();
    const aoSair = vi.fn();
    render(
      <>
        <TelaComAlteracoes />
        <MenuDaConta nome="Maria" aoSair={aoSair} />
      </>,
    );
    await u.click(screen.getByRole('button', { name: /Maria/ }));
    await u.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(aoSair).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'Continuar editando' }));
    expect(aoSair).not.toHaveBeenCalled();

    await u.click(screen.getByRole('button', { name: /Maria/ }));
    await u.click(screen.getByRole('menuitem', { name: 'Sair' }));
    await u.click(screen.getByRole('button', { name: 'Sair sem salvar' }));
    expect(aoSair).toHaveBeenCalledTimes(1);
  });

  it('sem o nome ainda, mostra "Sua conta" e um ponto de interrogação no círculo', () => {
    render(<MenuDaConta nome={null} aoSair={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Sua conta/ })).toBeInTheDocument();
  });
});
