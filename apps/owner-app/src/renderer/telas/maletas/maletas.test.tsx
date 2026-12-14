// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  EstadoDaSessao,
  PedidoDeChamada,
  PonteDoCorona,
  ResultadoDeChamada,
} from '../../../shared/ponte';
import { App } from '../../App';
import { esquecerImagens } from '../../componentes/ImagemDoProduto';
import { hojeEmBrasilia } from '../../nucleo/datas';

const ID_VEND = '8f14e45f-ceea-4672-a1b9-3a1a0f7c4d11';
const ID_SEMANA = '9a14e45f-ceea-4672-a1b9-3a1a0f7c4d99';
const ID_PRACA = '1b4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b22';
const ID_ANEL = '2c4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b33';
const ID_BRINCO = '3d4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b44';
const ID_DESATIVADO = '4e5e28ba-2fa1-41d3-b9a5-2c3a9a8f6b55';
const ID_RASCUNHO = '5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b66';
const HASH = 'a'.repeat(64);

type Manipulador = (p: PedidoDeChamada) => ResultadoDeChamada | Promise<ResultadoDeChamada>;

const pagina = (itens: unknown[]) => ({
  ok: true as const,
  dados: { itens, pagina: 0, tamanho: 20, total: itens.length },
});

const produto = (extra: Record<string, unknown>) => ({
  version: 1,
  referencia: 'R',
  categoriaId: ID_PRACA,
  precoVenda: 70,
  precoCusto: 10,
  estoqueMinimo: 0,
  estoqueAtual: 5,
  ativo: true,
  fotoPrincipal: { hash: HASH },
  ...extra,
});
const ANEL = produto({
  id: ID_ANEL,
  nome: 'Anel Solitário',
  codigos: [{ id: ID_ANEL, codigo: '0012', tipo: 'LOJA', principal: true, ativo: true }],
});
const BRINCO = produto({
  id: ID_BRINCO,
  nome: 'Brinco de Argola',
  precoVenda: 30,
  estoqueAtual: 1,
  fotoPrincipal: null,
  codigos: [{ id: ID_BRINCO, codigo: 'B-7', tipo: 'FORNECEDOR', principal: true, ativo: true }],
});
const DESATIVADO = produto({
  id: ID_DESATIVADO,
  nome: 'Colar Antigo',
  ativo: false,
  codigos: [{ id: ID_DESATIVADO, codigo: 'C-1', tipo: 'LOJA', principal: true, ativo: true }],
});
const SEM_ESTOQUE = produto({
  id: ID_DESATIVADO,
  nome: 'Pulseira Fina',
  estoqueAtual: 0,
  codigos: [{ id: ID_DESATIVADO, codigo: 'P-0', tipo: 'LOJA', principal: true, ativo: true }],
});
const PRODUTOS: Record<string, unknown> = {
  '0012': ANEL,
  'b-7': BRINCO,
  'c-1': DESATIVADO,
  'p-0': SEM_ESTOQUE,
};

/** Faz de conta do servidor: guarda a maleta em montagem e recalcula preço, totais e versão. */
function servidorDeMaletas() {
  const itens = new Map<string, { produto: Record<string, unknown>; quantidade: number }>();
  let version = 0;
  let status = 'RASCUNHO';
  const resposta = () => {
    const lista = [...itens.values()].map((i) => ({
      id: `item-${String(i.produto.id)}`,
      produto: {
        id: i.produto.id,
        nome: i.produto.nome,
        codigo: (i.produto.codigos as { codigo: string }[])[0]?.codigo,
        fotoPrincipal: i.produto.fotoPrincipal,
      },
      quantidade: i.quantidade,
      precoUnitario: i.produto.precoVenda,
      total: (i.produto.precoVenda as number) * i.quantidade,
    }));
    return {
      id: ID_RASCUNHO,
      version,
      vendedorId: ID_VEND,
      vendedorNome: 'Joana Representante',
      semanaId: ID_SEMANA,
      semanaNumero: 12,
      pracaId: ID_PRACA,
      pracaNome: 'Centro',
      tipo: 'NOVA',
      status,
      totalPecas: lista.reduce((s, i) => s + i.quantidade, 0),
      totalValor: lista.reduce((s, i) => s + i.total, 0),
      criadaEm: '2026-11-10T12:00:00Z',
      enviadaEm: status === 'ENVIADA' ? '2026-11-10T13:00:00Z' : null,
      itens: lista,
      avisos: [],
    };
  };
  return {
    itens,
    resposta,
    manipuladores: {
      'maletas.criar': (): ResultadoDeChamada => ({ ok: true, dados: resposta(), criado: true }),
      'maletas.ver': (): ResultadoDeChamada => ({ ok: true, dados: resposta() }),
      'maletas.colocarPeca': (p: PedidoDeChamada): ResultadoDeChamada => {
        const { produtoId, quantidade } = p.parametros as { produtoId: string; quantidade: number };
        const achado = Object.values(PRODUTOS).find(
          (x) => (x as { id: string }).id === produtoId,
        ) as Record<string, unknown>;
        itens.set(produtoId, { produto: achado, quantidade });
        version += 1;
        return { ok: true, dados: resposta() };
      },
      'maletas.tirarPeca': (p: PedidoDeChamada): ResultadoDeChamada => {
        itens.delete((p.parametros as { produtoId: string }).produtoId);
        version += 1;
        return { ok: true, dados: resposta() };
      },
      'maletas.enviar': (): ResultadoDeChamada => {
        status = 'ENVIADA';
        return { ok: true, dados: resposta(), criado: true };
      },
    } satisfies Record<string, Manipulador>,
  };
}

