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
import { hojeEmBrasilia } from '../../nucleo/datas';
import { App } from '../../App';
import { ReporMaleta } from './ReporMaleta';
import { esquecerImagens } from '../../componentes/ImagemDoProduto';

const entregues: { nome: string; tipo: string; bytes: Uint8Array }[] = [];
vi.mock('../../nucleo/arquivos', async (original) => ({
  ...(await original<typeof import('../../nucleo/arquivos')>()),
  entregarArquivo: (nome: string, tipo: string, bytes: Uint8Array) => {
    entregues.push({ nome, tipo, bytes });
  },
}));

const NOTA = {
  loja: 'Corona Semijoias',
  codigo: '0007',
  numero: 'S12-V7-1',
  vendedor: { id: '8f14e45f-ceea-4672-a1b9-3a1a0f7c4d11', codigo: 7, nome: 'Joana Representante' },
  praca: 'Centro',
  semana: { numero: 12 },
  tipo: 'NOVA',
  enviadaEm: '2026-11-10T12:00:00Z',
  cancelada: false,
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
  cotacao: {
    data: '2026-11-10',
    dolar: '5.5',
    guarani: '0.0009',
    totalEmDolar: '38.18',
    totalEmGuarani: '233000.00',
  },
};

const ID_VEND = '8f14e45f-ceea-4672-a1b9-3a1a0f7c4d11';
const ID_SEMANA = '9a14e45f-ceea-4672-a1b9-3a1a0f7c4d99';
const ID_PRACA = '1b4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b22';
const ID_ANEL = '2c4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b33';
const ID_BRINCO = '3d4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b44';
const ID_MALETA = '5f6e28ba-2fa1-41d3-b9a5-2c3a9a8f6b66';
const ID_MOV = '6a7e28ba-2fa1-41d3-b9a5-2c3a9a8f6b77';
const HASH = 'a'.repeat(64);

type Manipulador = (p: PedidoDeChamada) => ResultadoDeChamada | Promise<ResultadoDeChamada>;

const pagina = (itens: unknown[]) => ({
  ok: true as const,
  dados: { itens, pagina: 0, tamanho: 20, total: itens.length },
});

const produto = (id: string, nome: string, codigo: string, extra: object = {}) => ({
  id,
  version: 1,
  nome,
  referencia: 'R',
  categoriaId: ID_PRACA,
  precoVenda: 70,
  precoCusto: 10,
  estoqueMinimo: 0,
  estoqueAtual: 5,
  ativo: true,
  fotoPrincipal: { hash: HASH },
  codigos: [{ id, codigo, tipo: 'LOJA', principal: true, ativo: true }],
  ...extra,
});

const PRODUTOS: Record<string, unknown> = {
  '0012': produto(ID_ANEL, 'Anel Solitário', '0012'),
  'b-7': produto(ID_BRINCO, 'Brinco de Argola', 'B-7'),
};

const maletaEnviada = (status = 'ENVIADA') => ({
  id: ID_MALETA,
  codigo: '0007',
  version: 3,
  vendedorId: ID_VEND,
  vendedorNome: 'Joana Representante',
  semanaId: ID_SEMANA,
  semanaNumero: 12,
  pracaId: ID_PRACA,
  pracaNome: 'Centro',
  tipo: 'NOVA',
  status,
  totalPecas: 3,
  totalValor: 210,
  criadaEm: '2026-11-09T12:00:00Z',
  enviadaEm: '2026-11-10T13:00:00Z',
  itens: [],
  avisos: [],
});

const saldoDaMaleta = (devolvida = 0, comMovimento = false) => ({
  id: ID_MALETA,
  status: 'ENVIADA',
  vendedorId: ID_VEND,
  pecasEmAberto: 3 - devolvida,
  valorEmAberto: 70 * (3 - devolvida),
  valorComPrecosDeHoje: 70 * (3 - devolvida),
  itens: [
    {
      produto: {
        id: ID_ANEL,
        nome: 'Anel Solitário',
        codigo: '0012',
        fotoPrincipal: { hash: HASH },
      },
      enviada: 3,
      devolvida,
      saldo: 3 - devolvida,
      precoUnitario: 70,
      valorEmAberto: 70 * (3 - devolvida),
    },
  ],
  movimentos: comMovimento
    ? [
        {
          id: ID_MOV,
          tipo: 'DEVOLUCAO_DONA',
          produtoId: ID_ANEL,
          produtoNome: 'Anel Solitário',
          quantidade: -devolvida,
          desfeito: false,
          em: '2026-11-11T10:00:00Z',
        },
      ]
    : [],
});

function montar(extras: Record<string, Manipulador> = {}) {
  const chamadas: PedidoDeChamada[] = [];
  const padrao: Record<string, Manipulador> = {
    'avisos.listar': () => ({ ok: true, dados: { avisos: [] } }),
    'cotacao.hoje': () => ({ ok: true, dados: { disponivel: false } }),
    'vendedores.escolha': () =>
      pagina([
        { id: ID_VEND, nome: 'Joana Representante', codigo: 7, pracaId: ID_PRACA, ativo: true },
      ]),
    'semanas.listar': () => pagina([{ id: ID_SEMANA, numero: 12, situacao: 'ABERTA' }]),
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
    'maletas.listar': () => pagina([maletaEnviada()]),
    'maletas.ver': () => ({ ok: true, dados: maletaEnviada() }),
    'maletas.saldo': () => ({ ok: true, dados: saldoDaMaleta() }),
    'maletas.emAberto': () => ({
      ok: true,
      dados: {
        vendedorId: ID_VEND,
        vendedorNome: 'Joana Representante',
        limite: 500,
        valorEmAberto: 210,
        limiteRestante: 290,
        maletas: [
          {
            id: ID_MALETA,
            semanaNumero: 12,
            tipo: 'NOVA',
            status: 'ENVIADA',
            pecasEmAberto: 3,
            valorEmAberto: 210,
          },
        ],
      },
    }),
    ...extras,
  };
  const ponte: PonteDoCorona = {
    entrar: vi.fn(),
    trocarSenha: vi.fn(),
    sair: vi.fn(() => Promise.resolve()),
    estouLogado: vi.fn(() =>
      Promise.resolve<EstadoDaSessao>({ estado: 'dentro', usuario: { nome: 'Maria' } }),
    ),
    chamarApi: vi.fn(async (pedido: PedidoDeChamada) => {
      chamadas.push(pedido);
      const m = padrao[pedido.operacao];
      return m ? m(pedido) : { ok: false as const, motivo: 'erro' as const };
    }),
    aoMudarASessao: () => () => undefined,
    aoMudarAAtualizacao: () => () => undefined,
    instalarAtualizacao: () => Promise.resolve(),
  };
  return { ponte, chamadas };
}

type Montagem = ReturnType<typeof montar>;
const chamadasDe = (m: Montagem, op: string) => m.chamadas.filter((c) => c.operacao === op);
const ultima = (m: Montagem, op: string) => chamadasDe(m, op).at(-1)?.parametros;

async function abrirLista(m: Montagem) {
  const u = userEvent.setup();
  render(<App ponte={m.ponte} />);
  const nav = await screen.findByRole('navigation', { name: 'Menu do Corona Gestão' });
  await u.click(within(nav).getAllByRole('button', { name: 'Maletas' })[0]!);
  await screen.findByRole('heading', { name: 'Maletas', level: 1 });
  return u;
}

