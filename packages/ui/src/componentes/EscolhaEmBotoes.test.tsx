import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { EscolhaEmBotoes, type EscolhaEmBotoesProps } from './EscolhaEmBotoes';

type Lado = 'a' | 'b' | 'c';
const OPCOES = [
  { valor: 'a', texto: 'Primeiro' },
  { valor: 'b', texto: 'Segundo' },
  { valor: 'c', texto: 'Terceiro' },
] as const;

function Prova({
  aoMudar,
  inicial = 'a',
  ...resto
}: Partial<EscolhaEmBotoesProps<Lado>> & { inicial?: Lado }) {
  const [valor, setValor] = useState<Lado>(inicial);
  return (
    <EscolhaEmBotoes<Lado>
      rotulo="Qual"
      opcoes={OPCOES}
      {...resto}
      valor={valor}
      aoMudar={(v) => {
        setValor(v);
        aoMudar?.(v);
      }}
    />
  );
}

const radio = (nome: string) => screen.getByRole('radio', { name: nome });

describe('EscolhaEmBotoes', () => {
  it('é um grupo de escolha com o nome pedido e as opções na ordem', () => {
    render(<Prova />);
    const grupo = screen.getByRole('radiogroup', { name: 'Qual' });
    const opcoes = within(grupo).getAllByRole('radio');
    expect(opcoes.map((o) => o.closest('label')?.textContent)).toEqual([
      'Primeiro',
      'Segundo',
      'Terceiro',
    ]);
  });

  it('marca só a opção do valor', () => {
    render(<Prova inicial="b" />);
    expect(radio('Segundo')).toBeChecked();
    expect(radio('Primeiro')).not.toBeChecked();
    expect(radio('Terceiro')).not.toBeChecked();
  });

  it('clicar no botão marca a opção e avisa o valor', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Prova aoMudar={aoMudar} />);
    await u.click(screen.getByText('Terceiro'));
    expect(aoMudar).toHaveBeenCalledExactlyOnceWith('c');
    expect(radio('Terceiro')).toBeChecked();
    expect(radio('Primeiro')).not.toBeChecked();
  });

  it('clicar na opção já marcada não avisa nada', async () => {
    const u = userEvent.setup();
    const aoMudar = vi.fn();
    render(<Prova aoMudar={aoMudar} />);
    await u.click(radio('Primeiro'));
    expect(aoMudar).not.toHaveBeenCalled();
  });

  it('o Tab entra no grupo pela opção marcada e sai dele de uma vez', async () => {
    const u = userEvent.setup();
    render(
      <>
        <Prova inicial="b" />
        <button type="button">Depois</button>
      </>,
    );
    await u.tab();
    expect(radio('Segundo')).toHaveFocus();
    await u.tab();
    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus();
  });

  it('as setas do teclado andam entre as opções, marcando, e dão a volta', async () => {
    const u = userEvent.setup();
    render(<Prova />);
    await u.tab();
    await u.keyboard('{ArrowRight}');
    expect(radio('Segundo')).toBeChecked();
    expect(radio('Segundo')).toHaveFocus();
    await u.keyboard('{ArrowDown}');
    expect(radio('Terceiro')).toBeChecked();
    await u.keyboard('{ArrowRight}');
    expect(radio('Primeiro')).toBeChecked();
    await u.keyboard('{ArrowLeft}');
    expect(radio('Terceiro')).toBeChecked();
    await u.keyboard('{ArrowUp}');
    expect(radio('Segundo')).toBeChecked();
  });

  it('dois grupos na mesma tela não se misturam', async () => {
    const u = userEvent.setup();
    render(
      <>
        <Prova rotulo="Um" />
        <Prova rotulo="Dois" />
      </>,
    );
    const um = within(screen.getByRole('radiogroup', { name: 'Um' }));
    const dois = within(screen.getByRole('radiogroup', { name: 'Dois' }));
    await u.click(um.getByRole('radio', { name: 'Segundo' }));
    expect(um.getByRole('radio', { name: 'Segundo' })).toBeChecked();
    expect(dois.getByRole('radio', { name: 'Primeiro' })).toBeChecked();
  });

  it('com o título escondido o grupo continua com nome, sem o texto na tela', () => {
    render(<Prova rotuloEscondido />);
    expect(screen.getByRole('radiogroup', { name: 'Qual' })).toBeInTheDocument();
    expect(screen.queryByText('Qual')).toBeNull();
  });

  it('o texto curto pode ter um nome completo, lido em voz e mostrado ao passar o mouse', () => {
    render(
      <EscolhaEmBotoes
        rotulo="Idioma"
        valor="es"
        aoMudar={() => {}}
        opcoes={[{ valor: 'es', texto: 'ES', nomeCompleto: 'Español', lang: 'es' }]}
      />,
    );
    const es = radio('Español');
    const botao = es.closest('label');
    expect(botao).toHaveTextContent('ES');
    expect(botao).toHaveAttribute('title', 'Español');
    expect(botao).toHaveAttribute('lang', 'es');
  });

  it('aceita o tom de entrada e de saída e o tamanho pequeno', () => {
    render(
      <EscolhaEmBotoes
        rotulo="Lado"
        tamanho="pequeno"
        valor="a"
        aoMudar={() => {}}
        opcoes={[
          { valor: 'a', texto: 'A', tom: 'entrada' },
          { valor: 'b', texto: 'B', tom: 'saida' },
        ]}
      />,
    );
    expect(screen.getByRole('radiogroup')).toHaveClass('cs-escolha', 'cs-escolha--pequena');
    expect(radio('A').closest('label')).toHaveClass('cs-escolha__opcao--entrada');
    expect(radio('B').closest('label')).toHaveClass('cs-escolha__opcao--saida');
  });

  it('na grade, leva a largura pedida; com erro, marca o grupo e mostra a mensagem', () => {
    render(<Prova id="campo-qual" largura="metade" erro="Escolha uma opção." />);
    const grupo = screen.getByRole('radiogroup', { name: 'Qual' });
    expect(grupo).toHaveAttribute('id', 'campo-qual');
    expect(grupo).toHaveClass('cs-celula', 'cs-celula--metade', 'cs-campo--erro');
    expect(within(grupo).getByRole('alert')).toHaveTextContent('Escolha uma opção.');
  });

  it('aceita nenhuma opção marcada, para quem ainda vai escolher', () => {
    render(
      <EscolhaEmBotoes<Lado | ''> rotulo="Qual" opcoes={OPCOES} valor="" aoMudar={() => {}} />,
    );
    for (const o of screen.getAllByRole('radio')) expect(o).not.toBeChecked();
  });

  it('o que acompanha a escolha fica dentro do grupo, depois dos botões', () => {
    render(
      <Prova>
        <input aria-label="Motivo" />
      </Prova>,
    );
    const grupo = screen.getByRole('radiogroup', { name: 'Qual' });
    expect(grupo).toContainElement(screen.getByLabelText('Motivo'));
    expect(grupo.lastElementChild).toBe(screen.getByLabelText('Motivo'));
  });

  it('a CSS mostra o foco, o marcado em texto escuro sobre fundo claro e não usa dourado', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'componentes.css'), 'utf8');
    const regras = css.match(/[^{}]*\.cs-escolha[^{}]*{[^}]*}/g)?.join('\n') ?? '';
    expect(regras).toMatch(/:focus-within/);
    expect(regras).toMatch(/:has\(input:checked\)\s*{[^}]*var\(--cor-champanhe\)/);
    expect(regras).not.toMatch(/--cor-ouro/);
  });
});