function montar(manipuladores: Record<string, Manipulador> = {}) {
  const servidor = servidorDeMaletas();
  const chamadas: PedidoDeChamada[] = [];
  const padrao: Record<string, Manipulador> = {
    'avisos.listar': () => ({ ok: true, dados: { avisos: [] } }),
    'cotacao.hoje': () => ({ ok: true, dados: { disponivel: false } }),
    'vendedores.escolha': () =>
      pagina([
        { id: ID_VEND, nome: 'Joana Representante', codigo: 7, pracaId: ID_PRACA, ativo: true },
      ]),
    'semanas.listar': () => pagina([{ id: ID_SEMANA, numero: 12, situacao: 'ABERTA' }]),
    'pracas.listar': () => pagina([{ id: ID_PRACA, nome: 'Centro', ativo: true }]),
    'produtos.listar': () => pagina([]),
    'produtos.porCodigo': (p) => {
      const achado = PRODUTOS[(p.parametros as { codigo: string }).codigo.toLowerCase()];
      return achado
        ? { ok: true, dados: achado }
        : { ok: false, motivo: 'erro', status: 404, mensagem: 'Não achou.' };
    },
    'produtos.fotos.imagem': () => ({
      ok: true,
      dados: { nome: 'x.jpg', tipo: 'image/jpeg', bytes: new Uint8Array([1]) },
    }),
    'maletas.emAberto': () => ({
      ok: true,
      dados: { limite: 500, valorEmAberto: 200, limiteRestante: 300, maletas: [] },
    }),
    'maletas.listar': () => pagina([]),
    ...servidor.manipuladores,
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
  return { ponte, chamadas, servidor };
}

type Montagem = ReturnType<typeof montar>;
const chamadasDe = (m: Montagem, op: string) => m.chamadas.filter((c) => c.operacao === op);
const ultima = (m: Montagem, op: string) => chamadasDe(m, op).at(-1)?.parametros;

async function abrirMontagem(m: Montagem) {
  const u = userEvent.setup();
  render(<App ponte={m.ponte} />);
  const nav = await screen.findByRole('navigation', { name: 'Menu do Corona Gestão' });
  await u.click(within(nav).getByRole('button', { name: 'Montar maleta' }));
  await screen.findByRole('heading', { name: 'Montar maleta', level: 1 });
  return u;
}

async function comecarMaleta(m: Montagem) {
  const u = await abrirMontagem(m);
  await screen.findByRole('option', { name: 'Joana Representante' });
  await screen.findByRole('option', { name: 'Semana 12' });
  await u.selectOptions(screen.getByLabelText('Representante'), 'Joana Representante');
  await u.selectOptions(screen.getByLabelText('Semana'), 'Semana 12');
  await u.click(screen.getByRole('button', { name: 'Começar a montar' }));
  await screen.findByLabelText('Código da peça ou nome');
  return u;
}

async function ler(u: ReturnType<typeof userEvent.setup>, codigo: string) {
  await u.type(screen.getByLabelText('Código da peça ou nome'), `${codigo}{Enter}`);
}

beforeEach(() => {
  window.location.hash = '';
  esquecerImagens();
  URL.createObjectURL = vi.fn(() => 'blob:foto');
  URL.revokeObjectURL = vi.fn();
});

describe('Ler peças mais rápido que a internet', () => {
  /** A busca da peça só responde quando o teste manda. */
  function comInternetLenta() {
    const esperando: (() => void)[] = [];
    const m = montar({
      'produtos.porCodigo': (p) =>
        new Promise((responder) => {
          esperando.push(() => {
            const achado = PRODUTOS[(p.parametros as { codigo: string }).codigo.toLowerCase()];
            responder(
              achado
                ? { ok: true, dados: achado }
                : { ok: false, motivo: 'erro', status: 404, mensagem: 'Não achou.' },
            );
          });
        }),
    });
    const responder = async () => {
      await waitFor(() => expect(esperando.length).toBeGreaterThan(0));
      esperando.shift()!();
    };
    return { m, responder };
  }

  it('a peça lida enquanto a outra é procurada também entra', async () => {
    const { m, responder } = comInternetLenta();
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await ler(u, '0012');
    expect(screen.getByLabelText('Código da peça ou nome')).toHaveProperty('value', '');
    expect(screen.getByRole('button', { name: 'Enviar maleta' })).toHaveProperty('disabled', true);
    await responder();
    await responder();
    await waitFor(() =>
      expect(chamadasDe(m, 'maletas.colocarPeca').map((c) => c.parametros)).toEqual([
        expect.objectContaining({ produtoId: ID_ANEL, quantidade: 1 }),
        expect.objectContaining({ produtoId: ID_ANEL, quantidade: 2 }),
      ]),
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Enviar maleta' })).toHaveProperty(
        'disabled',
        false,
      ),
    );
    expect(screen.queryByText('Peças que não entraram')).toBeNull();
  });

  it('a que não entrou continua avisada depois que outra peça é lida', async () => {
    const { m, responder } = comInternetLenta();
    const u = await comecarMaleta(m);
    await ler(u, '9999');
    await ler(u, '0012');
    await responder();
    await responder();
    expect(await screen.findByText('Leia de novo, uma por uma: 9999.')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Já conferi, apagar a lista' }));
    expect(screen.queryByText(/Leia de novo, uma por uma/)).toBeNull();
  });
});

describe('Nova maleta', () => {
  it('cria o rascunho com representante, semana e tipo; o id é gerado na tela', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    const p = ultima(m, 'maletas.criar') as Record<string, unknown>;
    expect(p).toMatchObject({ vendedorId: ID_VEND, semanaId: ID_SEMANA, tipo: 'NOVA' });
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(p).not.toHaveProperty('pracaId');
    expect(screen.getByLabelText('Código da peça ou nome')).toBe(document.activeElement);
    expect(u).toBeTruthy();
  });

  it('a semana de hoje já vem escolhida; uma semana fechada de hoje não vem (issue #405)', async () => {
    const hoje = hojeEmBrasilia();
    const ID_HOJE = '7a14e45f-ceea-4672-a1b9-3a1a0f7c4d01';
    const m = montar({
      'semanas.listar': () =>
        pagina([
          { id: ID_HOJE, numero: 13, situacao: 'ABERTA', inicio: hoje, fim: hoje },
          {
            id: ID_SEMANA,
            numero: 12,
            situacao: 'ABERTA',
            inicio: '2000-01-03',
            fim: '2000-01-09',
          },
        ]),
    });
    await abrirMontagem(m);
    await screen.findByRole('option', { name: 'Semana 13' });
    expect(screen.getByLabelText<HTMLSelectElement>('Semana').value).toBe(ID_HOJE);

    cleanup();
    window.location.hash = '';
    const fechada = montar({
      'semanas.listar': () =>
        pagina([
          { id: ID_HOJE, numero: 13, situacao: 'FECHADA', inicio: hoje, fim: hoje },
          {
            id: ID_SEMANA,
            numero: 12,
            situacao: 'ABERTA',
            inicio: '2000-01-03',
            fim: '2000-01-09',
          },
        ]),
    });
    await abrirMontagem(fechada);
    await screen.findByRole('option', { name: 'Semana 12' });
    expect(screen.getByLabelText<HTMLSelectElement>('Semana').value).toBe('');
  });

  it('pede representante e semana antes de começar', async () => {
    const m = montar();
    const u = await abrirMontagem(m);
    await u.click(await screen.findByRole('button', { name: 'Começar a montar' }));
    expect(await screen.findByText('Escolha o representante.')).toBeTruthy();
    expect(screen.getByText('Escolha a semana.')).toBeTruthy();
    expect(chamadasDe(m, 'maletas.criar')).toHaveLength(0);
  });

  it('ao tentar começar com campos vazios, a tela rola até o primeiro campo com erro e o foco vai para ele', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    const m = montar();
    const u = await abrirMontagem(m);
    await u.click(await screen.findByRole('button', { name: 'Começar a montar' }));
    await screen.findByText('Escolha o representante.');
    const representante = screen.getByLabelText('Representante');
    expect(rolar.mock.contexts).toContain(representante);
    expect(representante).toHaveFocus();
  });

  it('com o teclado (escolhe a semana na lista, vai ao botão e aperta Enter), rola e o foco vai ao Representante', async () => {
    const rolar = vi.fn();
    Element.prototype.scrollIntoView = rolar;
    const m = montar();
    const u = await abrirMontagem(m);
    await screen.findByRole('option', { name: 'Semana 12' });
    await u.selectOptions(screen.getByLabelText('Semana'), 'Semana 12');
    expect(screen.getByLabelText('Semana')).toHaveFocus();
    // As listas não salvam com Enter (no Chromium, Enter numa lista não envia): vai ao botão.
    await u.tab();
    await u.tab();
    await u.tab();
    expect(screen.getByRole('button', { name: 'Começar a montar' })).toHaveFocus();
    await u.keyboard('{Enter}');
    await screen.findByText('Escolha o representante.');
    const representante = screen.getByLabelText('Representante');
    expect(rolar.mock.contexts.at(-1)).toBe(representante);
    expect(representante).toHaveFocus();
    expect(chamadasDe(m, 'maletas.criar')).toHaveLength(0);
  });

  it('representante com restrição: mostra a mensagem do servidor e não segue', async () => {
    const m = montar({
      'maletas.criar': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem: 'Joana tem uma restrição que impede montar a maleta. Fale com a dona.',
      }),
    });
    const u = await abrirMontagem(m);
    await screen.findByRole('option', { name: 'Joana Representante' });
    await screen.findByRole('option', { name: 'Semana 12' });
    await u.selectOptions(screen.getByLabelText('Representante'), 'Joana Representante');
    await u.selectOptions(screen.getByLabelText('Semana'), 'Semana 12');
    await u.click(screen.getByRole('button', { name: 'Começar a montar' }));
    expect(await screen.findByText(/restrição que impede montar a maleta/)).toBeTruthy();
    expect(screen.queryByLabelText('Código da peça ou nome')).toBeNull();
  });
});