async function abrirFicha(m: Montagem) {
  const u = await abrirLista(m);
  await u.click(
    await screen.findByRole('button', { name: 'Abrir a maleta de Joana Representante, semana 12' }),
  );
  await screen.findByRole('heading', { name: 'Maleta enviada' });
  return u;
}

beforeEach(() => {
  entregues.length = 0;
  window.location.hash = '';
  esquecerImagens();
  URL.createObjectURL = vi.fn(() => 'blob:foto');
  URL.revokeObjectURL = vi.fn();
});

describe('Lista de maletas', () => {
  it('mostra as maletas e filtra por situação', async () => {
    const m = montar();
    const u = await abrirLista(m);
    const linha = (await screen.findByText('Joana Representante', { selector: 'td' })).closest(
      'tr',
    )!;
    expect(within(linha).getByText('Enviada')).toBeTruthy();
    expect(within(linha).getByText('Maleta nova')).toBeTruthy();
    // O código da maleta (0007), gerado pelo servidor, aparece na lista.
    expect(within(linha).getByText('0007')).toBeTruthy();
    await u.selectOptions(screen.getByLabelText('Situação'), 'Cancelada');
    await waitFor(() => expect(ultima(m, 'maletas.listar')).toMatchObject({ status: 'CANCELADA' }));
  });

  it('visão por representante mostra o que está em aberto e quanto sobra do limite', async () => {
    const m = montar();
    const u = await abrirLista(m);
    await u.click(screen.getByRole('radio', { name: 'Por representante' }));
    const linha = (await screen.findByText('Joana Representante', { selector: 'td' })).closest(
      'tr',
    )!;
    expect(within(linha).getByText(/210,00/)).toBeTruthy();
    expect(within(linha).getByText(/290,00/)).toBeTruthy();
    expect(ultima(m, 'maletas.emAberto')).toEqual({ vendedorId: ID_VEND });
  });
});

describe('Ficha da maleta', () => {
  it('mostra enviada, devolvida e saldo de cada peça e os movimentos', async () => {
    const m = montar({ 'maletas.saldo': () => ({ ok: true, dados: saldoDaMaleta(1, true) }) });
    await abrirFicha(m);
    const linha = (await screen.findAllByText('Anel Solitário', { selector: 'td' }))[0]!.closest(
      'tr',
    )!;
    const celulas = within(linha)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(celulas).toEqual(expect.arrayContaining(['3', '1', '2']));
    expect(screen.getByText('Devolvida à dona')).toBeTruthy();
  });
});

describe('Ordem na ficha da maleta enviada', () => {
  it('o movimento mais novo fica no topo e as peças vêm pelo código', async () => {
    const base = saldoDaMaleta(0, false);
    const peca = base.itens[0]!;
    const movimento = (id: string, produtoNome: string, em: string) => ({
      id,
      tipo: 'DEVOLUCAO_DONA',
      produtoId: ID_ANEL,
      produtoNome,
      quantidade: 1,
      desfeito: false,
      em,
    });
    const m = montar({
      'maletas.saldo': () => ({
        ok: true,
        dados: {
          ...base,
          itens: [
            { ...peca, produto: { ...peca.produto, id: ID_MOV, nome: 'Peça dez', codigo: '10' } },
            { ...peca, produto: { ...peca.produto, nome: 'Peça dois', codigo: '2' } },
          ],
          movimentos: [
            movimento(ID_MOV, 'Movimento antigo', '2026-11-11T10:00:00Z'),
            movimento(
              '99999999-9999-4999-8999-999999999999',
              'Movimento novo',
              '2026-11-12T10:00:00Z',
            ),
          ],
        },
      }),
    });
    await abrirFicha(m);
    await screen.findByText('Peça dois', { selector: 'td' });
    const nasCelulas = (padrao: RegExp) =>
      screen.getAllByText(padrao, { selector: 'td' }).map((c) => c.textContent);
    expect(nasCelulas(/^Peça (dez|dois)$/)).toEqual(['Peça dois', 'Peça dez']);
    expect(nasCelulas(/^Movimento /)).toEqual(['Movimento novo', 'Movimento antigo']);
  });
});

describe('Maleta já conferida pelo representante (Fase 4)', () => {
  it('continua com Devolver e Repor, não oferece Cancelar e mostra as vendas nos movimentos', async () => {
    const m = montar({
      'maletas.ver': () => ({ ok: true, dados: maletaEnviada('CONFERIDA') }),
      'maletas.conferencia': () => ({
        ok: true,
        dados: {
          id: '88888888-8888-4888-8888-888888888888',
          remessaId: ID_MALETA,
          conferidaEm: '2026-11-11T14:00:00Z',
          divergencias: 1,
          itens: [
            {
              produtoId: ID_ANEL,
              produtoNome: 'Anel Solitário',
              esperado: 3,
              contado: 2,
              diferenca: -1,
            },
          ],
        },
      }),
      'maletas.saldo': () => ({
        ok: true,
        dados: {
          ...saldoDaMaleta(0, false),
          status: 'CONFERIDA',
          movimentos: [
            {
              id: ID_MOV,
              tipo: 'VENDA',
              produtoId: ID_ANEL,
              produtoNome: 'Anel Solitário',
              quantidade: -1,
              desfeito: false,
              em: '2026-11-11T10:00:00Z',
            },
            {
              id: '99999999-9999-4999-8999-999999999999',
              tipo: 'ESTORNO_VENDA',
              produtoId: ID_ANEL,
              produtoNome: 'Anel Solitário',
              quantidade: 1,
              estornaId: ID_MOV,
              desfeito: false,
              em: '2026-11-11T11:00:00Z',
            },
          ],
        },
      }),
    });
    const u = await abrirLista(m);
    await u.click(
      await screen.findByRole('button', {
        name: 'Abrir a maleta de Joana Representante, semana 12',
      }),
    );
    expect(await screen.findByRole('button', { name: 'Devolver peças à dona' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Repor esta maleta' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancelar maleta' })).toBeNull();
    expect(screen.getByText('Vendida pelo representante')).toBeTruthy();
    expect(screen.getByText('Venda desfeita (estorno)')).toBeTruthy();
    expect(screen.getByText('Conferida', { selector: 'dd' })).toBeTruthy();
    expect(screen.getByText('Conferência do representante')).toBeTruthy();
    expect(screen.getByText(/Há diferença em 1 peça/)).toBeTruthy();
    const tabela = screen.getByRole('table', { name: 'O que o representante contou' });
    expect(within(tabela).getByText('-1')).toBeTruthy();
  });
});

describe('Maleta com tudo devolvido', () => {
  it('continua enviada: a ficha avisa que não há peças com o representante', async () => {
    const m = montar({ 'maletas.saldo': () => ({ ok: true, dados: saldoDaMaleta(3, true) }) });
    await abrirFicha(m);
    expect(await screen.findByText('Sem peças com o representante')).toBeTruthy();
    expect(screen.getByText('Enviada', { selector: 'dd' })).toBeTruthy();
  });

  it('a lista Por representante não conta a maleta de saldo zero', async () => {
    const m = montar({
      'maletas.emAberto': () => ({
        ok: true,
        dados: {
          vendedorId: ID_VEND,
          vendedorNome: 'Joana Representante',
          limite: 500,
          valorEmAberto: 0,
          limiteRestante: 500,
          maletas: [
            {
              id: ID_MALETA,
              semanaNumero: 12,
              tipo: 'NOVA',
              status: 'ENVIADA',
              pecasEmAberto: 0,
              valorEmAberto: 0,
            },
          ],
        },
      }),
    });
    const u = await abrirLista(m);
    await u.click(screen.getByRole('radio', { name: 'Por representante' }));
    const linha = (await screen.findByText('Joana Representante', { selector: 'td' })).closest(
      'tr',
    )!;
    const celulas = within(linha)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(celulas[1]).toBe('0');
  });
});

