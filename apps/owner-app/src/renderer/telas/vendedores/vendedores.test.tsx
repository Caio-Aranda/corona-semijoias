// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  EstadoDaSessao,
  PedidoDeChamada,
  PonteDoCorona,
  ResultadoDeChamada,
} from '../../../shared/ponte';
import { App } from '../../App';

const entregar = vi.hoisted(() => vi.fn());
vi.mock('../../nucleo/arquivos', async (importar) => ({
  ...(await importar<typeof import('../../nucleo/arquivos')>()),
  entregarArquivo: entregar,
}));

const ID_V = '8f14e45f-ceea-4672-a1b9-3a1a0f7c4d11';
const ID_PRACA = '1b4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b22';
const ID_OUTRA_PRACA = '2c4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b33';
const ID_REF = '3d4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b44';
const ID_DOC = '4e4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b55';

type Manipulador = (p: PedidoDeChamada) => ResultadoDeChamada | Promise<ResultadoDeChamada>;

const pagina = (itens: unknown[]) => ({
  ok: true as const,
  dados: { itens, pagina: 0, tamanho: 20, total: itens.length },
});

const JOANA = {
  id: ID_V,
  version: 3,
  codigo: 12,
  nome: 'Joana Souza',
  ativo: true,
  telefone1: '(11) 99999-0000',
  pracaId: ID_PRACA,
  limiteConsignacao: '1500.00',
  comissaoPercentual: '12.50',
  estrangeiro: false,
};

function montar(manipuladores: Record<string, Manipulador> = {}) {
  const chamadas: PedidoDeChamada[] = [];
  const padrao: Record<string, Manipulador> = {
    'avisos.listar': () => ({ ok: true, dados: { avisos: [] } }),
    'cotacao.hoje': () => ({ ok: true, dados: { disponivel: false } }),
    'pracas.listar': () =>
      pagina([
        { id: ID_PRACA, version: 0, nome: 'Centro' },
        { id: ID_OUTRA_PRACA, version: 0, nome: 'Fronteira' },
      ]),
    'restricoes.listar': () => pagina([]),
    'usuarios.listar': () => pagina([]),
    'vendedores.listar': () => pagina([JOANA]),
    'vendedores.ver': () => ({ ok: true, dados: JOANA }),
    'vendedores.acesso': () => ({ ok: true, dados: { existe: false } }),
    'vendedores.loginSugerido': () => ({ ok: true, dados: { login: 'joana.souza' } }),
    'maletas.listar': () => pagina([]),
  };
  const todos = { ...padrao, ...manipuladores };
  const ponte: PonteDoCorona = {
    entrar: vi.fn(),
    trocarSenha: vi.fn(),
    sair: vi.fn(() => Promise.resolve()),
    estouLogado: vi.fn(() =>
      Promise.resolve<EstadoDaSessao>({ estado: 'dentro', usuario: { nome: 'Maria' } }),
    ),
    chamarApi: vi.fn(async (pedido: PedidoDeChamada) => {
      chamadas.push(pedido);
      const m = todos[pedido.operacao];
      return m ? m(pedido) : { ok: false as const, motivo: 'erro' as const };
    }),
    aoMudarASessao: () => () => undefined,
    aoMudarAAtualizacao: () => () => undefined,
    instalarAtualizacao: () => Promise.resolve(),
  };
  return { ponte, chamadas };
}

const ultima = (m: ReturnType<typeof montar>, op: string) =>
  m.chamadas.filter((c) => c.operacao === op).at(-1)?.parametros;

async function abrirLista(m: ReturnType<typeof montar>) {
  const u = userEvent.setup();
  render(<App ponte={m.ponte} />);
  await u.click(await screen.findByRole('button', { name: 'Representantes' }));
  await screen.findByText('Joana Souza');
  return u;
}

async function abrirFicha(m: ReturnType<typeof montar>) {
  const u = await abrirLista(m);
  await u.click(screen.getByRole('button', { name: 'Abrir cadastro' }));
  await screen.findByLabelText('Nome do representante');
  return u;
}

beforeEach(() => {
  window.location.hash = '';
  entregar.mockClear();
});