describe('Montagem pelo leitor', () => {
  it('ler a peça mostra foto, nome, código e estoque, e soma 1; ler de novo soma mais 1', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    const painel = await screen.findByRole('region', { name: 'Última peça lida' });
    expect(within(painel).getByText('Anel Solitário')).toBeTruthy();
    expect(within(painel).getByText('0012')).toBeTruthy();
    expect(within(painel).getByText('No estoque')).toBeTruthy();
    expect(await within(painel).findByRole('img')).toBeTruthy();
    expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({ produtoId: ID_ANEL, quantidade: 1 });
    await ler(u, '0012');
    await waitFor(() =>
      expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({ quantidade: 2, version: 1 }),
    );
    expect(await screen.findByText('Anel Solitário: agora são 2 na maleta.')).toBeTruthy();
    expect(screen.getByLabelText('Quantidade de Anel Solitário')).toHaveProperty('value', '2');
    expect(screen.getByText('Peças na maleta').nextSibling?.textContent).toBe('2');
  });

  it('as peças da maleta ficam pelo código, do menor para o maior', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, 'b-7');
    await screen.findByLabelText('Quantidade de Brinco de Argola');
    await ler(u, '0012');
    await screen.findByLabelText('Quantidade de Anel Solitário');
    const quantidades = screen
      .getAllByLabelText(/^Quantidade de /)
      .map((campo) => campo.getAttribute('aria-label'));
    expect(quantidades).toEqual(['Quantidade de Anel Solitário', 'Quantidade de Brinco de Argola']);
  });

  it('código que não existe: "Peça não encontrada", sem cadastrar nada', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, '9999');
    expect(await screen.findByText('Peça não encontrada')).toBeTruthy();
    expect(screen.getByText(/Não encontramos nenhuma peça com o código 9999/)).toBeTruthy();
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(0);
    expect(chamadasDe(m, 'produtos.criar')).toHaveLength(0);
  });

  it('peça sem foto entra normalmente', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, 'B-7');
    expect(await screen.findByText('Brinco de Argola entrou na maleta.')).toBeTruthy();
    expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({ produtoId: ID_BRINCO, quantidade: 1 });
  });

  it('peça desativada, sem estoque ou acima do estoque não entra, com aviso claro', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, 'C-1');
    expect(await screen.findByText(/Colar Antigo está inativa/)).toBeTruthy();
    await ler(u, 'P-0');
    expect(await screen.findByText(/Pulseira Fina está sem estoque/)).toBeTruthy();
    await ler(u, 'B-7');
    await screen.findByText('Brinco de Argola entrou na maleta.');
    await ler(u, 'B-7');
    expect(await screen.findByText(/Só há 1 peça de Brinco de Argola no estoque/)).toBeTruthy();
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(1);
  });

  it('peça sem estoque na loja mas em maleta de alguém diz de quem é, em vez da recusa genérica', async () => {
    const m = montar({
      'produtos.porCodigo': (p) => {
        const codigo = String((p.parametros as { codigo?: string }).codigo ?? '').toLowerCase();
        if (codigo === 'p-0') {
          return {
            ok: true,
            dados: {
              ...SEM_ESTOQUE,
              emMaletas: 1,
              vendedoresEmMaletas: [{ nome: 'Maria', quantidade: 1 }],
            },
          };
        }
        return { ok: true, dados: PRODUTOS[codigo] };
      },
    });
    const u = await comecarMaleta(m);
    await ler(u, 'P-0');
    expect(await screen.findByText('Sem estoque na loja. Está na maleta de Maria.')).toBeTruthy();
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(0);
  });

  it('muda a quantidade digitada e tira a peça', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    const campo = await screen.findByLabelText('Quantidade de Anel Solitário');
    await u.clear(campo);
    await u.type(campo, '0');
    await u.click(screen.getByRole('button', { name: 'Atualizar a quantidade de Anel Solitário' }));
    expect(await screen.findByText('Digite uma quantidade inteira, de 1 em diante.')).toBeTruthy();
    await u.clear(campo);
    await u.type(campo, '3{Enter}');
    await waitFor(() => expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({ quantidade: 3 }));
    await u.click(screen.getByRole('button', { name: 'Tirar Anel Solitário da maleta' }));
    expect(await screen.findByText('A maleta está vazia. Leia a primeira peça.')).toBeTruthy();
    expect(ultima(m, 'maletas.tirarPeca')).toMatchObject({ produtoId: ID_ANEL });
  });

  it('mostra limite, já está com ele, esta maleta e sobra', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    const limite = screen.getByRole('region', { name: 'Limite do representante' });
    await within(limite).findByText('R$ 500,00');
    expect(within(limite).getByText('Já está com ele').nextSibling?.textContent).toBe('R$ 200,00');
    expect(within(limite).getByText('Esta maleta').nextSibling?.textContent).toBe('R$ 70,00');
    expect(within(limite).getByText('Sobra').nextSibling?.textContent).toBe('R$ 230,00');
  });

  it('ao passar do limite, o aviso aparece no alto da tela e junto de "Enviar maleta"', async () => {
    const m = montar({
      'maletas.emAberto': () => ({
        ok: true,
        dados: { limite: 250, valorEmAberto: 200, limiteRestante: 50, maletas: [] },
      }),
    });
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    const avisos = await screen.findAllByText(/Esta maleta passa do limite em R\$ 20,00\./);
    expect(avisos).toHaveLength(2);
    const [alto, embaixo] = avisos as [HTMLElement, HTMLElement];
    const antes = Node.DOCUMENT_POSITION_FOLLOWING;
    const leitor = screen.getByLabelText('Código da peça ou nome');
    expect(alto.compareDocumentPosition(leitor) & antes).toBeTruthy();
    const limite = screen.getByRole('region', { name: 'Limite do representante' });
    expect(limite.compareDocumentPosition(embaixo) & antes).toBeTruthy();
    const enviar = screen.getByRole('button', { name: 'Enviar maleta' });
    expect(embaixo.compareDocumentPosition(enviar) & antes).toBeTruthy();
    expect(limite).not.toContainElement(embaixo);
  });

  it('representante com "Sem limite" marcado não mostra sobra', async () => {
    const m = montar({
      'maletas.emAberto': () => ({
        ok: true,
        dados: {
          limite: null,
          semLimite: true,
          limiteDefinido: true,
          valorEmAberto: 0,
          maletas: [],
        },
      }),
    });
    await comecarMaleta(m);
    expect((await screen.findAllByText('Sem limite')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Sobra')).toBeNull();
  });

  it('limite ainda não definido avisa para definir antes de montar (zero não é "sem limite")', async () => {
    const m = montar({
      'maletas.emAberto': () => ({
        ok: true,
        dados: {
          limite: null,
          semLimite: false,
          limiteDefinido: false,
          valorEmAberto: 0,
          maletas: [],
        },
      }),
    });
    await comecarMaleta(m);
    expect(
      (await screen.findAllByText(/Defina o limite deste representante antes de montar a maleta/))
        .length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText('Sem limite')).toBeNull();
  });

  it('com limite definido mostra o limite, o que já está com ele e a sobra, cada um uma vez', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    const limite = within(screen.getByRole('region', { name: 'Limite do representante' }));
    expect(limite.getByText('Limite')).toBeInTheDocument();
    expect(limite.getByText('R$ 500,00')).toBeInTheDocument();
    expect(limite.getByText('Já está com ele')).toBeInTheDocument();
    expect(limite.getByText('R$ 200,00')).toBeInTheDocument();
    expect(limite.getByText('Sobra')).toBeInTheDocument();
    expect(limite.getByText('R$ 230,00')).toBeInTheDocument();
    expect(limite.queryByText(/pode levar mais/)).toBeNull();
  });
});