describe('Devolução à dona', () => {
  async function ateALeitura(m: Montagem) {
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: 'Devolver peças à dona' }));
    await screen.findByLabelText('Código da peça ou nome');
    return u;
  }
  const ler = (u: ReturnType<typeof userEvent.setup>, codigo: string) =>
    u.type(screen.getByLabelText('Código da peça ou nome'), `${codigo}{Enter}`);

  it('lê a peça, soma 1, confirma e manda o id de cada linha gerado na tela', async () => {
    const m = montar({
      'maletas.devolver': () => ({ ok: true, dados: saldoDaMaleta(2, true), criado: true }),
    });
    const u = await ateALeitura(m);
    await ler(u, '0012');
    await ler(u, '0012');
    expect(
      await screen.findByLabelText('Quantidade de Anel Solitário que está voltando'),
    ).toHaveProperty('value', '2');
    await u.click(screen.getByRole('button', { name: 'Devolver as peças' }));
    const dialogo = await screen.findByRole('dialog');
    await u.click(within(dialogo).getByRole('button', { name: 'Devolver as peças' }));
    expect(await screen.findByText(/Peças devolvidas/)).toBeTruthy();
    const p = ultima(m, 'maletas.devolver') as { id: string; itens: Record<string, unknown>[] };
    expect(p.id).toBe(ID_MALETA);
    expect(p.itens).toHaveLength(1);
    expect(p.itens[0]).toMatchObject({ produtoId: ID_ANEL, quantidade: 2 });
    expect(p.itens[0]?.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('código desconhecido: acrescenta o código à peça e ela entra na devolução, sem o aviso antigo', async () => {
    const anel = PRODUTOS['0012'] as Record<string, unknown>;
    const m = montar({
      'produtos.listar': (p) =>
        /anel/i.test(String((p.parametros as { busca?: string }).busca))
          ? pagina([anel])
          : pagina([]),
      'produtos.ver': () => ({ ok: true, dados: anel }),
      'produtos.codigos.gravar': () => ({ ok: true, dados: anel }),
    });
    const u = await ateALeitura(m);
    await ler(u, '7890431546528');
    expect(
      await screen.findByText(/Não encontramos nenhuma peça com o código 7890431546528/),
    ).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Acrescentar este código a uma peça' }));
    await u.type(screen.getByLabelText('Nome da peça ou código da etiqueta'), 'anel{Enter}');
    await u.click(await screen.findByRole('button', { name: 'Escolher Anel Solitário' }));
    await u.click(screen.getByRole('button', { name: 'Sim, acrescentar' }));
    expect(
      await screen.findByLabelText('Quantidade de Anel Solitário que está voltando'),
    ).toHaveProperty('value', '1');
    expect(screen.queryByText(/Não encontramos nenhuma peça com o código/)).toBeNull();
    const enviado = ultima(m, 'produtos.codigos.gravar') as { codigos: { codigo: string }[] };
    expect(enviado.codigos.at(-1)?.codigo).toBe('7890431546528');
  });

  it('nunca deixa passar do saldo e recusa peça que não está na maleta', async () => {
    const m = montar();
    const u = await ateALeitura(m);
    for (let i = 0; i < 4; i += 1) await ler(u, '0012');
    expect(await screen.findByText(/só tem 3 peças de Anel Solitário/)).toBeTruthy();
    expect(screen.getByLabelText('Quantidade de Anel Solitário que está voltando')).toHaveProperty(
      'value',
      '3',
    );
    await ler(u, 'B-7');
    expect(await screen.findByText(/Brinco de Argola não está nesta maleta/)).toBeTruthy();
    const campo = screen.getByLabelText('Quantidade de Anel Solitário que está voltando');
    await u.clear(campo);
    await u.type(campo, '9');
    expect(await screen.findByText('Digite uma quantidade de 1 até 3.')).toBeTruthy();
    expect(chamadasDe(m, 'maletas.devolver')).toHaveLength(0);
  });

  it('avisa quando o servidor já tinha registrado a devolução (200)', async () => {
    const m = montar({
      'maletas.devolver': () => ({ ok: true, dados: saldoDaMaleta(1, true), criado: false }),
    });
    const u = await ateALeitura(m);
    await ler(u, '0012');
    await u.click(await screen.findByRole('button', { name: 'Devolver as peças' }));
    const dialogo = await screen.findByRole('dialog');
    await u.click(within(dialogo).getByRole('button', { name: 'Devolver as peças' }));
    expect(await screen.findByText('Esta devolução já estava registrada')).toBeTruthy();
  });

  it('desfaz uma devolução com motivo e mostra a recusa do servidor', async () => {
    const m = montar({
      'maletas.saldo': () => ({ ok: true, dados: saldoDaMaleta(1, true) }),
      'maletas.desfazerDevolucao': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem: 'As peças já saíram do estoque da loja. Não dá para desfazer.',
      }),
    });
    const u = await abrirFicha(m);
    await u.click(
      await screen.findByRole('button', { name: 'Desfazer a devolução de Anel Solitário' }),
    );
    const dialogo = await screen.findByRole('dialog');
    await u.click(within(dialogo).getByRole('button', { name: 'Desfazer devolução' }));
    expect(
      await within(dialogo).findByText('Conte o motivo para desfazer a devolução.'),
    ).toBeTruthy();
    expect(chamadasDe(m, 'maletas.desfazerDevolucao')).toHaveLength(0);
    await u.type(within(dialogo).getByLabelText('Por que está desfazendo?'), 'Foi engano');
    await u.click(within(dialogo).getByRole('button', { name: 'Desfazer devolução' }));
    expect(await within(dialogo).findByText(/já saíram do estoque/)).toBeTruthy();
    const primeira = ultima(m, 'maletas.desfazerDevolucao') as Record<string, string>;
    expect(primeira).toMatchObject({ id: ID_MALETA, devolucaoId: ID_MOV, motivo: 'Foi engano' });
    // Tentar de novo com o mesmo motivo reenvia o mesmo pedido.
    await u.click(within(dialogo).getByRole('button', { name: 'Desfazer devolução' }));
    await waitFor(() => expect(chamadasDe(m, 'maletas.desfazerDevolucao')).toHaveLength(2));
    expect((ultima(m, 'maletas.desfazerDevolucao') as Record<string, string>).estornoId).toBe(
      primeira.estornoId,
    );
  });
});