describe('Representantes: lista', () => {
  it('mostra código, nome, telefone, praça e situação', async () => {
    const m = montar();
    await abrirLista(m);
    const linha = screen.getByRole('row', { name: /Joana Souza/ });
    expect(within(linha).getByText('12')).toBeInTheDocument();
    expect(within(linha).getByText('(11) 99999-0000')).toBeInTheDocument();
    expect(await within(linha).findByText('Centro')).toBeInTheDocument();
    expect(within(linha).getByText('Ativo')).toBeInTheDocument();
  });

  it('mostra os representantes na ordem em que a API manda (pelo código), sem reordenar', async () => {
    const m = montar({
      'vendedores.listar': () =>
        pagina([
          { ...JOANA, id: ID_REF, codigo: 2, nome: 'Zilda' },
          { ...JOANA, id: ID_DOC, codigo: 10, nome: 'Ana' },
          { ...JOANA, codigo: 12 },
        ]),
    });
    await abrirLista(m);
    const nomes = screen
      .getAllByRole('row')
      .slice(1)
      .map((linha) => within(linha).getAllByRole('cell')[1]?.textContent);
    expect(nomes).toEqual(['Zilda', 'Ana', 'Joana Souza']);
  });

  it('mostra o limite de cada representante: o valor, "Sem limite" ou "Limite não definido"', async () => {
    const m = montar({
      'vendedores.listar': () =>
        pagina([
          JOANA,
          { ...JOANA, id: ID_REF, nome: 'Ana Livre', limiteConsignacao: null, semLimite: true },
          { ...JOANA, id: ID_DOC, nome: 'Bia Antiga', limiteConsignacao: null, semLimite: false },
          {
            ...JOANA,
            id: ID_PRACA,
            nome: 'Carla Zero',
            limiteConsignacao: '0.00',
            semLimite: false,
          },
        ]),
    });
    await abrirLista(m);
    expect(screen.getByRole('columnheader', { name: 'Limite de consignação' })).toBeInTheDocument();
    const celula = (nome: RegExp, texto: string) =>
      within(screen.getByRole('row', { name: nome })).getByText(texto);
    expect(celula(/Joana Souza/, 'R$ 1.500,00')).toBeInTheDocument();
    expect(celula(/Ana Livre/, 'Sem limite')).toBeInTheDocument();
    expect(celula(/Bia Antiga/, 'Limite não definido')).toBeInTheDocument();
    // Zero vale zero: nunca aparece como "Sem limite".
    expect(celula(/Carla Zero/, 'R$ 0,00')).toBeInTheDocument();
  });

  it('a situação vai à API e a praça separa a lista na tela', async () => {
    const m = montar({
      'vendedores.listar': () =>
        pagina([
          JOANA,
          { ...JOANA, id: ID_REF, nome: 'Ana da Fronteira', pracaId: ID_OUTRA_PRACA },
        ]),
    });
    const u = await abrirLista(m);
    expect(await screen.findByText('Ana da Fronteira')).toBeInTheDocument();
    await u.selectOptions(screen.getByLabelText('Situação'), 'Ativos');
    await waitFor(() =>
      expect(ultima(m, 'vendedores.listar')).toMatchObject({ situacao: 'ATIVOS' }),
    );
    await u.selectOptions(screen.getByLabelText('Praça'), 'Fronteira');
    await waitFor(() => expect(screen.queryByText('Joana Souza')).toBeNull());
    expect(screen.getByText('Ana da Fronteira')).toBeInTheDocument();
    expect(ultima(m, 'vendedores.listar')).toMatchObject({ pagina: 0, tamanho: 100 });
  });

  it('busca sem resultado tem texto próprio', async () => {
    const m = montar({ 'vendedores.listar': () => pagina([]) });
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await screen.findByText(/Ainda não há nenhum representante\./);
    await u.type(screen.getByLabelText('Buscar por nome, CPF, CNPJ, telefone ou código'), 'zzz');
    expect(
      await screen.findByText(
        'Nenhum representante encontrado. Confira o que você digitou ou limpe a busca.',
      ),
    ).toBeInTheDocument();
  });
});