describe('Enviar a maleta', () => {
  it('deixa trocar a semana na confirmação e manda a semana escolhida', async () => {
    const ID_OUTRA = '7d8e28ba-2fa1-41d3-b9a5-2c3a9a8f6b77';
    const m = montar({
      'semanas.listar': () =>
        pagina([
          { id: ID_SEMANA, numero: 12, situacao: 'ABERTA' },
          { id: ID_OUTRA, numero: 13, situacao: 'ABERTA' },
        ]),
    });
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    const janela = await screen.findByRole('dialog');
    const lista = await within(janela).findByLabelText('Semana da maleta');
    await waitFor(() => expect(within(lista).getByText('Semana 13')).toBeTruthy());
    // Já vem a semana escolhida na montagem.
    expect((lista as HTMLSelectElement).value).toBe(ID_SEMANA);
    await u.selectOptions(lista, 'Semana 13');
    await u.click(within(janela).getByRole('button', { name: 'Enviar maleta' }));
    expect(await screen.findByText('Maleta enviada', { selector: 'p' })).toBeTruthy();
    expect(ultima(m, 'maletas.enviar')).toEqual({ id: ID_RASCUNHO, semanaId: ID_OUTRA });
  });

  it('pede confirmação com o resumo e depois mostra a ficha só para ler', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    const janela = await screen.findByRole('dialog');
    expect(
      within(janela).getByText(/1 peça para Joana Representante, num valor de R\$ 70,00/),
    ).toBeTruthy();
    expect(chamadasDe(m, 'maletas.enviar')).toHaveLength(0);
    await u.click(within(janela).getByRole('button', { name: 'Enviar maleta' }));
    expect(await screen.findByText('Maleta enviada', { selector: 'p' })).toBeTruthy();
    expect(ultima(m, 'maletas.enviar')).toEqual({ id: ID_RASCUNHO });
    expect(screen.queryByLabelText('Código da peça ou nome')).toBeNull();
    expect(screen.queryByLabelText('Quantidade de Anel Solitário')).toBeNull();
    expect(screen.getByText('Enviada em')).toBeTruthy();
    // Maleta enviada já tem o botão da nota (tarefa 3.7).
    expect(screen.getByRole('button', { name: 'Imprimir nota: Joana Representante' })).toBeTruthy();
  });

  it('maleta vazia não vai para a confirmação', async () => {
    const m = montar();
    const u = await comecarMaleta(m);
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    expect(await screen.findByText(/Coloque pelo menos uma peça/)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('mostra a recusa do servidor (limite) e deixa continuar montando', async () => {
    const m = montar({
      'maletas.enviar': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem:
          'Esta maleta passa do limite de R$ 500,00: já estão com o representante R$ 200,00 e faltam R$ 20,00. Tire peças da maleta.',
      }),
    });
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    await u.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Enviar maleta' }),
    );
    expect(await screen.findByText(/passa do limite de R\$ 500,00/)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByLabelText('Código da peça ou nome')).toBeTruthy();
  });

  it('mostra a recusa de saldo insuficiente dizendo qual peça', async () => {
    const m = montar({
      'maletas.enviar': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem: 'Não há peças suficientes no estoque de Anel Solitário.',
      }),
    });
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    await u.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Enviar maleta' }),
    );
    expect(await screen.findByText(/estoque de Anel Solitário/)).toBeTruthy();
  });

  it('resposta 200 do envio avisa que a maleta já estava enviada', async () => {
    const m2: Montagem = montar({
      'maletas.enviar': () => ({
        ok: true,
        dados: {
          ...m2.servidor.resposta(),
          status: 'ENVIADA',
          enviadaEm: '2026-11-10T13:00:00Z',
        },
        criado: false,
      }),
    });
    const u = await comecarMaleta(m2);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    await u.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Enviar maleta' }),
    );
    expect(await screen.findByText('Esta maleta já estava enviada')).toBeTruthy();
  });
});