describe('Cancelar maleta', () => {
  it('pede o motivo e mostra a recusa com a sugestão de devolver as peças', async () => {
    const m = montar({
      'maletas.cancelar': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem: 'Esta maleta já foi movimentada e não pode ser cancelada.',
      }),
    });
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: 'Cancelar maleta' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).getByText(/As peças voltam para o estoque/)).toBeTruthy();
    await u.click(within(dialogo).getByRole('button', { name: 'Cancelar maleta' }));
    expect(await within(dialogo).findByText('Conte o motivo para cancelar a maleta.')).toBeTruthy();
    await u.type(
      within(dialogo).getByLabelText('Por que está cancelando?'),
      'Representante desistiu',
    );
    await u.click(within(dialogo).getByRole('button', { name: 'Cancelar maleta' }));
    expect(await within(dialogo).findByText(/já foi movimentada/)).toBeTruthy();
    expect(
      within(dialogo).getByText(/devolva as peças que ainda estão com o representante/),
    ).toBeTruthy();
    expect(ultima(m, 'maletas.cancelar')).toEqual({
      id: ID_MALETA,
      motivo: 'Representante desistiu',
    });
  });

  it('cancela e mostra a ficha atualizada', async () => {
    let cancelada = false;
    const m = montar({
      'maletas.ver': () => ({
        ok: true,
        dados: maletaEnviada(cancelada ? 'CANCELADA' : 'ENVIADA'),
      }),
      'maletas.cancelar': () => {
        cancelada = true;
        return { ok: true, dados: maletaEnviada('CANCELADA') };
      },
    });
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: 'Cancelar maleta' }));
    const dialogo = await screen.findByRole('dialog');
    await u.type(within(dialogo).getByLabelText('Por que está cancelando?'), 'Engano');
    await u.click(within(dialogo).getByRole('button', { name: 'Cancelar maleta' }));
    expect(await screen.findByText(/Maleta cancelada\. As peças voltaram/)).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Devolver peças à dona' })).toBeNull(),
    );
    // O título da ficha diz a situação: cancelada não é "Maleta enviada" (revisão 3, 1.11).
    expect(await screen.findByRole('heading', { name: 'Maleta cancelada' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Maleta enviada' })).toBeNull();
  });
});