describe('Representantes: ficha, aba Cadastro', () => {
  it('representante novo: só o Cadastro está liberado; salvar manda o limite em reais (sem comissão) e libera as abas', async () => {
    const m = montar({
      'vendedores.criar': (p) => ({
        ok: true,
        dados: { ...JOANA, nome: (p.parametros as { nome: string }).nome, version: 0 },
      }),
    });
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await u.click(await screen.findByRole('button', { name: 'Novo representante' }));
    expect(await screen.findByText(/Salve o cadastro do representante/)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Endereço' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'Documentos' })).toBeDisabled();
    expect(screen.getByLabelText('Nome do representante')).toHaveFocus();

    await u.type(screen.getByLabelText('Nome do representante'), 'Joana Souza');
    await u.type(screen.getByLabelText('Limite de consignação'), '1.500,00');
    await irEVoltar(u, screen.getByLabelText('Limite de consignação'));
    await u.click(screen.getByRole('button', { name: 'Salvar' }));

    // Volta para a lista com a confirmação no alto (revisão 2, §3.3).
    expect(await screen.findByText('Joana Souza foi cadastrado.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo representante' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Nome do representante')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(ultima(m, 'vendedores.criar')).toEqual({
      nome: 'Joana Souza',
      estrangeiro: false,
      limiteConsignacao: '1500.00',
      semLimite: false,
    });
    // Abrir um cadastro depois não repete a confirmação.
    await u.click(await screen.findByRole('button', { name: 'Abrir cadastro' }));
    await screen.findByLabelText('Nome do representante');
    await u.click(screen.getByRole('button', { name: /Voltar/ }));
    expect(screen.queryByText('Joana Souza foi cadastrado.')).toBeNull();
  });

  it('representante novo com acesso criado: a senha fica numa janela que só ela fecha; depois volta para a lista', async () => {
    const m = montar({
      'vendedores.criar': (p) => ({
        ok: true,
        dados: {
          ...JOANA,
          nome: (p.parametros as { nome: string }).nome,
          version: 0,
          acesso: {
            login: 'joana.souza',
            senhaTemporaria: 'Nascida2026zz',
            venceEm: '2026-12-07T15:00:00Z',
          },
        },
      }),
    });
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await u.click(await screen.findByRole('button', { name: 'Novo representante' }));
    await u.type(await screen.findByLabelText('Nome do representante'), 'Joana Souza');
    await u.type(screen.getByLabelText('Limite de consignação'), '300,00');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));

    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByTestId('senha-temporaria')).toHaveTextContent('Nascida2026zz');
    expect(within(janela).getByRole('button', { name: 'Copiar senha' })).toBeInTheDocument();
    expect(
      within(janela).getByRole('button', { name: 'Copiar mensagem para o WhatsApp' }),
    ).toBeInTheDocument();
    // Esc, clique fora e Tab não tiram a dona da janela: a senha não pode se perder.
    await u.keyboard('{Escape}');
    await u.click(janela.parentElement!);
    for (let i = 0; i < 8; i += 1) {
      await u.tab();
      expect(janela).toContainElement(document.activeElement as HTMLElement);
    }
    await u.tab({ shift: true });
    expect(janela).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByTestId('senha-temporaria')).toBeInTheDocument();

    await u.click(within(janela).getByRole('button', { name: 'Já anotei, fechar' }));
    expect(await screen.findByText('Joana Souza foi cadastrado.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo representante' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Nascida2026zz')).toBeNull();
  });

  it('o limite é obrigatório: sem valor e sem "Sem limite" o representante não é salvo', async () => {
    const m = montar();
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await u.click(await screen.findByRole('button', { name: 'Novo representante' }));
    await u.type(await screen.findByLabelText('Nome do representante'), 'Joana Souza');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(
      await screen.findByText('Informe o limite em reais ou marque "Sem limite".'),
    ).toBeInTheDocument();
    expect(m.chamadas.some((c) => c.operacao === 'vendedores.criar')).toBe(false);
  });

  it('ao salvar com erro, a tela leva até o campo com erro e dá o foco a ele', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    const m = montar();
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await u.click(await screen.findByRole('button', { name: 'Novo representante' }));
    await u.type(await screen.findByLabelText('Nome do representante'), 'Joana Souza');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText('Informe o limite em reais ou marque "Sem limite".');
    expect(rolar).toHaveBeenCalled();
    expect(rolar.mock.contexts.at(-1)).toBe(screen.getByLabelText('Limite de consignação'));
    expect(screen.getByLabelText('Limite de consignação')).toHaveFocus();
  });

  it('"Sem limite" desabilita o valor e manda semLimite, sem limite em reais', async () => {
    const m = montar({
      'vendedores.criar': (p) => ({
        ok: true,
        dados: { ...JOANA, nome: (p.parametros as { nome: string }).nome, version: 0 },
      }),
    });
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await u.click(await screen.findByRole('button', { name: 'Novo representante' }));
    await u.type(await screen.findByLabelText('Nome do representante'), 'Joana Souza');
    await u.type(screen.getByLabelText('Limite de consignação'), '300,00');
    await u.click(screen.getByLabelText('Sem limite'));
    expect(screen.getByLabelText('Limite de consignação')).toBeDisabled();
    expect(screen.getByLabelText('Limite de consignação')).toHaveValue('');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText(/foi cadastrado/);
    expect(ultima(m, 'vendedores.criar')).toEqual({
      nome: 'Joana Souza',
      estrangeiro: false,
      semLimite: true,
    });
  });

  it('o limite aparece também nas três moedas', async () => {
    const m = montar({
      'cotacao.hoje': () => ({
        ok: true,
        dados: {
          disponivel: true,
          cotacao: {
            dataCotacao: '2026-11-06',
            dolar: '5.50130000',
            guarani: '0.00089500',
            deDiaAnterior: false,
          },
        },
      }),
    });
    const u = await abrirFicha(m);
    expect(screen.getByLabelText('Limite de consignação')).toHaveValue('1.500,00');
    await u.clear(screen.getByLabelText('Limite de consignação'));
    await u.type(screen.getByLabelText('Limite de consignação'), '500');
    expect(await screen.findByText(/US\$/)).toBeInTheDocument();
  });

  it('a comissão não é mais do representante: o cadastro não tem o campo e a tela Comissão e meta cuida dela', async () => {
    const m = montar();
    await abrirFicha(m);
    expect(screen.queryByLabelText('Comissão (%)')).toBeNull();
    expect(screen.queryByLabelText(/omissão/)).toBeNull();
  });

  it('edita mandando a versão lida; erro de campo do servidor aparece no campo', async () => {
    const m = montar({
      'vendedores.editar': () => ({
        ok: false,
        motivo: 'erro',
        status: 400,
        mensagem: 'Confira os campos.',
        campos: [
          {
            campo: 'cpfCnpj',
            mensagem: 'Confira o CPF ou o CNPJ: o número não parece estar certo.',
          },
        ],
      }),
    });
    const u = await abrirFicha(m);
    await u.type(screen.getByLabelText('CPF ou CNPJ'), '123');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(
      await screen.findByText('Confira o CPF ou o CNPJ: o número não parece estar certo.'),
    ).toBeInTheDocument();
    expect(ultima(m, 'vendedores.editar')).toMatchObject({
      id: ID_V,
      version: 3,
      cpfCnpj: '123',
      limiteConsignacao: '1500.00',
      pracaId: ID_PRACA,
    });
  });

  it('"Estado" é uma lista pequena na mesma linha do RG: as siglas do Brasil ou em branco', async () => {
    const m = montar();
    const u = await abrirFicha(m);
    const rg = screen.getByLabelText('RG ou inscrição estadual');
    const estado = screen.getByLabelText('Estado do RG');
    expect(estado.tagName).toBe('SELECT');
    // Mesma linha: os dois campos moram no mesmo bloco, e o estado é o estreito.
    const linha = rg.closest('.cs-grade');
    expect(linha).not.toBeNull();
    expect(linha).toContainElement(estado);
    expect(estado.closest('.cs-campo')).toHaveClass('cs-celula--data');
    const opcoes = within(estado).getAllByRole('option');
    expect(opcoes.map((o) => o.textContent)).toEqual([
      'Não informado',
      ...'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(
        ' ',
      ),
    ]);
    expect(opcoes).toHaveLength(28);
    await u.selectOptions(estado, 'MS');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(ultima(m, 'vendedores.editar')).toMatchObject({ rgUf: 'MS' }));
  });

  it('estado do RG em branco não vai; valor antigo que não é sigla continua aparecendo como está e vai de volta igual', async () => {
    const m = montar({
      'vendedores.ver': () => ({ ok: true, dados: { ...JOANA, rgUf: '4567890' } }),
    });
    const u = await abrirFicha(m);
    const estado = screen.getByLabelText<HTMLSelectElement>('Estado do RG');
    expect(estado.value).toBe('4567890');
    expect(within(estado).getByRole('option', { name: '4567890' })).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(ultima(m, 'vendedores.editar')).toMatchObject({ rgUf: '4567890' }));
    // Trocar pela sigla tira o valor antigo da lista (ele só existe no registro que o tinha).
    await u.selectOptions(screen.getByLabelText('Estado do RG'), 'SP');
    expect(screen.queryByRole('option', { name: '4567890' })).toBeNull();
    await u.selectOptions(screen.getByLabelText('Estado do RG'), '');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(ultima(m, 'vendedores.editar')).not.toHaveProperty('rgUf'));
  });

  it('escolaridade é uma lista de escolha: grava o código e mostra o texto da loja', async () => {
    const m = montar();
    const u = await abrirFicha(m);
    const lista = screen.getByLabelText('Escolaridade');
    expect(lista.tagName).toBe('SELECT');
    expect(
      within(lista)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual([
      'Não informada',
      'Primária incompleta',
      'Primária completa',
      'Secundária incompleta',
      'Secundária completa (Bachillerato)',
      'Técnico',
      'Universitário incompleto',
      'Universitário completo',
      'Pós-graduação',
    ]);
    await u.selectOptions(lista, 'Universitário incompleto');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(ultima(m, 'vendedores.editar')).toMatchObject({
        escolaridade: 'UNIVERSITARIO_INCOMPLETO',
      }),
    );
  });

  it('escolaridade já gravada pelo código aparece com o texto da loja', async () => {
    const m = montar({
      'vendedores.ver': () => ({
        ok: true,
        dados: { ...JOANA, escolaridade: 'SECUNDARIA_COMPLETA' },
      }),
    });
    await abrirFicha(m);
    expect(screen.getByLabelText('Escolaridade')).toHaveDisplayValue(
      'Secundária completa (Bachillerato)',
    );
  });

  it('escolaridade antiga em texto livre continua na lista como opção extra, só neste cadastro', async () => {
    const m = montar({
      'vendedores.ver': () => ({ ok: true, dados: { ...JOANA, escolaridade: 'Médio completo' } }),
    });
    const u = await abrirFicha(m);
    const lista = screen.getByLabelText('Escolaridade');
    expect(lista).toHaveDisplayValue('Médio completo');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(ultima(m, 'vendedores.editar')).toMatchObject({ escolaridade: 'Médio completo' }),
    );
    await u.selectOptions(screen.getByLabelText('Escolaridade'), 'Técnico');
    expect(screen.queryByRole('option', { name: 'Médio completo' })).toBeNull();
  });

  it('em espanhol, Estado e Escolaridad saem no idioma da tela (e a lista vale nos dois idiomas)', async () => {
    const { definirIdioma } = await import('../../idioma/idioma');
    definirIdioma('es');
    try {
      const m = montar();
      const u = userEvent.setup();
      render(<App ponte={m.ponte} />);
      await u.click(await screen.findByRole('button', { name: 'Representantes' }));
      await screen.findByText('Joana Souza');
      await u.click(screen.getByRole('button', { name: 'Abrir registro' }));
      await screen.findByLabelText('Nombre del representante');
      expect(screen.getByLabelText('Estado del RG').tagName).toBe('SELECT');
      const lista = screen.getByLabelText('Escolaridad');
      expect(
        within(lista)
          .getAllByRole('option')
          .map((o) => o.textContent),
      ).toEqual([
        'No informada',
        'Primaria incompleta',
        'Primaria completa',
        'Secundaria incompleta',
        'Secundaria completa (Bachillerato)',
        'Técnico',
        'Universitario incompleto',
        'Universitario completo',
        'Posgrado',
      ]);
      await u.selectOptions(lista, 'Posgrado');
      await u.click(screen.getByRole('button', { name: 'Guardar' }));
      await waitFor(() =>
        expect(ultima(m, 'vendedores.editar')).toMatchObject({ escolaridade: 'POS_GRADUACAO' }),
      );
    } finally {
      definirIdioma('pt');
    }
  });

  it('409 de versão: diz que outra pessoa alterou e oferece Atualizar', async () => {
    const m = montar({
      'vendedores.editar': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        codigo: 'CADASTRO_ALTERADO',
        mensagem:
          'Este cadastro foi alterado por outra pessoa. Atualize a tela e faça a alteração de novo.',
      }),
    });
    const u = await abrirFicha(m);
    await u.type(screen.getByLabelText('Naturalidade'), 'Foz');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText(/alterado por outra pessoa/)).toBeInTheDocument();
    const antes = m.chamadas.filter((c) => c.operacao === 'vendedores.ver').length;
    await u.click(screen.getByRole('button', { name: 'Atualizar' }));
    await waitFor(() =>
      expect(m.chamadas.filter((c) => c.operacao === 'vendedores.ver').length).toBeGreaterThan(
        antes,
      ),
    );
  });

  it('sair com alteração não salva pergunta antes; continuar editando mantém o que foi digitado', async () => {
    const m = montar();
    const u = await abrirFicha(m);
    await u.type(screen.getByLabelText('Naturalidade'), 'Foz');
    await u.click(screen.getByRole('button', { name: 'Voltar para a lista' }));
    expect(await screen.findByText('Há alterações que não foram salvas.')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Continuar editando' }));
    expect(screen.getByLabelText('Naturalidade')).toHaveValue('Foz');
    await u.click(screen.getByRole('button', { name: 'Voltar para a lista' }));
    await u.click(screen.getByRole('button', { name: 'Sair sem salvar' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('sem alteração, voltar sai direto; o menu também pergunta quando há alteração', async () => {
    const m = montar();
    const u = await abrirFicha(m);
    await u.type(screen.getByLabelText('Naturalidade'), 'Foz');
    await u.click(screen.getByRole('button', { name: 'Clientes' }));
    expect(await screen.findByText('Há alterações que não foram salvas.')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Continuar editando' }));
    await u.clear(screen.getByLabelText('Naturalidade'));
    await u.click(screen.getByRole('button', { name: 'Voltar para a lista' }));
    expect(screen.queryByText('Há alterações que não foram salvas.')).toBeNull();
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('inativar pede confirmação e chama inativar; depois oferece reativar', async () => {
    const m = montar({
      'vendedores.inativar': () => ({ ok: true, dados: { ...JOANA, ativo: false, version: 4 } }),
    });
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('button', { name: 'Inativar representante' }));
    expect(await screen.findByText('Inativar Joana Souza?')).toBeInTheDocument();
    expect(m.chamadas.some((c) => c.operacao === 'vendedores.inativar')).toBe(false);
    const janela = screen.getByRole('dialog');
    await u.click(within(janela).getByRole('button', { name: 'Inativar representante' }));
    expect(await screen.findByText('Joana Souza foi inativado.')).toBeInTheDocument();
    expect(ultima(m, 'vendedores.inativar')).toEqual({ id: ID_V });
    expect(screen.getByRole('button', { name: 'Reativar representante' })).toBeInTheDocument();
  });

  const ACESSO_DA_JOANA = {
    existe: true,
    usuarioId: ID_REF,
    login: 'joana',
    ativo: true,
    trocaDeSenhaObrigatoria: true,
    senhaTemporariaVenceEm: '2026-12-07T15:00:00Z',
  };

  it('mostra o quadro "Acesso ao Corona Vendas": usuário, situação e até quando vale a senha temporária', async () => {
    const m = montar({ 'vendedores.acesso': () => ({ ok: true, dados: ACESSO_DA_JOANA }) });
    await abrirFicha(m);
    expect(
      await screen.findByRole('heading', { name: 'Acesso ao Corona Vendas' }),
    ).toBeInTheDocument();
    const quadro = screen.getByRole('region', { name: 'Acesso ao Corona Vendas' });
    expect(within(quadro).getByText('joana')).toBeInTheDocument();
    expect(within(quadro).getByText(/Senha temporária, vale até 07\/12\/2026/)).toBeInTheDocument();
    expect(ultima(m, 'vendedores.acesso')).toEqual({ id: ID_V });
    // Com o acesso existente, a prévia do usuário novo não aparece.
    expect(screen.queryByLabelText('Será criado o acesso: usuário')).toBeNull();
  });

  it('acesso com senha própria e inativo é dito com todas as letras', async () => {
    const m = montar({
      'vendedores.acesso': () => ({
        ok: true,
        dados: { ...ACESSO_DA_JOANA, ativo: false, trocaDeSenhaObrigatoria: false },
      }),
    });
    await abrirFicha(m);
    const quadro = await screen.findByRole('region', { name: 'Acesso ao Corona Vendas' });
    expect(
      await within(quadro).findByText(/Inativo \(a pessoa não consegue entrar\)/),
    ).toBeInTheDocument();
    expect(within(quadro).getByText(/já criou a senha dela/)).toBeInTheDocument();
  });

  it('"Nova senha temporária" pede confirmação, mostra a senha uma vez e copia a mensagem do WhatsApp', async () => {
    const m = montar({
      'vendedores.acesso': () => ({ ok: true, dados: ACESSO_DA_JOANA }),
      'usuarios.redefinirSenha': () => ({
        ok: true,
        dados: {
          id: ID_REF,
          nome: 'Joana Souza',
          login: 'joana',
          perfil: 'VENDEDOR',
          senhaTemporaria: 'Segredo2026ab',
          senhaTemporariaVenceEm: '2026-12-08T15:00:00Z',
        },
      }),
    });
    const copiar = vi.fn<(texto: string) => Promise<boolean>>(() => Promise.resolve(true));
    m.ponte.copiarTexto = copiar;
    const u = await abrirFicha(m);
    const quadro = await screen.findByRole('region', { name: 'Acesso ao Corona Vendas' });
    await u.click(await within(quadro).findByRole('button', { name: 'Nova senha temporária' }));
    expect(
      await screen.findByText('Criar nova senha temporária para Joana Souza?'),
    ).toBeInTheDocument();
    expect(m.chamadas.some((c) => c.operacao === 'usuarios.redefinirSenha')).toBe(false);
    await u.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Criar senha temporária' }),
    );

    expect(await screen.findByTestId('senha-temporaria')).toHaveTextContent('Segredo2026ab');
    expect(ultima(m, 'usuarios.redefinirSenha')).toEqual({ id: ID_REF });
    expect(screen.getByText('Usuário: joana')).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Copiar senha' }));
    expect(copiar).toHaveBeenLastCalledWith('Segredo2026ab');
    await u.click(screen.getByRole('button', { name: 'Copiar mensagem para o WhatsApp' }));
    const mensagem = copiar.mock.lastCall?.[0] ?? '';
    expect(mensagem).toContain('Oi, Joana!');
    expect(mensagem).toContain('Usuário: joana');
    expect(mensagem).toContain('Senha temporária: Segredo2026ab');
    expect(mensagem).toContain('o programa pede para você criar a sua senha');
    expect(mensagem).not.toContain('http');

    await u.click(screen.getByRole('button', { name: 'Já anotei, fechar' }));
    expect(screen.queryByTestId('senha-temporaria')).toBeNull();
  });

  it('sem acesso e sem documento: avisa o que falta e o botão leva ao campo', async () => {
    const m = montar();
    const u = await abrirFicha(m);
    const quadro = await screen.findByRole('region', { name: 'Acesso ao Corona Vendas' });
    expect(
      await within(quadro).findByText(
        'Para criar o acesso ao Corona Vendas, complete o telefone e o documento.',
      ),
    ).toBeInTheDocument();
    // O mesmo aviso aparece dentro do formulário, junto do botão para os campos.
    const botoes = screen.getAllByRole('button', { name: 'Ir para os campos' });
    expect(botoes).toHaveLength(2);
    await u.click(botoes[0]!);
    await waitFor(() => expect(screen.getByLabelText('RG ou inscrição estadual')).toHaveFocus());
  });

  it('completando telefone e documento aparece o usuário que será criado; a dona pode mudar e ele vai no pedido', async () => {
    const m = montar({
      'vendedores.editar': (p) => ({
        ok: true,
        dados: {
          ...JOANA,
          ...(p.parametros as object),
          version: 4,
          acesso: {
            login: 'joana.s',
            senhaTemporaria: 'Nascida2026zz',
            venceEm: '2026-12-07T15:00:00Z',
          },
        },
      }),
    });
    const u = await abrirFicha(m);
    await u.type(screen.getByLabelText('RG ou inscrição estadual'), '1234567');
    const campo = await screen.findByLabelText('Será criado o acesso: usuário');
    await waitFor(() => expect(campo).toHaveValue('joana.souza'));
    expect(ultima(m, 'vendedores.loginSugerido')).toEqual({ nome: 'Joana Souza' });
    await u.clear(campo);
    await u.type(campo, 'joana.s');
    await u.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByTestId('senha-temporaria')).toHaveTextContent('Nascida2026zz');
    expect(ultima(m, 'vendedores.editar')).toMatchObject({
      id: ID_V,
      rgIe: '1234567',
      loginDoAcesso: 'joana.s',
    });
    expect(screen.getByText('Usuário: joana.s')).toBeInTheDocument();
    // A senha não fica na ficha: depois de fechar, sai da tela.
    await u.click(screen.getByRole('button', { name: 'Já anotei, fechar' }));
    expect(screen.queryByText('Nascida2026zz')).toBeNull();
  });

  it('o cadastro sem telefone e documento é salvo sem login e sem senha', async () => {
    const m = montar({
      'vendedores.criar': (p) => ({
        ok: true,
        dados: {
          ...JOANA,
          nome: (p.parametros as { nome: string }).nome,
          telefone1: null,
          version: 0,
        },
      }),
    });
    const u = userEvent.setup();
    render(<App ponte={m.ponte} />);
    await u.click(await screen.findByRole('button', { name: 'Representantes' }));
    await u.click(await screen.findByRole('button', { name: 'Novo representante' }));
    await u.type(await screen.findByLabelText('Nome do representante'), 'Maletas listas');
    await u.type(screen.getByLabelText('Limite de consignação'), '100,00');
    expect(
      screen.getByText('Para criar o acesso ao Corona Vendas, complete o telefone e o documento.'),
    ).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText(/foi cadastrado/);
    expect(ultima(m, 'vendedores.criar')).not.toHaveProperty('loginDoAcesso');
    expect(screen.queryByTestId('senha-temporaria')).toBeNull();
  });
});

describe('Representantes: outras abas', () => {
  it('Endereço busca a aba e grava só ela, com a versão lida (aba nova = 0)', async () => {
    const m = montar({
      'vendedores.aba.ver': () => ({
        ok: true,
        dados: { cidade: 'Foz', valorResidencia: '800.00', version: 0 },
      }),
      'vendedores.aba.gravar': () => ({ ok: true, dados: { cidade: 'Foz', version: 1 } }),
    });
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('tab', { name: 'Endereço' }));
    expect(await screen.findByLabelText('Cidade')).toHaveValue('Foz');
    expect(ultima(m, 'vendedores.aba.ver')).toEqual({ id: ID_V, aba: 'endereco' });
    expect(screen.getByLabelText('Valor da moradia')).toHaveValue('800,00');
    await irEVoltar(u, screen.getByLabelText('Valor da moradia'));
    await u.type(screen.getByLabelText('Rua'), 'Rua das Flores');
    await u.click(
      within(screen.getByRole('tabpanel', { name: /Endereço/ })).getByRole('button', {
        name: 'Salvar',
      }),
    );
    expect(await screen.findByText('Os dados desta aba foram salvos.')).toBeInTheDocument();
    expect(ultima(m, 'vendedores.aba.gravar')).toEqual({
      id: ID_V,
      aba: 'endereco',
      logradouro: 'Rua das Flores',
      cidade: 'Foz',
      valorResidencia: '800.00',
      version: 0,
    });
  });

  it('a aba com alteração não salva fica marcada e continua com o que foi digitado ao trocar de aba', async () => {
    const m = montar({
      'vendedores.aba.ver': () => ({ ok: true, dados: { version: 0 } }),
    });
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('tab', { name: 'Trabalho' }));
    await u.type(await screen.findByLabelText('Empresa'), 'Loja do Centro');
    expect(screen.getByRole('tab', { name: /Trabalho/ })).toHaveTextContent('•');
    await u.click(screen.getByRole('tab', { name: 'Cadastro' }));
    await u.click(screen.getByRole('tab', { name: /Trabalho/ }));
    expect(screen.getByLabelText('Empresa')).toHaveValue('Loja do Centro');
  });

  it('Observações é um texto livre da própria aba', async () => {
    const m = montar({
      'vendedores.aba.ver': () => ({
        ok: true,
        dados: { texto: 'Prefere visitas à tarde.', version: 2 },
      }),
    });
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('tab', { name: 'Observações' }));
    expect(await screen.findByLabelText('Observações sobre o representante')).toHaveValue(
      'Prefere visitas à tarde.',
    );
  });

  it('Referências: lista, cria e exclui com confirmação', async () => {
    let itens = [
      { id: ID_REF, version: 1, nome: 'Maria Lima', parentesco: 'Vizinha', telefone: '111' },
    ];
    const m = montar({
      'vendedores.referencias.listar': () => ({ ok: true, dados: itens }),
      'vendedores.referencias.criar': (p) => {
        const novo = {
          id: ID_DOC,
          version: 0,
          ...(p.parametros as object),
        } as (typeof itens)[number];
        itens = [...itens, novo];
        return { ok: true, dados: novo };
      },
      'vendedores.referencias.excluir': () => {
        itens = [];
        return { ok: true, dados: null };
      },
    });
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('tab', { name: 'Referências' }));
    expect(await screen.findByText('Maria Lima')).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Nova referência' }));
    await u.type(screen.getByLabelText('Nome da pessoa'), 'Pedro Alves');
    await u.click(screen.getByRole('button', { name: 'Salvar referência' }));
    expect(await screen.findByText('A referência foi salva.')).toBeInTheDocument();
    expect(ultima(m, 'vendedores.referencias.criar')).toEqual({ id: ID_V, nome: 'Pedro Alves' });
    expect(await screen.findByText('Pedro Alves')).toBeInTheDocument();

    await u.click(screen.getAllByRole('button', { name: 'Excluir referência' })[0]!);
    expect(await screen.findByText('Excluir a referência Maria Lima?')).toBeInTheDocument();
    await u.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir referência' }),
    );
    expect(await screen.findByText('A referência foi excluída.')).toBeInTheDocument();
    expect(ultima(m, 'vendedores.referencias.excluir')).toEqual({ id: ID_V, referenciaId: ID_REF });
  });

  it('Referências: nome é obrigatório e fica no campo', async () => {
    const m = montar({ 'vendedores.referencias.listar': () => ({ ok: true, dados: [] }) });
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('tab', { name: 'Referências' }));
    await u.click(await screen.findByRole('button', { name: 'Nova referência' }));
    await u.click(screen.getByRole('button', { name: 'Salvar referência' }));
    expect(await screen.findByText('Preencha este campo.')).toBeInTheDocument();
    expect(m.chamadas.some((c) => c.operacao === 'vendedores.referencias.criar')).toBe(false);
  });
});