describe('Rascunhos', () => {
  const rascunho = (extra: Record<string, unknown> = {}) => ({
    id: ID_RASCUNHO,
    version: 4,
    vendedorId: ID_VEND,
    vendedorNome: 'Joana Representante',
    semanaId: ID_SEMANA,
    semanaNumero: 12,
    pracaNome: 'Centro',
    tipo: 'NOVA',
    status: 'RASCUNHO',
    totalPecas: 3,
    totalValor: 210,
    criadaEm: '2026-11-10T12:00:00Z',
    ...extra,
  });

  it('lista os rascunhos e retoma um deles', async () => {
    const m = montar({ 'maletas.listar': () => pagina([rascunho()]) });
    const u = await abrirMontagem(m);
    expect(ultima(m, 'maletas.listar')).toMatchObject({ status: 'RASCUNHO' });
    await u.click(
      await screen.findByRole('button', {
        name: 'Continuar montando a maleta de Joana Representante',
      }),
    );
    expect(await screen.findByLabelText('Código da peça ou nome')).toBeTruthy();
    expect(ultima(m, 'maletas.ver')).toEqual({ id: ID_RASCUNHO });
  });

  it('exclui o rascunho só depois de confirmar', async () => {
    let existe = true;
    const m = montar({
      'maletas.listar': () => pagina(existe ? [rascunho()] : []),
      'maletas.excluir': () => {
        existe = false;
        return { ok: true, dados: null };
      },
    });
    const u = await abrirMontagem(m);
    await u.click(
      await screen.findByRole('button', { name: 'Excluir a maleta de Joana Representante' }),
    );
    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByText(/As peças continuam no estoque/)).toBeTruthy();
    expect(chamadasDe(m, 'maletas.excluir')).toHaveLength(0);
    await u.click(within(janela).getByRole('button', { name: 'Excluir a maleta' }));
    await waitFor(() =>
      expect(ultima(m, 'maletas.excluir')).toEqual({ id: ID_RASCUNHO, version: 4 }),
    );
    expect(await screen.findByText(/Nenhuma maleta em montagem/)).toBeTruthy();
  });
});