describe('Passar para outro representante', () => {
  const ID_OUTRO = '7b8e28ba-2fa1-41d3-b9a5-2c3a9a8f6b88';
  const ID_NOVA = '8c9e28ba-2fa1-41d3-b9a5-2c3a9a8f6b99';
  const representantes = () =>
    pagina([
      { id: ID_VEND, nome: 'Joana Representante', pracaId: ID_PRACA, ativo: true },
      { id: ID_OUTRO, nome: 'Carla Nova', pracaId: ID_PRACA, ativo: true },
      { id: ID_SEMANA, nome: 'Rita Inativa', pracaId: ID_PRACA, ativo: false },
    ]);
  const nova = {
    ...maletaEnviada(),
    id: ID_NOVA,
    codigo: '0008',
    vendedorId: ID_OUTRO,
    vendedorNome: 'Carla Nova',
    vemDaMaleta: { id: ID_MALETA, codigo: '0007' },
  };
  const BOTAO = 'Passar para outro representante';

  async function abrirJanela(m: Montagem) {
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: BOTAO }));
    const dialogo = await screen.findByRole('alertdialog').catch(() => screen.getByRole('dialog'));
    return { u, dialogo };
  }

  it('escolhe o representante, explica o que vai acontecer e mostra a maleta nova com a nota', async () => {
    let passou = false;
    const m = montar({
      'vendedores.escolha': representantes,
      'maletas.passar': () => {
        passou = true;
        return { ok: true, dados: nova };
      },
      'maletas.ver': () => ({
        ok: true,
        dados: passou
          ? {
              ...maletaEnviada('CANCELADA'),
              passadaPara: { id: ID_NOVA, codigo: '0008', vendedorNome: 'Carla Nova' },
            }
          : maletaEnviada(),
      }),
      'maletas.nota': () => ({ ok: true, dados: { ...NOTA, codigo: '0008' } }),
    });
    const { u, dialogo } = await abrirJanela(m);
    const lista = await within(dialogo).findByLabelText('Novo representante');
    await waitFor(() => expect(within(lista).getByText('Carla Nova')).toBeTruthy());
    // Só os ativos, menos quem já está com a maleta.
    expect(within(lista).queryByText('Joana Representante')).toBeNull();
    expect(within(lista).queryByText('Rita Inativa')).toBeNull();

    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));
    expect(await within(dialogo).findByText('Escolha o representante.')).toBeTruthy();
    expect(chamadasDe(m, 'maletas.passar')).toHaveLength(0);

    await u.selectOptions(lista, 'Carla Nova');
    expect(
      within(dialogo).getByText(
        'A maleta 0007 fica cancelada e uma maleta nova é criada em nome de Carla Nova com as mesmas 3 peças. Não é preciso ler as peças de novo.',
      ),
    ).toBeTruthy();
    await u.type(within(dialogo).getByLabelText('Motivo (se quiser)'), ' Desistiu ');
    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));

    // Tela de resultado na própria janela: número da maleta nova, a folha antiga não vale e a nota.
    const feito = await screen.findByRole('dialog', { name: 'Pronto' });
    expect(within(feito).getByText('A maleta nova é a 0008, de Carla Nova.')).toBeTruthy();
    expect(within(feito).getByText(/A folha antiga, da maleta 0007, não vale mais/)).toBeTruthy();
    await u.click(
      within(feito).getByRole('button', { name: 'Guardar em PDF a nota de Carla Nova' }),
    );
    await waitFor(() => expect(entregues).toHaveLength(1));
    expect(ultima(m, 'maletas.nota')).toEqual({ id: ID_NOVA });
    expect(within(feito).getByRole('button', { name: 'Imprimir nota: Carla Nova' })).toBeTruthy();
    await u.click(within(feito).getByRole('button', { name: 'Fechar' }));

    expect(
      await screen.findByText('Maleta passada para Carla Nova. Nova maleta 0008.'),
    ).toBeTruthy();
    const mandado = ultima(m, 'maletas.passar') as Record<string, string>;
    expect(mandado).toEqual({
      id: ID_MALETA,
      novaRemessaId: mandado.novaRemessaId,
      vendedorId: ID_OUTRO,
      motivo: 'Desistiu',
    });
    expect(mandado.novaRemessaId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await screen.findByText('Passada para Carla Nova (maleta 0008)')).toBeTruthy();
    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();

    await u.click(screen.getByRole('button', { name: 'Guardar em PDF a nota de Carla Nova' }));
    await waitFor(() => expect(entregues).toHaveLength(2));
  });

  it('a recusa do limite mostra o texto e o botão que abre os representantes', async () => {
    const m = montar({
      'vendedores.escolha': representantes,
      'maletas.passar': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        codigo: 'LIMITE_DE_CONSIGNACAO_EXCEDIDO',
        mensagem: 'O valor desta maleta passa o limite do representante.',
      }),
    });
    const { u, dialogo } = await abrirJanela(m);
    const lista = await within(dialogo).findByLabelText('Novo representante');
    await waitFor(() => expect(within(lista).getByText('Carla Nova')).toBeTruthy());
    await u.selectOptions(lista, 'Carla Nova');
    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));
    expect(await within(dialogo).findByText(/passa o limite do representante/)).toBeTruthy();
    expect(within(dialogo).getByText('Nada mudou: a maleta continua como estava.')).toBeTruthy();
    expect(within(dialogo).getByRole('button', { name: 'Abrir representantes' })).toBeTruthy();

    // Tentar de novo a mesma escolha manda o mesmo id (reenvio seguro).
    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));
    await waitFor(() => expect(chamadasDe(m, 'maletas.passar')).toHaveLength(2));
    const [um, dois] = chamadasDe(m, 'maletas.passar').map(
      (c) => (c.parametros as { novaRemessaId: string }).novaRemessaId,
    );
    expect(dois).toBe(um);
  });

  const ID_CADASTRADA = '9d9e28ba-2fa1-41d3-b9a5-2c3a9a8f6baa';
  const vendedoraNova = (extra: object = {}) => ({
    id: ID_CADASTRADA,
    version: 0,
    codigo: 12,
    nome: 'Lina Exemplo',
    ativo: true,
    ...extra,
  });
  const cadastrados =
    (itens: unknown[] = []) =>
    () =>
      pagina(itens);
  const saldoMaisCaro = () => ({
    ok: true as const,
    dados: { ...saldoDaMaleta(), valorComPrecosDeHoje: 240 },
  });

  async function abrirCadastro(extras: Record<string, Manipulador> = {}) {
    const m = montar({
      'vendedores.escolha': representantes,
      'vendedores.listar': cadastrados(),
      'vendedores.criar': () => ({ ok: true, dados: vendedoraNova() }),
      ...extras,
    });
    const { u, dialogo } = await abrirJanela(m);
    await u.click(
      await within(dialogo).findByRole('button', { name: 'Registrar representante novo' }),
    );
    return { m, u, dialogo };
  }

  type Usuario = Awaited<ReturnType<typeof abrirCadastro>>['u'];
  const campo = (d: HTMLElement, nome: RegExp) => within(d).getByLabelText(nome);
  const salvar = (u: Usuario, d: HTMLElement) =>
    u.click(within(d).getByRole('button', { name: 'Salvar o cadastro' }));

  async function preencher(u: Usuario, d: HTMLElement) {
    await u.type(campo(d, /^Nome completo/), 'Lina Exemplo');
    await u.type(campo(d, /^RG ou cédula/), '1.234.567');
    await u.type(campo(d, /^Limite de consignação/), '500');
  }

  it('o resumo mostra de quem para quem e o valor com os preços de hoje quando mudou', async () => {
    const m = montar({ 'vendedores.escolha': representantes, 'maletas.saldo': saldoMaisCaro });
    const { u, dialogo } = await abrirJanela(m);
    const lista = await within(dialogo).findByLabelText('Novo representante');
    await waitFor(() => expect(within(lista).getByText('Carla Nova')).toBeTruthy());
    await u.selectOptions(lista, 'Carla Nova');
    const resumo = await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    expect(within(resumo).getByText('0007')).toBeTruthy();
    expect(within(resumo).getByText('3')).toBeTruthy();
    expect(within(resumo).getByText('Joana Representante')).toBeTruthy();
    expect(within(resumo).getByText('Carla Nova')).toBeTruthy();
    expect(within(resumo).getByText('Valor quando foi enviada')).toBeTruthy();
    expect(within(resumo).getByText(/210,00/)).toBeTruthy();
    expect(await within(resumo).findByText('Valor com os preços de hoje')).toBeTruthy();
    expect(within(resumo).getByText(/240,00/)).toBeTruthy();
    expect(chamadasDe(m, 'maletas.passar')).toHaveLength(0);
  });

  it('com o mesmo preço o resumo mostra um valor só', async () => {
    const m = montar({ 'vendedores.escolha': representantes });
    const { u, dialogo } = await abrirJanela(m);
    const lista = await within(dialogo).findByLabelText('Novo representante');
    await waitFor(() => expect(within(lista).getByText('Carla Nova')).toBeTruthy());
    await u.selectOptions(lista, 'Carla Nova');
    await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    expect(within(dialogo).queryByText('Valor com os preços de hoje')).toBeNull();
  });

  it('cadastrar exige o limite e não passa a maleta sem a confirmação', async () => {
    const { m, u, dialogo } = await abrirCadastro();
    expect((campo(dialogo, /^Limite de consignação/) as HTMLInputElement).value).toBe('');
    await u.type(campo(dialogo, /^Nome completo/), 'Lina Exemplo');
    await salvar(u, dialogo);
    expect(
      await within(dialogo).findByText('Informe o limite em reais ou marque "Sem limite".'),
    ).toBeTruthy();
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(0);

    await u.type(campo(dialogo, /^RG ou cédula/), '1.234.567');
    await u.type(campo(dialogo, /^Limite de consignação/), '500');
    await salvar(u, dialogo);

    const resumo = await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    expect(within(resumo).getByText('Lina Exemplo')).toBeTruthy();
    expect(within(dialogo).getByLabelText<HTMLSelectElement>('Novo representante').value).toBe(
      ID_CADASTRADA,
    );
    expect(ultima(m, 'vendedores.criar')).toMatchObject({
      nome: 'Lina Exemplo',
      rgIe: '1.234.567',
      limiteConsignacao: '500.00',
      semLimite: false,
    });
    expect(chamadasDe(m, 'maletas.passar')).toHaveLength(0);
    expect(chamadasDe(m, 'vendedores.documentos.enviar')).toHaveLength(0);
  });

  it('clique duplo no salvar grava um cadastro só', async () => {
    const { m, u, dialogo } = await abrirCadastro({
      'vendedores.criar': () =>
        new Promise((r) => setTimeout(() => r({ ok: true, dados: vendedoraNova() }), 30)),
    });
    await preencher(u, dialogo);
    await u.dblClick(within(dialogo).getByRole('button', { name: 'Salvar o cadastro' }));
    await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(1);
  });

  it('com a cédula já cadastrada não cria outro: oferece usar o cadastro', async () => {
    const { m, u, dialogo } = await abrirCadastro({
      'vendedores.listar': cadastrados([
        vendedoraNova({ nome: 'Lina E. Antiga', rgIe: '1234567' }),
      ]),
    });
    await preencher(u, dialogo);
    await salvar(u, dialogo);
    expect(
      await within(dialogo).findByText(/Já existe um cadastro com esta cédula: Lina E. Antiga/),
    ).toBeTruthy();
    expect(within(dialogo).queryByRole('button', { name: /É outra pessoa/ })).toBeNull();
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(0);
    await u.click(within(dialogo).getByRole('button', { name: 'Usar este cadastro' }));
    const resumo = await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    expect(within(resumo).getByText('Lina E. Antiga')).toBeTruthy();
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(0);
    expect(chamadasDe(m, 'maletas.passar')).toHaveLength(0);
  });

  it('com o nome igual avisa e deixa cadastrar quando é outra pessoa', async () => {
    const { m, u, dialogo } = await abrirCadastro({
      'vendedores.listar': cadastrados([
        vendedoraNova({ id: ID_OUTRO, nome: '  LINA  Exemplo ', rgIe: '999' }),
      ]),
    });
    await preencher(u, dialogo);
    await salvar(u, dialogo);
    expect(await within(dialogo).findByText(/Já existe um cadastro com este nome/)).toBeTruthy();
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(0);
    await u.click(within(dialogo).getByRole('button', { name: 'É outra pessoa: cadastrar' }));
    await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(1);
  });

  it('voltar não perde o que foi digitado', async () => {
    const { u, dialogo } = await abrirCadastro();
    await u.type(campo(dialogo, /^Nome completo/), 'Lina Exemplo');
    await u.click(within(dialogo).getByRole('button', { name: 'Voltar' }));
    await u.click(within(dialogo).getByRole('button', { name: 'Registrar representante novo' }));
    expect((campo(dialogo, /^Nome completo/) as HTMLInputElement).value).toBe('Lina Exemplo');
  });

  it('se a passagem falhar, o cadastro fica e tentar de novo não duplica', async () => {
    let tentativas = 0;
    const { m, u, dialogo } = await abrirCadastro({
      'maletas.passar': () =>
        ++tentativas === 1
          ? { ok: false, motivo: 'sem-conexao' }
          : {
              ok: true,
              dados: { ...nova, vendedorId: ID_CADASTRADA, vendedorNome: 'Lina Exemplo' },
            },
    });
    await preencher(u, dialogo);
    await salvar(u, dialogo);
    await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));
    expect(await within(dialogo).findByText(/O cadastro de Lina Exemplo foi salvo/)).toBeTruthy();
    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));
    await screen.findByRole('dialog', { name: 'Pronto' });
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(1);
    const [um, dois] = chamadasDe(m, 'maletas.passar').map(
      (c) => c.parametros as Record<string, string>,
    );
    expect(dois).toEqual(um);
  });

  it('mostra a senha do acesso novo numa janela que só a dona fecha', async () => {
    const { u, dialogo } = await abrirCadastro({
      'vendedores.criar': () => ({
        ok: true,
        dados: vendedoraNova({
          acesso: { login: 'lina.exemplo', senhaTemporaria: 'abc12345' },
        }),
      }),
    });
    await preencher(u, dialogo);
    await salvar(u, dialogo);
    expect((await screen.findByTestId('senha-temporaria')).textContent).toBe('abc12345');
    await u.keyboard('{Escape}');
    expect(screen.getByTestId('senha-temporaria')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Já anotei, fechar' }));
    expect(screen.queryByTestId('senha-temporaria')).toBeNull();
    expect(within(dialogo).getByRole('region', { name: 'Resumo da passagem' })).toBeTruthy();
  });

  it('guarda a foto da cédula nos documentos e, se falhar, deixa tentar de novo', async () => {
    let envios = 0;
    const { m, u, dialogo } = await abrirCadastro({
      'vendedores.documentos.enviar': () =>
        ++envios === 1 ? { ok: false, motivo: 'sem-conexao' } : { ok: true, dados: {} },
    });
    await preencher(u, dialogo);
    await u.upload(
      within(dialogo).getByLabelText('Foto da cédula (se quiser)'),
      new File([new Uint8Array([1, 2])], 'cedula.jpg', { type: 'image/jpeg' }),
    );
    await salvar(u, dialogo);
    expect(await within(dialogo).findByText(/a foto da cédula não foi guardada/)).toBeTruthy();
    await u.click(within(dialogo).getByRole('button', { name: 'Tentar guardar a foto de novo' }));
    await waitFor(() =>
      expect(within(dialogo).queryByText(/a foto da cédula não foi guardada/)).toBeNull(),
    );
    expect(ultima(m, 'vendedores.documentos.enviar')).toMatchObject({
      id: ID_CADASTRADA,
      descricao: 'Cédula',
      arquivo: { nome: 'cedula.jpg' },
    });
    expect(chamadasDe(m, 'vendedores.criar')).toHaveLength(1);
  });

  /** Cadastra com a foto e passa a maleta enquanto o envio da foto ainda não respondeu. */
  async function passarComAFotoNoAr() {
    const envios: ((r: ResultadoDeChamada) => void)[] = [];
    const aberto = await abrirCadastro({
      'vendedores.documentos.enviar': () => new Promise((r) => envios.push(r)),
      'maletas.passar': () => ({ ok: true, dados: nova }),
    });
    const { u, dialogo } = aberto;
    await preencher(u, dialogo);
    await u.upload(
      within(dialogo).getByLabelText('Foto da cédula (se quiser)'),
      new File([new Uint8Array([1, 2])], 'cedula.jpg', { type: 'image/jpeg' }),
    );
    await salvar(u, dialogo);
    await within(dialogo).findByRole('region', { name: 'Resumo da passagem' });
    await u.click(within(dialogo).getByRole('button', { name: 'Passar a maleta' }));
    const feito = await screen.findByRole('dialog', { name: 'Pronto' });
    return { ...aberto, feito, envios };
  }
  const fechar = (d: HTMLElement) =>
    within(d).getByRole<HTMLButtonElement>('button', { name: 'Fechar' });
  const FALHOU = /a foto da cédula não foi guardada/;

  it('a falha da foto que chega depois da passagem aparece na tela final', async () => {
    const { feito, envios } = await passarComAFotoNoAr();
    // Enquanto a foto vai, a janela não fecha: a falha se perderia calada.
    expect(fechar(feito).disabled).toBe(true);
    fireEvent.keyDown(feito, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pronto' })).toBeTruthy();
    expect(within(feito).getByText('Guardando a foto da cédula...')).toBeTruthy();

    envios[0]!({ ok: false, motivo: 'sem-conexao' });
    expect(await within(feito).findByText(FALHOU)).toBeTruthy();
    expect(
      within(feito).getByRole('button', { name: 'Tentar guardar a foto de novo' }),
    ).toBeTruthy();
    expect(fechar(feito).disabled).toBe(false);
  });

  it('na tela final dá para tentar de novo guardar a foto', async () => {
    const { m, u, feito, envios } = await passarComAFotoNoAr();
    envios[0]!({ ok: false, motivo: 'sem-conexao' });
    await u.click(
      await within(feito).findByRole('button', { name: 'Tentar guardar a foto de novo' }),
    );
    expect(fechar(feito).disabled).toBe(true);
    envios[1]!({ ok: true, dados: {} });
    await waitFor(() => expect(within(feito).queryByText(FALHOU)).toBeNull());
    expect(chamadasDe(m, 'vendedores.documentos.enviar')).toHaveLength(2);
    await u.click(fechar(feito));
    expect(screen.queryByRole('dialog', { name: 'Pronto' })).toBeNull();
  });

  it('não aparece em maleta que já teve movimento nem em maleta conferida', async () => {
    const comMovimento = montar({
      'maletas.saldo': () => ({ ok: true, dados: saldoDaMaleta(1, true) }),
    });
    await abrirFicha(comMovimento);
    await screen.findByText('Devolvida à dona');
    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();
  });

  it('não aparece em maleta conferida', async () => {
    const m = montar({ 'maletas.ver': () => ({ ok: true, dados: maletaEnviada('CONFERIDA') }) });
    await abrirFicha(m);
    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();
  });

  it('a maleta nova diz de qual maleta veio', async () => {
    const m = montar({
      'maletas.ver': () => ({
        ok: true,
        dados: { ...maletaEnviada(), vemDaMaleta: { id: ID_NOVA, codigo: '0002' } },
      }),
    });
    await abrirFicha(m);
    expect(await screen.findByText('Veio da maleta 0002')).toBeTruthy();
  });
});

