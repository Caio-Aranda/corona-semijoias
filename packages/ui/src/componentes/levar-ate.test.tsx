import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Aviso } from './Aviso';
import { CaixaDeMarcar } from './CaixaDeMarcar';
import { Campo } from './Campo';
import { useLevarAteOPrimeiroCampoComErro } from './levar-ate';

// O jsdom não implementa scrollIntoView: cada teste põe um espião no lugar.
const rolar = vi.fn();

function reducaoDeMovimento(ligada: boolean) {
  window.matchMedia = ((consulta: string) => ({
    matches: ligada && consulta.includes('prefers-reduced-motion'),
    media: consulta,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  rolar.mockReset();
  Element.prototype.scrollIntoView = rolar;
  reducaoDeMovimento(false);
});

function Salvar({ tipo }: { tipo: 'sucesso' | 'erro' }) {
  const [feito, setFeito] = useState(false);
  return (
    <div>
      <button onClick={() => setFeito(true)}>Salvar</button>
      {feito ? <Aviso tipo={tipo}>Fue registrado.</Aviso> : null}
    </div>
  );
}

describe('Aviso: levar a pessoa até a mensagem', () => {
  it.each(['sucesso', 'erro'] as const)(
    'rola até o aviso de %s que aparece depois de uma ação e dá o foco a ele',
    async (tipo) => {
      render(<Salvar tipo={tipo} />);
      expect(rolar).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
      const aviso = screen.getByRole(tipo === 'erro' ? 'alert' : 'status');
      expect(rolar).toHaveBeenCalledTimes(1);
      expect(rolar.mock.contexts[0]).toBe(aviso);
      expect(aviso).toHaveFocus();
    },
  );

  it('não rola nem toma o foco quando o aviso é fixo da tela (rolar={false})', () => {
    render(
      <Aviso tipo="sucesso" rolar={false}>
        Tudo certo.
      </Aviso>,
    );
    expect(rolar).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).not.toHaveFocus();
  });

  it('não rola em aviso de informação nem de atenção, que são avisos da própria tela', () => {
    render(
      <>
        <Aviso tipo="informacao">Sem internet.</Aviso>
        <Aviso tipo="atencao">Confira a lista.</Aviso>
      </>,
    );
    expect(rolar).not.toHaveBeenCalled();
  });

  it('rola outra vez quando o texto do aviso muda', () => {
    const { rerender } = render(<Aviso tipo="erro">Primeiro erro.</Aviso>);
    expect(rolar).toHaveBeenCalledTimes(1);
    rerender(<Aviso tipo="erro">Primeiro erro.</Aviso>);
    expect(rolar).toHaveBeenCalledTimes(1);
    rerender(<Aviso tipo="erro">Outro erro.</Aviso>);
    expect(rolar).toHaveBeenCalledTimes(2);
  });

  it('com "reduzir movimento" ligado, rola sem animação', () => {
    reducaoDeMovimento(true);
    render(<Aviso tipo="sucesso">Fue registrado.</Aviso>);
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
  });

  it('sem "reduzir movimento", rola com suavidade', () => {
    render(<Aviso tipo="sucesso">Fue registrado.</Aviso>);
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
  });

  it('rola, mas não tira o foco do campo em que a pessoa está digitando', async () => {
    function Tela() {
      const [erro, setErro] = useState(false);
      return (
        <div>
          <label>
            Busca
            <input onChange={() => setErro(true)} />
          </label>
          {erro ? <Aviso tipo="erro">Não deu para buscar.</Aviso> : null}
        </div>
      );
    }
    render(<Tela />);
    const campo = screen.getByLabelText('Busca');
    await userEvent.type(campo, 'a');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(campo).toHaveFocus();
    expect(screen.getByRole('alert')).not.toHaveFocus();
  });
});

describe('Aviso atrás de uma janela aberta', () => {
  it('não rola nem toma o foco da janela (a janela é quem tem a atenção)', () => {
    render(
      <div>
        <div role="dialog" aria-modal="true">
          <button>Já anotei, fechar</button>
        </div>
        <Aviso tipo="sucesso">Joana foi cadastrada.</Aviso>
      </div>,
    );
    screen.getByRole('button', { name: 'Já anotei, fechar' }).focus();
    expect(rolar).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Já anotei, fechar' })).toHaveFocus();
  });
});

describe('Campo: levar até o primeiro campo com erro', () => {
  function Formulario() {
    const [tentou, setTentou] = useState(false);
    return (
      <form onSubmit={(e) => e.preventDefault()}>
        <Campo rotulo="Nome" {...(tentou ? { erro: 'Escreva o nome.' } : {})} />
        <Campo rotulo="Telefone" {...(tentou ? { erro: 'Escreva o telefone.' } : {})} />
        <button type="button" onClick={() => setTentou(true)}>
          Salvar
        </button>
      </form>
    );
  }

  it('rola e dá o foco só ao primeiro campo com erro', async () => {
    render(<Formulario />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(rolar).toHaveBeenCalledTimes(1);
    expect(rolar.mock.contexts[0]).toBe(screen.getByLabelText('Nome'));
    expect(screen.getByLabelText('Nome')).toHaveFocus();
  });

  it('põe o campo no meio da tela, para o rótulo e a mensagem acima dele também ficarem à vista', async () => {
    render(<Formulario />);
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
  });

  it('erro no próprio campo em que a pessoa digita: rola só o necessário, sem pular para o meio', async () => {
    function Tela() {
      const [erro, setErro] = useState(false);
      return (
        <Campo
          rotulo="Quantidade"
          onChange={() => setErro(true)}
          {...(erro ? { erro: 'Escreva um número.' } : {})}
        />
      );
    }
    render(<Tela />);
    await userEvent.type(screen.getByLabelText('Quantidade'), 'x');
    expect(screen.getByLabelText('Quantidade')).toHaveFocus();
    expect(rolar).toHaveBeenCalledWith(expect.objectContaining({ block: 'nearest' }));
    expect(rolar).not.toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
  });

  it('não rola quando o campo não tem erro', () => {
    render(<Campo rotulo="Nome" />);
    expect(rolar).not.toHaveBeenCalled();
  });

  it('não toma o foco de outro campo em que a pessoa está digitando', async () => {
    function Tela() {
      const [erro, setErro] = useState(false);
      return (
        <div>
          <Campo rotulo="Nome" {...(erro ? { erro: 'Escreva o nome.' } : {})} />
          <Campo rotulo="Outro" onChange={() => setErro(true)} />
        </div>
      );
    }
    render(<Tela />);
    await userEvent.type(screen.getByLabelText('Outro'), 'x');
    expect(screen.getByLabelText('Outro')).toHaveFocus();
    expect(rolar).not.toHaveBeenCalled();
  });
});

describe('Salvar com Enter dentro de um campo', () => {
  function Formulario({ validarAoDigitar = false }: { validarAoDigitar?: boolean }) {
    const [nome, setNome] = useState('');
    const [tentou, setTentou] = useState(false);
    const [obs, setObs] = useState('');
    // Validação na hora: observação grande pede o telefone (erro em outro campo, sem envio).
    const telefoneComErro = validarAoDigitar && obs.length > 3;
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTentou(true);
        }}
      >
        <Campo
          rotulo="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          {...(tentou && !nome ? { erro: 'Escreva o nome.' } : {})}
        />
        <Campo rotulo="Observação" value={obs} onChange={(e) => setObs(e.target.value)} />
        <Campo rotulo="Telefone" {...(telefoneComErro ? { erro: 'Escreva o telefone.' } : {})} />
        <button type="submit">Guardar</button>
      </form>
    );
  }

  it('o foco vai ao primeiro campo com erro, igual ao clique em Guardar', async () => {
    render(<Formulario />);
    await userEvent.type(screen.getByLabelText('Telefone'), '99{Enter}');
    expect(screen.getByText('Escreva o nome.')).toBeInTheDocument();
    expect(rolar.mock.contexts.at(-1)).toBe(screen.getByLabelText('Nome'));
    expect(screen.getByLabelText('Nome')).toHaveFocus();
  });

  it('erro que aparece enquanto a pessoa digita (sem enviar) não tira o foco dela', async () => {
    render(<Formulario validarAoDigitar />);
    // Um envio antes: o que vale é o que acontece depois dele, digitando.
    await userEvent.type(screen.getByLabelText('Nome'), 'Ana{Enter}');
    await userEvent.type(screen.getByLabelText('Telefone'), '9');
    rolar.mockReset();
    await userEvent.type(screen.getByLabelText('Observação'), 'abcd');
    expect(screen.getByText('Escreva o telefone.')).toBeInTheDocument();
    expect(screen.getByLabelText('Observação')).toHaveFocus();
    expect(rolar).not.toHaveBeenCalled();
  });

  it('Enter no leitor de código não leva a um erro de outro formulário da tela', async () => {
    function Tela() {
      const [lidos, setLidos] = useState(0);
      return (
        <div>
          <form>
            <Campo rotulo="Nome" {...(lidos > 0 ? { erro: 'Escreva o nome.' } : {})} />
          </form>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLidos((n) => n + 1);
            }}
          >
            <Campo rotulo="Código da peça" />
            <button type="submit">Ler</button>
          </form>
        </div>
      );
    }
    render(<Tela />);
    await userEvent.type(screen.getByLabelText('Código da peça'), '123{Enter}');
    expect(screen.getByText('Escreva o nome.')).toBeInTheDocument();
    expect(screen.getByLabelText('Código da peça')).toHaveFocus();
  });

  it('Enter num campo de uma janela aberta não leva a um campo atrás dela', async () => {
    function Tela() {
      const [tentou, setTentou] = useState(false);
      return (
        <div>
          <Campo rotulo="Nome" {...(tentou ? { erro: 'Escreva o nome.' } : {})} />
          <div role="dialog" aria-modal="true">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setTentou(true);
              }}
            >
              <Campo rotulo="Motivo" />
              <button type="submit">Confirmar</button>
            </form>
          </div>
        </div>
      );
    }
    render(<Tela />);
    await userEvent.type(screen.getByLabelText('Motivo'), 'x{Enter}');
    expect(screen.getByText('Escreva o nome.')).toBeInTheDocument();
    expect(screen.getByLabelText('Motivo')).toHaveFocus();
    expect(rolar).not.toHaveBeenCalled();
  });
});