describe('Código que ainda não é de nenhuma peça', () => {
  const EAN_DE_FABRICA = '7890431546528';

  /** A dona procura "anel" e acha só o Anel Solitário; ao gravar, o servidor devolve a peça com o código novo. */
  function servidorDeCodigos(gravar?: Manipulador) {
    return {
      'produtos.listar': (p: PedidoDeChamada) =>
        pagina(/anel/i.test(String((p.parametros as { busca?: string }).busca)) ? [ANEL] : []),
      'produtos.ver': () => ({ ok: true as const, dados: ANEL }),
      'produtos.codigos.gravar': (p: PedidoDeChamada): ResultadoDeChamada => {
        if (gravar) return gravar(p) as ResultadoDeChamada;
        const { codigos } = p.parametros as { codigos: Record<string, unknown>[] };
        return {
          ok: true,
          dados: {
            ...ANEL,
            version: 2,
            codigos: codigos.map((c, i) => ({ id: c.id ?? `novo-${i}`, ...c })),
          },
        };
      },
    };
  }

  async function lerSemCadastro(m: Montagem) {
    const u = await comecarMaleta(m);
    await ler(u, EAN_DE_FABRICA);
    await screen.findByText('Peça não encontrada');
    return u;
  }

  async function procurarAnel(u: ReturnType<typeof userEvent.setup>) {
    await u.click(screen.getByRole('button', { name: 'Acrescentar este código a uma peça' }));
    await u.type(screen.getByLabelText('Nome da peça ou código da etiqueta'), 'anel{Enter}');
    await u.click(await screen.findByRole('button', { name: 'Escolher Anel Solitário' }));
  }

  it('só oferece acrescentar o código quando a leitura não acha a peça', async () => {
    const m = montar(servidorDeCodigos());
    const u = await comecarMaleta(m);
    await ler(u, '0012');
    await screen.findByText('Anel Solitário entrou na maleta.');
    expect(screen.queryByRole('button', { name: 'Acrescentar este código a uma peça' })).toBeNull();
    await ler(u, EAN_DE_FABRICA);
    expect(
      await screen.findByRole('button', { name: 'Acrescentar este código a uma peça' }),
    ).toBeTruthy();
  });

  it('procura a peça, confirma, grava o código como mais um da peça e põe a peça na maleta', async () => {
    const m = montar(servidorDeCodigos());
    const u = await lerSemCadastro(m);
    await procurarAnel(u);
    expect(ultima(m, 'produtos.listar')).toMatchObject({ busca: 'anel', ativo: true });
    const painel = screen.getByRole('region', {
      name: `Acrescentar o código ${EAN_DE_FABRICA} a uma peça`,
    });
    expect(
      within(painel).getByText(
        new RegExp(`Acrescentar o código ${EAN_DE_FABRICA} à peça Anel Solitário\\?`),
      ),
    ).toBeTruthy();
    expect(chamadasDe(m, 'produtos.codigos.gravar')).toHaveLength(0);
    await u.click(within(painel).getByRole('button', { name: 'Sim, acrescentar' }));

    await waitFor(() => expect(chamadasDe(m, 'produtos.codigos.gravar')).toHaveLength(1));
    expect(ultima(m, 'produtos.codigos.gravar')).toEqual({
      id: ID_ANEL,
      version: 1,
      codigos: [
        { id: ID_ANEL, codigo: '0012', tipo: 'LOJA', principal: true, ativo: true },
        { codigo: EAN_DE_FABRICA, tipo: 'EAN13', principal: false, ativo: true },
      ],
    });
    expect(await screen.findByText('Anel Solitário entrou na maleta.')).toBeTruthy();
    expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({ produtoId: ID_ANEL, quantidade: 1 });
    expect(
      screen.getByText(`O código ${EAN_DE_FABRICA} agora é da peça Anel Solitário.`),
    ).toBeTruthy();
    expect(screen.queryByText('Peça não encontrada')).toBeNull();
    expect(screen.queryByRole('region', { name: /Acrescentar o código/ })).toBeNull();
    expect(chamadasDe(m, 'produtos.criar')).toHaveLength(0);
  });

  it('código que não é de barras de 13 números que conferem entra como código do fornecedor', async () => {
    const m = montar(servidorDeCodigos());
    const u = await comecarMaleta(m);
    await ler(u, 'XY-9');
    await screen.findByText('Peça não encontrada');
    await procurarAnel(u);
    await u.click(screen.getByRole('button', { name: 'Sim, acrescentar' }));
    await waitFor(() => expect(chamadasDe(m, 'produtos.codigos.gravar')).toHaveLength(1));
    const { codigos } = ultima(m, 'produtos.codigos.gravar') as {
      codigos: { codigo: string; tipo: string }[];
    };
    expect(codigos.at(-1)).toMatchObject({ codigo: 'XY-9', tipo: 'FORNECEDOR' });
  });

  it('código que já é de outra peça: mostra a mensagem do servidor e a peça não entra na maleta', async () => {
    const m = montar(
      servidorDeCodigos(() => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        codigo: 'CODIGO_JA_USADO',
        mensagem: `O código ${EAN_DE_FABRICA} já é usado pelo produto Brinco de Argola. Use outro código ou abra esse produto.`,
      })),
    );
    const u = await lerSemCadastro(m);
    await procurarAnel(u);
    await u.click(screen.getByRole('button', { name: 'Sim, acrescentar' }));
    expect(await screen.findByText(/já é usado pelo produto Brinco de Argola/)).toBeTruthy();
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(0);
    expect(screen.queryByText(/agora é da peça/)).toBeNull();
  });

  it('busca sem resultado diz o que fazer; "Não acrescentar" fecha sem gravar nada', async () => {
    const m = montar({ ...servidorDeCodigos(), 'produtos.listar': () => pagina([]) });
    const u = await lerSemCadastro(m);
    await u.click(screen.getByRole('button', { name: 'Acrescentar este código a uma peça' }));
    await u.type(screen.getByLabelText('Nome da peça ou código da etiqueta'), 'xyz{Enter}');
    expect(
      await screen.findByText(
        'Não achamos nenhuma peça com esse nome ou código. Tente outra palavra.',
      ),
    ).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Não acrescentar' }));
    expect(screen.queryByRole('region', { name: /Acrescentar o código/ })).toBeNull();
    expect(chamadasDe(m, 'produtos.codigos.gravar')).toHaveLength(0);
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(0);
  });

  it('"Voltar" na confirmação deixa escolher outra peça e não grava nada', async () => {
    const m = montar(servidorDeCodigos());
    const u = await lerSemCadastro(m);
    await procurarAnel(u);
    const painel = screen.getByRole('region', { name: /Acrescentar o código/ });
    await u.click(within(painel).getByRole('button', { name: 'Voltar' }));
    expect(await screen.findByRole('button', { name: 'Escolher Anel Solitário' })).toBeTruthy();
    expect(chamadasDe(m, 'produtos.codigos.gravar')).toHaveLength(0);
  });

  it('peça sem estoque continua recusada na maleta depois de acrescentar o código', async () => {
    const m = montar({
      ...servidorDeCodigos(),
      'produtos.ver': () => ({ ok: true as const, dados: SEM_ESTOQUE }),
      'produtos.listar': (p: PedidoDeChamada) =>
        pagina(
          /pulseira/i.test(String((p.parametros as { busca?: string }).busca)) ? [SEM_ESTOQUE] : [],
        ),
      'produtos.codigos.gravar': () => ({ ok: true as const, dados: SEM_ESTOQUE }),
    });
    const u = await lerSemCadastro(m);
    await u.click(screen.getByRole('button', { name: 'Acrescentar este código a uma peça' }));
    await u.type(screen.getByLabelText('Nome da peça ou código da etiqueta'), 'pulseira{Enter}');
    await u.click(await screen.findByRole('button', { name: 'Escolher Pulseira Fina' }));
    await u.click(screen.getByRole('button', { name: 'Sim, acrescentar' }));
    expect(await screen.findByText(/Pulseira Fina está sem estoque/)).toBeTruthy();
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(0);
  });
});