describe('Reposição', () => {
  it('cria uma maleta nova do tipo reposição, do mesmo representante, semana e praça', async () => {
    const m = montar({
      'maletas.criar': () => ({
        ok: true,
        dados: {
          ...maletaEnviada('RASCUNHO'),
          id: ID_ANEL,
          tipo: 'REPOSICAO',
          itens: [],
          enviadaEm: null,
        },
        criado: true,
      }),
    });
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: 'Repor esta maleta' }));
    expect(await screen.findByText('Sobra')).toBeTruthy();
    expect(screen.getByText(/Reposição é sempre uma maleta nova/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Começar a repor' }));
    await screen.findByLabelText('Código da peça ou nome');
    const p = ultima(m, 'maletas.criar') as Record<string, string>;
    expect(p).toMatchObject({
      vendedorId: ID_VEND,
      semanaId: ID_SEMANA,
      pracaId: ID_PRACA,
      tipo: 'REPOSICAO',
    });
    expect(p.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(p).not.toHaveProperty('itens');
  });

  it('a partir da visão por representante pede a semana', async () => {
    const m = montar();
    const u = await abrirLista(m);
    await u.click(screen.getByRole('radio', { name: 'Por representante' }));
    await u.click(
      await screen.findByRole('button', { name: 'Nova reposição para Joana Representante' }),
    );
    await u.click(await screen.findByRole('button', { name: 'Começar a repor' }));
    expect(await screen.findByText('Escolha a semana.')).toBeTruthy();
    expect(chamadasDe(m, 'maletas.criar')).toHaveLength(0);
  });
});