describe('useLevarAteOPrimeiroCampoComErro (formulário com lista de escolher)', () => {
  function Formulario() {
    const [tentativas, setTentativas] = useState(0);
    useLevarAteOPrimeiroCampoComErro([tentativas]);
    return (
      <form>
        <div className={tentativas > 0 ? 'cs-campo cs-campo--erro' : 'cs-campo'}>
          <label htmlFor="praca">Praça</label>
          <select id="praca">
            <option value="">-</option>
          </select>
        </div>
        <Campo rotulo="Nome" {...(tentativas > 0 ? { erro: 'Escreva o nome.' } : {})} />
        <button type="button" onClick={() => setTentativas((n) => n + 1)}>
          Salvar
        </button>
      </form>
    );
  }

  it('leva até a lista com erro quando ela vem antes dos campos de texto, uma vez só', async () => {
    render(<Formulario />);
    expect(rolar).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(rolar).toHaveBeenCalledTimes(1);
    expect(rolar.mock.contexts[0]).toBe(screen.getByLabelText('Praça'));
    expect(screen.getByLabelText('Praça')).toHaveFocus();
  });
});

describe('CaixaDeMarcar', () => {
  it('clicar no texto marca a caixa (o texto é o rótulo dela)', async () => {
    const aoMudar = vi.fn();
    render(<CaixaDeMarcar rotulo="É estrangeiro" marcada={false} aoMudar={aoMudar} />);
    await userEvent.click(screen.getByText('É estrangeiro'));
    expect(aoMudar).toHaveBeenCalledWith(true);
  });

  it('a caixa e o texto ficam no mesmo rótulo, lado a lado', () => {
    render(<CaixaDeMarcar rotulo="Sem limite" marcada aoMudar={vi.fn()} />);
    const caixa = screen.getByRole('checkbox', { name: 'Sem limite' });
    expect(caixa).toBeChecked();
    const rotulo = caixa.closest('label');
    expect(rotulo).toHaveClass('cs-marcar');
    expect(rotulo).toHaveTextContent('Sem limite');
  });

  it('repassa id, foco inicial e desligada', () => {
    render(
      <CaixaDeMarcar id="x" rotulo="Mostrar" marcada={false} aoMudar={vi.fn()} desabilitada />,
    );
    expect(screen.getByRole('checkbox', { name: 'Mostrar' })).toHaveAttribute('id', 'x');
    expect(screen.getByRole('checkbox', { name: 'Mostrar' })).toBeDisabled();
  });
});