describe('Ajustar o estoque na montagem', () => {
  /** Servidor em que o ajuste muda o estoque da peça, como o de verdade. */
  function montarComAjuste() {
    const base: Record<string, Record<string, unknown>> = {
      [ID_DESATIVADO]: SEM_ESTOQUE,
      [ID_BRINCO]: BRINCO,
    };
    const estoque: Record<string, number> = { [ID_DESATIVADO]: 0, [ID_BRINCO]: 1 };
    const comEstoque = (id: string) => ({ ...base[id], estoqueAtual: estoque[id] });
    return montar({
      'produtos.porCodigo': (p) => {
        const codigo = (p.parametros as { codigo: string }).codigo.toLowerCase();
        if (codigo === 'p-0') return { ok: true, dados: comEstoque(ID_DESATIVADO) };
        if (codigo === 'b-7') return { ok: true, dados: comEstoque(ID_BRINCO) };
        const achado = PRODUTOS[codigo];
        return achado
          ? { ok: true, dados: achado }
          : { ok: false, motivo: 'erro', status: 404, mensagem: 'Não achou.' };
      },
      'produtos.ver': (p) => ({
        ok: true,
        dados: comEstoque((p.parametros as { id: string }).id),
      }),
      'estoque.ajustar': (p) => {
        const { produtoId, novaQuantidade } = p.parametros as {
          produtoId: string;
          novaQuantidade: number;
        };
        estoque[produtoId] = novaQuantidade;
        return { ok: true, dados: { id: 'lancamento-1' } };
      },
    });
  }

  async function ajustar(u: ReturnType<typeof userEvent.setup>, contei: string, motivo: string) {
    await u.click(screen.getByRole('button', { name: 'Ajustar o estoque' }));
    const janela = await screen.findByRole('dialog');
    await u.type(within(janela).getByLabelText('Quantas peças você contou?'), contei);
    await u.type(within(janela).getByLabelText('Motivo do ajuste'), motivo);
    await u.click(within(janela).getByRole('button', { name: 'Ajustar o estoque' }));
  }

  it('sem estoque: o botão abre o mesmo ajuste da ficha; ao concluir, a peça é lida de novo e entra', async () => {
    const m = montarComAjuste();
    const u = await comecarMaleta(m);
    await ler(u, 'P-0');
    expect(await screen.findByText(/Pulseira Fina está sem estoque/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Ajustar o estoque' }));
    const janela = await screen.findByRole('dialog');
    expect(within(janela).getByText('Ajustar o estoque: Pulseira Fina')).toBeTruthy();
    // Na montagem, lembra que as peças desta maleta ainda estão no estoque e entram na contagem.
    expect(within(janela).getByText(/também as que já colocou nesta maleta/)).toBeTruthy();
    expect(within(janela).getByLabelText('Eu contei')).toBeChecked();
    await u.click(within(janela).getByRole('button', { name: 'Cancelar' }));
    await ajustar(u, '2', 'Achei na vitrine');
    // A mesma rota da ficha da peça (POST /api/dona/estoque/ajustes), com o motivo.
    await waitFor(() =>
      expect(ultima(m, 'estoque.ajustar')).toMatchObject({
        produtoId: ID_DESATIVADO,
        novaQuantidade: 2,
        motivo: 'Achei na vitrine',
      }),
    );
    expect(await screen.findByText('Pulseira Fina entrou na maleta.')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({
      produtoId: ID_DESATIVADO,
      quantidade: 1,
    });
    expect(screen.queryByRole('button', { name: 'Ajustar o estoque' })).toBeNull();
  });

  it('acima do estoque ("Só há..."): o botão aparece; depois do ajuste, a peça lida soma mais 1', async () => {
    const m = montarComAjuste();
    const u = await comecarMaleta(m);
    await ler(u, 'B-7');
    await screen.findByText('Brinco de Argola entrou na maleta.');
    expect(screen.queryByRole('button', { name: 'Ajustar o estoque' })).toBeNull();
    await ler(u, 'B-7');
    expect(await screen.findByText(/Só há 1 peça de Brinco de Argola no estoque/)).toBeTruthy();
    await ajustar(u, '3', 'Contagem antiga errada');
    expect(await screen.findByText('Brinco de Argola: agora são 2 na maleta.')).toBeTruthy();
    expect(ultima(m, 'estoque.ajustar')).toMatchObject({ produtoId: ID_BRINCO, novaQuantidade: 3 });
    expect(ultima(m, 'maletas.colocarPeca')).toMatchObject({ produtoId: ID_BRINCO, quantidade: 2 });
  });

  it('cancelar o ajuste volta para a montagem sem mudar nada', async () => {
    const m = montarComAjuste();
    const u = await comecarMaleta(m);
    await ler(u, 'P-0');
    await screen.findByText(/Pulseira Fina está sem estoque/);
    await u.click(screen.getByRole('button', { name: 'Ajustar o estoque' }));
    const janela = await screen.findByRole('dialog');
    await u.type(within(janela).getByLabelText('Quantas peças você contou?'), '4');
    await u.click(within(janela).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(/Pulseira Fina está sem estoque/)).toBeTruthy();
    expect(chamadasDe(m, 'estoque.ajustar')).toHaveLength(0);
    expect(chamadasDe(m, 'produtos.ver')).toHaveLength(0);
    expect(chamadasDe(m, 'maletas.colocarPeca')).toHaveLength(0);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText('Código da peça ou nome')),
    );
  });

  it('sem estoque na loja mas na maleta de alguém também oferece o ajuste; peça inativa não', async () => {
    const m = montar({
      'produtos.porCodigo': (p) => {
        const codigo = String((p.parametros as { codigo?: string }).codigo ?? '').toLowerCase();
        if (codigo === 'p-0') {
          return {
            ok: true,
            dados: {
              ...SEM_ESTOQUE,
              emMaletas: 1,
              vendedoresEmMaletas: [{ nome: 'Maria', quantidade: 1 }],
            },
          };
        }
        return { ok: true, dados: PRODUTOS[codigo] };
      },
    });
    const u = await comecarMaleta(m);
    await ler(u, 'C-1');
    await screen.findByText(/Colar Antigo está inativa/);
    expect(screen.queryByRole('button', { name: 'Ajustar o estoque' })).toBeNull();
    await ler(u, 'P-0');
    await screen.findByText('Sem estoque na loja. Está na maleta de Maria.');
    expect(screen.getByRole('button', { name: 'Ajustar o estoque' })).toBeTruthy();
  });
});