describe('Repor com a semana de hoje (issue #405)', () => {
  const ID_HOJE = '7a14e45f-ceea-4672-a1b9-3a1a0f7c4d01';
  const semanasComHoje = () =>
    pagina([
      {
        id: ID_HOJE,
        numero: 13,
        situacao: 'ABERTA',
        inicio: hojeEmBrasilia(),
        fim: hojeEmBrasilia(),
      },
      { id: ID_SEMANA, numero: 12, situacao: 'ABERTA', inicio: '2000-01-03', fim: '2000-01-09' },
    ]);

  it('pela visão por representante, a semana de hoje já vem escolhida', async () => {
    const m = montar({ 'semanas.listar': semanasComHoje });
    const u = await abrirLista(m);
    await u.click(screen.getByRole('radio', { name: 'Por representante' }));
    await u.click(
      await screen.findByRole('button', { name: 'Nova reposição para Joana Representante' }),
    );
    await screen.findByRole('option', { name: 'Semana 13' });
    expect(screen.getByLabelText<HTMLSelectElement>('Semana').value).toBe(ID_HOJE);
  });

  it('pela ficha da maleta, continua a semana da maleta (pode ser trocada)', async () => {
    const m = montar({ 'semanas.listar': semanasComHoje });
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: 'Repor esta maleta' }));
    await screen.findByRole('option', { name: 'Semana 13' });
    expect(screen.getByLabelText<HTMLSelectElement>('Semana').value).toBe(ID_SEMANA);
  });
});

describe('Imprimir nota', () => {
  it('na lista, "Imprimir nota" abre a janela de impressão com a nota, e não o "Guardar como"', async () => {
    const m = montar({ 'maletas.nota': () => ({ ok: true, dados: NOTA }) });
    const imprimirFolha = vi.fn<(html: string) => Promise<'impresso'>>(() =>
      Promise.resolve('impresso'),
    );
    m.ponte.imprimirFolha = imprimirFolha;
    const u = await abrirLista(m);
    // Na tabela fica só "Imprimir nota" (o PDF está na ficha da maleta), para caber na linha.
    expect(screen.queryByRole('button', { name: /Guardar em PDF/ })).toBeNull();
    await u.click(
      await screen.findByRole('button', { name: 'Imprimir nota: Joana Representante' }),
    );
    await waitFor(() => expect(imprimirFolha).toHaveBeenCalledTimes(1));
    expect(ultima(m, 'maletas.nota')).toEqual({ id: ID_MALETA });
    expect(entregues).toHaveLength(0);
    const folha = imprimirFolha.mock.calls[0]![0];
    expect(folha.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(folha).toContain('Anel Solitário');
    expect(folha).toContain('Maleta: 0007 (S12-V7-1)');
    expect(await screen.findByText('A nota foi para a impressora.')).toBeTruthy();
  });

  it('na ficha da maleta, "Guardar em PDF" gera o mesmo PDF de antes', async () => {
    const m = montar({ 'maletas.nota': () => ({ ok: true, dados: NOTA }) });
    m.ponte.imprimirFolha = vi.fn(() => Promise.resolve('impresso' as const));
    const u = await abrirFicha(m);
    await u.click(
      screen.getByRole('button', { name: 'Guardar em PDF a nota de Joana Representante' }),
    );
    await waitFor(() => expect(entregues).toHaveLength(1));
    expect(m.ponte.imprimirFolha).not.toHaveBeenCalled();
    expect(entregues[0]).toMatchObject({
      nome: 'nota-da-maleta-S12-V7-1.pdf',
      tipo: 'application/pdf',
    });
    const pdf = new TextDecoder('latin1').decode(entregues[0]!.bytes);
    expect(pdf).toContain('Anel Solitário');
    // A nota traz o código da maleta, com o número longo entre parênteses.
    expect(pdf).toContain('0007 \\(S12-V7-1\\)');
    expect(
      await screen.findByText(/A nota nota-da-maleta-S12-V7-1.pdf foi preparada/),
    ).toBeTruthy();
    // A ficha também imprime direto.
    expect(screen.getByRole('button', { name: 'Imprimir nota: Joana Representante' })).toBeTruthy();
  });

  it('sem impressora instalada, diz o que fazer', async () => {
    const m = montar({ 'maletas.nota': () => ({ ok: true, dados: NOTA }) });
    m.ponte.imprimirFolha = vi.fn(() => Promise.resolve('sem-impressora' as const));
    const u = await abrirLista(m);
    await u.click(
      await screen.findByRole('button', { name: 'Imprimir nota: Joana Representante' }),
    );
    expect(
      await screen.findByText(
        'Este computador não tem impressora instalada. Instale a impressora no Windows ou use o botão "Guardar em PDF".',
      ),
    ).toBeTruthy();
  });

  it('fechar a janela de impressão sem imprimir não mostra aviso', async () => {
    const m = montar({ 'maletas.nota': () => ({ ok: true, dados: NOTA }) });
    m.ponte.imprimirFolha = vi.fn(() => Promise.resolve('cancelado' as const));
    const u = await abrirLista(m);
    const botao = await screen.findByRole('button', { name: 'Imprimir nota: Joana Representante' });
    await u.click(botao);
    await waitFor(() => expect(m.ponte.imprimirFolha).toHaveBeenCalled());
    await waitFor(() => expect((botao as HTMLButtonElement).disabled).toBe(false));
    expect(screen.queryByText('A nota foi para a impressora.')).toBeNull();
    expect(screen.queryByText(/impressora instalada/)).toBeNull();
  });

  it('se o servidor recusar (maleta ainda em montagem), mostra o texto dele e não gera arquivo', async () => {
    const m = montar({
      'maletas.nota': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem:
          'A nota só fica pronta depois que a maleta for enviada. Envie a maleta e tente de novo.',
      }),
    });
    const u = await abrirLista(m);
    await u.click(
      await screen.findByRole('button', { name: 'Imprimir nota: Joana Representante' }),
    );
    expect(
      await screen.findByText(/A nota só fica pronta depois que a maleta for enviada/),
    ).toBeTruthy();
    expect(entregues).toHaveLength(0);
  });

  it('rascunho não tem botão de nota', async () => {
    const m = montar({
      'maletas.listar': () =>
        pagina([
          {
            ...maletaEnviada('RASCUNHO'),
            enviadaEm: null,
            itens: [],
            totalPecas: 0,
            totalValor: 0,
          },
        ]),
    });
    await abrirLista(m);
    await screen.findByText('Joana Representante', { selector: 'td' });
    expect(screen.queryByRole('button', { name: /Imprimir nota/ })).toBeNull();
  });
});