describe('Representantes: documentos', () => {
  const doc = {
    id: ID_DOC,
    version: 0,
    descricao: 'RG',
    nomeOriginal: 'rg.pdf',
    tipoConteudo: 'application/pdf',
    tamanhoBytes: 2048,
    enviadoEm: '2026-11-09T15:00:00Z',
  };

  async function abrirDocumentos(m: ReturnType<typeof montar>) {
    const u = await abrirFicha(m);
    await u.click(screen.getByRole('tab', { name: 'Documentos' }));
    return u;
  }

  it('lista com nome, tamanho e data do Brasil', async () => {
    const m = montar({ 'vendedores.documentos.listar': () => ({ ok: true, dados: [doc] }) });
    await abrirDocumentos(m);
    const linha = await screen.findByRole('row', { name: /rg\.pdf/ });
    expect(within(linha).getByText('2 KB')).toBeInTheDocument();
    expect(within(linha).getByText('09/11/2026')).toBeInTheDocument();
  });

  it('recusa tipo errado e arquivo grande demais, com o texto do glossário e sem chamar a API', async () => {
    const m = montar({ 'vendedores.documentos.listar': () => ({ ok: true, dados: [] }) });
    const u = await abrirDocumentos(m);
    const campo = await screen.findByLabelText('Arquivo');
    fireEvent.change(campo, { target: { files: [new File(['x'], 'virus.exe')] } });
    await u.click(screen.getByRole('button', { name: 'Enviar documento' }));
    expect(
      await screen.findByText(/Este tipo de arquivo não pode ser enviado\. Envie uma foto/),
    ).toBeInTheDocument();

    const grande = new File(['x'], 'foto.png');
    Object.defineProperty(grande, 'size', { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(campo, { target: { files: [grande] } });
    await u.click(screen.getByRole('button', { name: 'Enviar documento' }));
    expect(await screen.findByText(/Este arquivo é grande demais/)).toBeInTheDocument();

    fireEvent.change(campo, { target: { files: [new File([], 'vazio.pdf')] } });
    await u.click(screen.getByRole('button', { name: 'Enviar documento' }));
    expect(await screen.findByText('Este arquivo está vazio. Escolha outro.')).toBeInTheDocument();
    expect(m.chamadas.some((c) => c.operacao === 'vendedores.documentos.enviar')).toBe(false);
  });

  it('exige escolher o arquivo', async () => {
    const m = montar({ 'vendedores.documentos.listar': () => ({ ok: true, dados: [] }) });
    const u = await abrirDocumentos(m);
    await u.click(await screen.findByRole('button', { name: 'Enviar documento' }));
    expect(await screen.findByText('Escolha o arquivo que será enviado.')).toBeInTheDocument();
  });

  it('envia o arquivo como bytes, nunca como texto', async () => {
    const m = montar({
      'vendedores.documentos.listar': () => ({ ok: true, dados: [] }),
      'vendedores.documentos.enviar': () => ({ ok: true, dados: doc }),
    });
    const u = await abrirDocumentos(m);
    await u.type(await screen.findByLabelText('O que é este documento'), 'RG');
    await u.upload(
      screen.getByLabelText('Arquivo'),
      new File([new Uint8Array([1, 2, 3])], 'rg.pdf'),
    );
    await u.click(screen.getByRole('button', { name: 'Enviar documento' }));
    expect(await screen.findByText('O documento foi enviado.')).toBeInTheDocument();
    const pedido = ultima(m, 'vendedores.documentos.enviar') as {
      id: string;
      descricao: string;
      arquivo: { nome: string; bytes: Uint8Array };
    };
    expect(pedido.id).toBe(ID_V);
    expect(pedido.descricao).toBe('RG');
    expect(pedido.arquivo.nome).toBe('rg.pdf');
    expect(pedido.arquivo.bytes).toBeInstanceOf(Uint8Array);
    expect([...pedido.arquivo.bytes]).toEqual([1, 2, 3]);
  });

  it('baixa entregando o arquivo recebido; excluir pede confirmação', async () => {
    const bytes = new Uint8Array([9, 9]);
    const m = montar({
      'vendedores.documentos.listar': () => ({ ok: true, dados: [doc] }),
      'vendedores.documentos.baixar': () => ({
        ok: true,
        dados: { nome: 'rg.pdf', tipo: 'application/pdf', bytes },
      }),
      'vendedores.documentos.excluir': () => ({ ok: true, dados: null }),
    });
    const u = await abrirDocumentos(m);
    await u.click(await screen.findByRole('button', { name: 'Baixar' }));
    await waitFor(() => expect(entregar).toHaveBeenCalledWith('rg.pdf', 'application/pdf', bytes));
    expect(ultima(m, 'vendedores.documentos.baixar')).toEqual({ id: ID_V, documentoId: ID_DOC });

    await u.click(screen.getByRole('button', { name: 'Excluir documento' }));
    expect(await screen.findByText('Excluir RG?')).toBeInTheDocument();
    expect(m.chamadas.some((c) => c.operacao === 'vendedores.documentos.excluir')).toBe(false);
    await u.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir documento' }),
    );
    expect(await screen.findByText('O documento foi excluído.')).toBeInTheDocument();
  });

  it('recusa do servidor (tipo pelo conteúdo) aparece com o texto dele', async () => {
    const m = montar({
      'vendedores.documentos.listar': () => ({ ok: true, dados: [] }),
      'vendedores.documentos.enviar': () => ({
        ok: false,
        motivo: 'erro',
        status: 400,
        mensagem: 'Este tipo de arquivo não pode ser enviado.',
      }),
    });
    const u = await abrirDocumentos(m);
    await u.upload(await screen.findByLabelText('Arquivo'), new File(['x'], 'rg.pdf'));
    await u.click(screen.getByRole('button', { name: 'Enviar documento' }));
    expect(
      await screen.findByText('Este tipo de arquivo não pode ser enviado.'),
    ).toBeInTheDocument();
  });
});

describe('Representantes: maletas em aberto na ficha (issue 406)', () => {
  const maleta = (
    id: string,
    codigo: string,
    status: string,
    extra: Record<string, unknown> = {},
  ) => ({
    id,
    codigo,
    version: 1,
    vendedorId: ID_V,
    vendedorNome: 'Joana Souza',
    semanaId: ID_PRACA,
    pracaId: ID_PRACA,
    semanaNumero: 12,
    pracaNome: 'Centro',
    tipo: 'NOVA',
    status,
    totalPecas: 3,
    totalValor: '210.00',
    criadaEm: '2026-11-09T12:00:00Z',
    enviadaEm: '2026-11-10T12:00:00Z',
    itens: [],
    ...extra,
  });
  const ID_M1 = '5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b01';
  const ID_M2 = '5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b02';
  const MALETAS = [
    maleta(ID_M1, '0007', 'ENVIADA'),
    maleta(ID_M2, '0009', 'EM_ACERTO', { tipo: 'REPOSICAO', semanaNumero: 13 }),
    maleta('5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b03', '0003', 'ACERTADA'),
    maleta('5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b04', '0004', 'FECHADA'),
    maleta('5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b05', '0005', 'CANCELADA'),
    maleta('5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b06', '0006', 'RASCUNHO', { enviadaEm: null }),
  ];
  const NOTA = {
    loja: 'Corona Semijoias',
    codigo: '0007',
    numero: 'S12-V12-1',
    vendedor: { nome: 'Joana Souza' },
    praca: 'Centro',
    semana: { numero: 12 },
    tipo: 'NOVA',
    enviadaEm: '2026-11-10T12:00:00Z',
    itens: [
      {
        codigo: '0012',
        nome: 'Anel Solitário',
        quantidade: 3,
        precoRemessa: '70.00',
        subtotal: '210.00',
      },
    ],
    totalPecas: 3,
    totalValor: '210.00',
  };

  it('lista só as maletas enviadas e ainda não acertadas, com código, semana, tipo, peças e valor', async () => {
    const m = montar({ 'maletas.listar': () => pagina(MALETAS) });
    await abrirFicha(m);
    const bloco = await screen.findByRole('table', {
      name: 'Maletas enviadas a este representante e ainda não acertadas',
    });
    expect(ultima(m, 'maletas.listar')).toMatchObject({ vendedorId: ID_V });
    const linhas = within(bloco).getAllByRole('row').slice(1);
    expect(linhas).toHaveLength(2);
    expect(within(linhas[0]!).getByText('0007')).toBeInTheDocument();
    expect(within(linhas[1]!).getByText('0009')).toBeInTheDocument();
    expect(within(linhas[1]!).getByText('13')).toBeInTheDocument();
    for (const fora of ['0003', '0004', '0005', '0006']) {
      expect(within(bloco).queryByText(fora)).toBeNull();
    }
    expect(
      within(bloco).getAllByRole('button', { name: 'Imprimir nota: Joana Souza' }),
    ).toHaveLength(2);
  });

  it('"Imprimir nota" manda a nota para a janela de impressão, sem gerar arquivo', async () => {
    const m = montar({
      'maletas.listar': () => pagina(MALETAS),
      'maletas.nota': () => ({ ok: true, dados: NOTA }),
    });
    const imprimirFolha = vi.fn<(html: string) => Promise<'impresso'>>(() =>
      Promise.resolve('impresso'),
    );
    m.ponte.imprimirFolha = imprimirFolha;
    const u = await abrirFicha(m);
    const bloco = await screen.findByRole('table', {
      name: 'Maletas enviadas a este representante e ainda não acertadas',
    });
    await u.click(within(bloco).getAllByRole('button', { name: 'Imprimir nota: Joana Souza' })[0]!);
    await waitFor(() => expect(imprimirFolha).toHaveBeenCalledTimes(1));
    expect(ultima(m, 'maletas.nota')).toEqual({ id: ID_M1 });
    expect(imprimirFolha.mock.calls[0]![0]).toContain('Anel Solitário');
    expect(entregar).not.toHaveBeenCalled();
  });

  it('"Abrir" leva à ficha da maleta', async () => {
    const m = montar({
      'maletas.listar': () => pagina(MALETAS),
      'maletas.ver': () => ({ ok: true, dados: MALETAS[0] }),
      'maletas.saldo': () => ({ ok: true, dados: { itens: [], movimentos: [] } }),
    });
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: 'Abrir a maleta 0007' }));
    await waitFor(() => expect(ultima(m, 'maletas.ver')).toEqual({ id: ID_M1 }));
  });

  it('sem maleta em aberto, diz que elas aparecem ali até o acerto', async () => {
    const m = montar({ 'maletas.listar': () => pagina([MALETAS[2]]) });
    await abrirFicha(m);
    expect(
      await screen.findByText(
        'Este representante não tem maleta em aberto. As maletas enviadas aparecem aqui até o acerto.',
      ),
    ).toBeInTheDocument();
  });
});

/** Sai do campo, volta e sai de novo (a máscara de dinheiro aparece ao sair): o que se envia não pode mudar. */
async function irEVoltar(u: ReturnType<typeof userEvent.setup>, campo: HTMLElement): Promise<void> {
  await u.tab();
  await u.click(campo);
  await u.tab();
}