describe('Continuar montando um rascunho', () => {
  // A lista só traz o resumo da maleta: as peças vêm ao abrir (maletas.ver).
  const resumo = { ...maletaEnviada('RASCUNHO'), enviadaEm: null, itens: [] };
  const inteira = {
    ...resumo,
    itens: [
      {
        produto: { id: ID_ANEL, nome: 'Anel Solitário', codigo: '0012' },
        quantidade: 3,
        precoUnitario: 70,
        total: 210,
      },
    ],
  };

  it('busca a maleta inteira: as peças aparecem e dá para enviar', async () => {
    const m = montar({
      'maletas.listar': () => pagina([resumo]),
      'maletas.ver': () => ({ ok: true, dados: inteira }),
    });
    const u = await abrirLista(m);
    await u.click(await screen.findByRole('button', { name: /Continuar montando/ }));
    expect(await screen.findByText('Anel Solitário')).toBeTruthy();
    expect(ultima(m, 'maletas.ver')).toEqual({ id: ID_MALETA });
    await u.click(screen.getByRole('button', { name: 'Enviar maleta' }));
    expect(screen.queryByText(/pelo menos uma peça/)).toBeNull();
  });

  it('sair do rascunho para cancelar e voltar mostra a maleta como está agora', async () => {
    let atual = resumo as object;
    const m = montar({
      'maletas.listar': () => pagina([resumo]),
      'maletas.ver': () => ({ ok: true, dados: atual }),
    });
    const u = await abrirLista(m);
    await u.click(await screen.findByRole('button', { name: /Continuar montando/ }));
    await screen.findByRole('button', { name: 'Enviar maleta' });
    // A peça foi lida depois de abrir: o rascunho no servidor já a tem.
    atual = inteira;
    await u.click(screen.getByRole('button', { name: 'Cancelar maleta' }));
    await u.click(await screen.findByRole('button', { name: 'Voltar' }));
    expect(await screen.findByText('Anel Solitário')).toBeTruthy();
  });

  it('se não conseguir buscar, avisa e continua na lista, sem mostrar maleta vazia', async () => {
    const m = montar({
      'maletas.listar': () => pagina([resumo]),
      'maletas.ver': () => ({ ok: false, motivo: 'erro', mensagem: 'Sem internet agora.' }),
    });
    const u = await abrirLista(m);
    await u.click(await screen.findByRole('button', { name: /Continuar montando/ }));
    expect(await screen.findByText('Sem internet agora.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Enviar maleta' })).toBeNull();
    expect(screen.getByRole('button', { name: /Continuar montando/ })).toBeTruthy();
  });
});

describe('Trocar a semana da maleta enviada', () => {
  const ID_OUTRA_SEMANA = '7d8e28ba-2fa1-41d3-b9a5-2c3a9a8f6b77';
  const ID_NOVA = '8c9e28ba-2fa1-41d3-b9a5-2c3a9a8f6b99';
  const semanas = () =>
    pagina([
      { id: ID_SEMANA, numero: 12, situacao: 'ABERTA' },
      { id: ID_OUTRA_SEMANA, numero: 13, situacao: 'ABERTA' },
      { id: '6c7e28ba-2fa1-41d3-b9a5-2c3a9a8f6b55', numero: 11, situacao: 'FECHADA' },
    ]);
  const BOTAO = 'Trocar a semana';

  it('mostra só as outras semanas abertas, troca e mostra a maleta nova com a nota', async () => {
    let trocou = false;
    const m = montar({
      'semanas.listar': semanas,
      'maletas.trocarSemana': () => {
        trocou = true;
        return {
          ok: true,
          dados: { ...maletaEnviada(), id: ID_NOVA, codigo: '0008', semanaNumero: 13 },
        };
      },
      'maletas.ver': () => ({
        ok: true,
        dados: trocou
          ? {
              ...maletaEnviada('CANCELADA'),
              passadaPara: {
                id: ID_NOVA,
                codigo: '0008',
                vendedorNome: 'Joana Representante',
                semanaTrocada: true,
              },
            }
          : maletaEnviada(),
      }),
      'maletas.nota': () => ({ ok: true, dados: { ...NOTA, codigo: '0008' } }),
    });
    const u = await abrirFicha(m);
    await u.click(await screen.findByRole('button', { name: BOTAO }));
    const dialogo = await screen.findByRole('dialog');
    const lista = await within(dialogo).findByLabelText('Nova semana');
    await waitFor(() => expect(within(lista).getByText('Semana 13')).toBeTruthy());
    // Nem a semana de hoje da maleta, nem a fechada.
    expect(within(lista).queryByText('Semana 12')).toBeNull();
    expect(within(lista).queryByText('Semana 11')).toBeNull();

    await u.click(within(dialogo).getByRole('button', { name: BOTAO }));
    expect(await within(dialogo).findByText('Escolha a semana.')).toBeTruthy();
    expect(chamadasDe(m, 'maletas.trocarSemana')).toHaveLength(0);

    await u.selectOptions(lista, 'Semana 13');
    expect(within(dialogo).getByText(/para o mesmo representante na semana 13/)).toBeTruthy();
    await u.click(within(dialogo).getByRole('button', { name: BOTAO }));

    expect(await screen.findByText('Semana trocada: semana 13. Nova maleta 0008.')).toBeTruthy();
    const mandado = ultima(m, 'maletas.trocarSemana') as Record<string, string>;
    expect(mandado).toEqual({
      id: ID_MALETA,
      novaRemessaId: mandado.novaRemessaId,
      semanaId: ID_OUTRA_SEMANA,
    });
    expect(await screen.findByText('Semana trocada (maleta 0008)')).toBeTruthy();
  });

  it('não aparece em maleta que já teve movimento', async () => {
    const m = montar({
      'maletas.saldo': () => ({ ok: true, dados: saldoDaMaleta(1, true) }),
    });
    await abrirFicha(m);
    await screen.findByText('Devolvida à dona');
    expect(screen.queryByRole('button', { name: BOTAO })).toBeNull();
  });
});

describe('Repor a partir de uma maleta de semana já fechada', () => {
  it('não deixa escolhida a semana fechada, que o servidor recusaria', async () => {
    const hoje = hojeEmBrasilia();
    const m = montar({
      'semanas.listar': () =>
        pagina([
          { id: ID_SEMANA, numero: 11, situacao: 'FECHADA' },
          { id: ID_PRACA, numero: 12, situacao: 'ABERTA', inicio: hoje, fim: hoje },
        ]),
    });
    render(
      <ReporMaleta
        ponte={m.ponte}
        vendedorId={ID_VEND}
        vendedorNome="Joana Representante"
        semanaId={ID_SEMANA}
        aoCriar={() => undefined}
        aoVoltar={() => undefined}
      />,
    );
    await screen.findByRole('option', { name: /12/ });
    expect(screen.getByRole<HTMLSelectElement>('combobox').value).toBe(ID_PRACA);
    expect(screen.queryByRole('option', { name: /11/ })).toBeNull();
  });
});
