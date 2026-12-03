// @vitest-environment jsdom
// Issue #358 (ADR-0017): os informes de dinheiro abrem com o mês atual e mostram de onde veio cada valor (nota do consignado).
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  EstadoDaSessao,
  PedidoDeChamada,
  PonteDoCorona,
  ResultadoDeChamada,
} from '../../../shared/ponte';
import { conferirRelatorio } from '../../../shared/validacao-relatorios';
import { abrirRelatorioPeloMenu, mostrarTodosOsFiltros } from '../../apoio-de-testes';
import { App } from '../../App';

type Linha = Record<string, unknown>;
type Manipulador = (p: PedidoDeChamada) => ResultadoDeChamada | Promise<ResultadoDeChamada>;

const pagina = (itens: unknown[]) => ({
  ok: true as const,
  dados: { itens, pagina: 0, tamanho: 20, total: itens.length },
});

const ID = '2c4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b33';

function montar(relatorios: Manipulador) {
  const chamadas: PedidoDeChamada[] = [];
  const todos: Record<string, Manipulador> = {
    'avisos.listar': () => ({ ok: true, dados: { avisos: [] } }),
    'cotacao.hoje': () => ({
      ok: true,
      dados: {
        disponivel: true,
        cotacao: {
          dataCotacao: '2026-12-15',
          dolar: '5.00000000',
          guarani: '0.00100000',
          deDiaAnterior: false,
        },
      },
    }),
    'vendedores.escolha': () => pagina([]),
    'fornecedores.escolha': () => pagina([]),
    'pracas.listar': () => pagina([]),
    'categorias.listar': () => pagina([]),
    'semanas.listar': () => pagina([]),
    'relatorios.cadastros': relatorios,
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
      const m = todos[pedido.operacao];
      return m ? m(pedido) : { ok: false as const, motivo: 'erro' as const };
    }),
    aoMudarASessao: () => () => undefined,
    aoMudarAAtualizacao: () => () => undefined,
    instalarAtualizacao: () => Promise.resolve(),
  };
  return { ponte, chamadas };
}

const dosRelatorios = (m: ReturnType<typeof montar>) =>
  m.chamadas.filter((c) => c.operacao === 'relatorios.cadastros').map((c) => c.parametros as Linha);

/** Como o servidor: sem as duas datas, recusa. */
const SERVIDOR_EXIGENTE: Manipulador = (p) => {
  const q = p.parametros as Linha;
  if (!q.de || !q.ate) return { ok: false, motivo: 'erro' };
  return { ok: true, dados: { itens: [], total: 0, pagina: 0, tamanho: 20, totais: [] } };
};

async function abrir(m: ReturnType<typeof montar>, titulo: string) {
  const u = userEvent.setup();
  render(<App ponte={m.ponte} />);
  await abrirRelatorioPeloMenu(u, titulo);
  return u;
}

beforeEach(() => {
  window.location.hash = '';
  // 15/12/2026, 12:00 em Brasília: só a data é falsa; os temporizadores continuam reais.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-15T15:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Informes de dinheiro abrem com o mês atual (achado 1.2 da revisão 3)', () => {
  it.each(['Resultado do período', 'Lucro por produto', 'Lucro por representante'])(
    '%s abre com o dia 1 até hoje, uma só chamada com as datas e sem aviso de erro',
    async (titulo) => {
      const m = montar(SERVIDOR_EXIGENTE);
      const u = await abrir(m, titulo);
      await screen.findByRole('heading', { name: titulo, level: 1 });
      await waitFor(() => expect(dosRelatorios(m)).toHaveLength(1));
      expect(dosRelatorios(m)[0]).toMatchObject({ de: '2026-12-01', ate: '2026-12-15' });
      await mostrarTodosOsFiltros(u);
      expect(screen.getByLabelText('De')).toHaveValue('2026-12-01');
      expect(screen.getByLabelText('Até')).toHaveValue('2026-12-15');
      expect(screen.queryByRole('button', { name: /tentar de novo/i })).toBeNull();
    },
  );

  it('apagar uma data não chama o servidor e pede o período', async () => {
    const m = montar(SERVIDOR_EXIGENTE);
    const u = await abrir(m, 'Resultado do período');
    await waitFor(() => expect(dosRelatorios(m)).toHaveLength(1));
    await mostrarTodosOsFiltros(u);
    await u.clear(screen.getByLabelText('De'));
    expect(await screen.findByText('Escolha de que dia até que dia.')).toBeInTheDocument();
    expect(dosRelatorios(m)).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /tentar de novo/i })).toBeNull();
  });

  it('Registros do resultado: sem a linha escolhida não chama o servidor; escolhida, chama com as datas', async () => {
    const m = montar(SERVIDOR_EXIGENTE);
    const u = await abrir(m, 'Registros do resultado');
    expect(await screen.findByText('Escolha a linha do resultado.')).toBeInTheDocument();
    expect(dosRelatorios(m)).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /tentar de novo/i })).toBeNull();
    await u.selectOptions(screen.getByLabelText('Qual linha do resultado'), 'VENDAS');
    await waitFor(() => expect(dosRelatorios(m)).toHaveLength(1));
    expect(dosRelatorios(m)[0]).toMatchObject({
      linha: 'VENDAS',
      de: '2026-12-01',
      ate: '2026-12-15',
    });
  });
});

describe('Colunas e totais do consignado (ADR-0017)', () => {
  const recebimento = (id: string, origem: string, extra: Linha): Linha => ({
    id,
    vendedorId: ID,
    vendedor: 'Ana Prado',
    forma: 'DINHEIRO',
    momento: null,
    aplicadoEm: null,
    recebidoEm: '2026-12-15T15:00:00Z',
    estorno: false,
    motivo: null,
    dataDaCotacao: '2026-12-15',
    moeda: 'REAL',
    valorNaMoeda: null,
    valorEmReais: '720.00',
    valorEmDolar: '144.00',
    valorEmGuarani: '720000',
    origem,
    cliente: null,
    documento: null,
    ...extra,
  });

  const total = (chave: string, rotulo: string, real: string) => ({
    chave,
    rotulo,
    quantidade: 1,
    valorEmReais: real,
    valorEmDolar: '1.00',
    valorEmGuarani: '1000',
  });

  it('Recebimentos: "De onde veio" por linha, os dois totais separados, Débito e Crédito, e o aviso do representante', async () => {
    const m = montar(() => ({
      ok: true,
      dados: {
        itens: [
          recebimento('a1', 'CLIENTE_DO_CONSIGNADO', {
            cliente: 'Rosa Lima',
            documento: '0000047-01',
          }),
          recebimento('a2', 'COBRANCA_DA_MALETA', { valorEmReais: '50.00', documento: '0003' }),
          recebimento('a3', 'REPRESENTANTE', {}),
        ],
        total: 3,
        pagina: 0,
        tamanho: 20,
        totais: [
          total('DINHEIRO', 'Dinheiro', '770.00'),
          total('DEBITO', 'Débito', '0.00'),
          total('CREDITO', 'Crédito', '0.00'),
          total('entrouNoCaixa', 'Entrou no caixa da loja', '50.00'),
          total('recebidoPeloRepresentante', 'Recebido pelo representante das clientes', '720.00'),
          total('total', 'Total recebido', '770.00'),
        ],
      },
    }));
    await abrir(m, 'Recebimentos por forma de pagamento');
    expect(await screen.findByRole('columnheader', { name: 'De onde veio' })).toBeInTheDocument();
    expect(screen.getByText('Rosa Lima, recibo R 0000047-01')).toBeInTheDocument();
    expect(screen.getByText('Cobrança da falta da maleta 0003')).toBeInTheDocument();
    expect(
      within(screen.getByRole('table')).getByText('Repassado pelo representante'),
    ).toBeInTheDocument();
    const totais = screen.getByRole('region', { name: 'Totais' });
    for (const rotulo of [
      'Débito',
      'Crédito',
      'Entrou no caixa da loja',
      'Recebido pelo representante das clientes',
    ]) {
      expect(within(totais).getByText(rotulo)).toBeInTheDocument();
    }
    expect(screen.getByText(/não entra no caixa da loja nem no resultado/)).toBeInTheDocument();
    // O servidor aceita as formas e as origens novas pelo filtro.
    expect(
      conferirRelatorio({
        relatorio: 'financeiro-recebimentos',
        forma: 'DEBITO',
        origem: 'CLIENTE_DO_CONSIGNADO',
      }),
    ).not.toBeNull();
    expect(
      conferirRelatorio({ relatorio: 'financeiro-a-receber', origem: 'NOTA_CONSIGNADO' }),
    ).not.toBeNull();
    expect(
      conferirRelatorio({ relatorio: 'financeiro-recebimentos', forma: 'CREDITO' }),
    ).not.toBeNull();
  });

  it('Parcelas a receber: a nota do consignado e a falta da maleta dizem de onde vieram', async () => {
    const conta = (id: string, origem: string, documento: string | null): Linha => ({
      id,
      devedorTipo: origem === 'FALTA_DA_MALETA' ? 'VENDEDOR' : 'CLIENTE',
      parte: 'Rosa Lima',
      vendedorId: ID,
      vendedor: 'Ana Prado',
      parcela: 1,
      totalParcelas: 1,
      vencimento: '2026-12-15',
      situacao: 'PAGA',
      diasDeAtraso: 0,
      dataDaCotacao: '2026-12-15',
      valorEmReais: '720.00',
      valorEmDolar: '144.00',
      valorEmGuarani: '720000',
      pagoEmReais: '720.00',
      pagoEmDolar: '144.00',
      pagoEmGuarani: '720000',
      canceladoEmReais: '0.00',
      canceladoEmDolar: '0.00',
      canceladoEmGuarani: '0',
      emAbertoEmReais: '0.00',
      emAbertoEmDolar: '0.00',
      emAbertoEmGuarani: '0',
      origem,
      documento,
    });
    const m = montar(() => ({
      ok: true,
      dados: {
        itens: [
          conta('c1', 'NOTA_CONSIGNADO', '0000047-02'),
          conta('c2', 'FALTA_DA_MALETA', '0003'),
          conta('c3', 'CONTA', null),
        ],
        total: 3,
        pagina: 0,
        tamanho: 20,
        totais: [],
      },
    }));
    await abrir(m, 'Parcelas a receber');
    expect(await screen.findByRole('columnheader', { name: 'De onde veio' })).toBeInTheDocument();
    expect(screen.getByText('Nota do consignado 0000047-02')).toBeInTheDocument();
    expect(screen.getByText('Falta da maleta 0003')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('Venda')).toBeInTheDocument();
  });

  it('Vendas feitas: a venda do consignado diz "Nota do consignado" e o número da nota', async () => {
    const venda = (id: string, origem: string, documento: string | null): Linha => ({
      id,
      vendidaEm: '2026-12-15T15:00:00Z',
      vendedor: 'Ana Prado',
      praca: 'Centro',
      cliente: 'Rosa Lima',
      pecas: 8,
      situacao: 'CONCLUIDA',
      cancelada: false,
      dataDaCotacao: '2026-12-15',
      vendido: '1200.00',
      vendidoEmDolar: '240.00',
      vendidoEmGuarani: '1200000',
      devolvido: '0.00',
      devolvidoEmDolar: '0.00',
      devolvidoEmGuarani: '0',
      liquido: '1200.00',
      liquidoEmDolar: '240.00',
      liquidoEmGuarani: '1200000',
      origem,
      documento,
    });
    const m = montar(() => ({
      ok: true,
      dados: {
        itens: [venda('v1', 'NOTA', '0000047-02'), venda('v2', 'VENDA', null)],
        total: 2,
        pagina: 0,
        tamanho: 20,
        totais: [],
      },
    }));
    await abrir(m, 'Vendas feitas');
    expect(await screen.findByRole('columnheader', { name: 'De onde veio' })).toBeInTheDocument();
    expect(screen.getByText('Nota do consignado 0000047-02')).toBeInTheDocument();
    expect(screen.getByText('Venda')).toBeInTheDocument();
  });
});

describe('Acerto da nota desfeito: entra no dia em que foi desfeito (issue #378)', () => {
  const linhaDaNota = (extra: Linha): Linha => ({
    vendaId: ID,
    vendidaEm: '2026-11-10T15:00:00Z',
    vendedor: 'Ana Prado',
    praca: 'Centro',
    cliente: 'Rosa Lima',
    pecas: 8,
    situacao: 'CONCLUIDA',
    cancelada: false,
    estorno: false,
    dataDaCotacao: '2026-11-10',
    vendido: '1200.00',
    vendidoEmDolar: '240.00',
    vendidoEmGuarani: '1200000',
    devolvido: '0.00',
    devolvidoEmDolar: '0.00',
    devolvidoEmGuarani: '0',
    liquido: '1200.00',
    liquidoEmDolar: '240.00',
    liquidoEmGuarani: '1200000',
    estornadaEm: '2026-12-05T15:00:00Z',
    motivoDoEstorno: 'Contei errado',
    origem: 'NOTA',
    documento: '0000047-01',
    ...extra,
  });
  const estorno = linhaDaNota({
    vendidaEm: '2026-12-05T15:00:00Z',
    pecas: -8,
    estorno: true,
    vendido: '-1200.00',
    vendidoEmDolar: '-240.00',
    vendidoEmGuarani: '-1200000',
    liquido: '-1200.00',
    liquidoEmDolar: '-240.00',
    liquidoEmGuarani: '-1200000',
  });
  const desfeitos = {
    chave: 'acertosDesfeitos',
    rotulo: 'Acertos de nota desfeitos (já descontados no mês em que foram desfeitos)',
    quantidade: 1,
    pecas: -8,
    valorEmReais: '-1200.00',
    valorEmDolar: '-240.00',
    valorEmGuarani: '-1200000',
  };
  const responder = (itens: Linha[], totais: unknown[]) =>
    montar(() => ({
      ok: true,
      dados: { itens, total: itens.length, pagina: 0, tamanho: 20, totais },
    }));

  it('Vendas feitas: o acerto diz quando foi desfeito e a linha do estorno diz "Acerto desfeito"', async () => {
    const m = responder([linhaDaNota({}), estorno], [desfeitos]);
    await abrir(m, 'Vendas feitas');
    expect(await screen.findByText('Feita (desfeita em 05/12)')).toBeInTheDocument();
    const tabela = screen.getByRole('table');
    expect(within(tabela).getByText('Acerto desfeito')).toBeInTheDocument();
    expect(within(tabela).getByText('Nota do consignado 0000047-01 (estorno)')).toBeInTheDocument();
    expect(within(tabela).getByText('Nota do consignado 0000047-01')).toBeInTheDocument();
    const totais = screen.getByRole('region', { name: 'Totais' });
    expect(within(totais).getByText(desfeitos.rotulo)).toBeInTheDocument();
    expect(screen.getByText(/entra, negativo, no dia em que foi desfeito/)).toBeInTheDocument();
  });

  it('Vendas canceladas: explica que o acerto desfeito entra no dia em que foi desfeito e a venda cancelada sai do mês dela', async () => {
    const m = responder(
      [estorno],
      [
        {
          chave: 'canceladas',
          rotulo: 'Vendas canceladas (fora do total)',
          quantidade: 0,
          valorEmReais: '0.00',
          valorEmDolar: '0.00',
          valorEmGuarani: '0',
        },
        desfeitos,
      ],
    );
    const u = await abrir(m, 'Vendas canceladas');
    expect(
      await screen.findByText(
        /A venda cancelada sai do mês em que foi feita e fica fora dos totais/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/aparece no dia em que foi desfeito, negativo/)).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('Acerto desfeito')).toBeInTheDocument();
    // O total dos acertos desfeitos abre as linhas dele (o nome do total passa na ponte).
    const totais = screen.getByRole('region', { name: 'Totais' });
    expect(within(totais).getByText(desfeitos.rotulo)).toBeInTheDocument();
    await u.click(
      within(totais).getByRole('button', {
        name: new RegExp(`: ${desfeitos.rotulo.slice(0, 20)}`),
      }),
    );
    await waitFor(() =>
      expect(dosRelatorios(m).at(-1)).toMatchObject({ recorte: 'acertosDesfeitos' }),
    );
    expect(
      conferirRelatorio({ relatorio: 'vendas-canceladas', recorte: 'acertosDesfeitos' }),
    ).not.toBeNull();
  });

  it('Curva ABC: a peça negativa aparece "Fora da curva", sem classe', async () => {
    const m = responder(
      [
        {
          posicao: 1,
          produtoId: ID,
          nome: 'Colar Luna',
          referencia: null,
          codigo: 'CL-1',
          fotoPrincipalHash: null,
          categoria: 'Colares',
          pecas: -8,
          percentual: null,
          percentualAcumulado: null,
          classe: null,
          liquido: '-1200.00',
          liquidoEmDolar: '-240.00',
          liquidoEmGuarani: '-1200000',
        },
      ],
      [
        {
          chave: 'fora-da-curva',
          rotulo: 'Fora da curva (acerto desfeito)',
          quantidade: 1,
          pecas: -8,
          valorEmReais: '-1200.00',
          valorEmDolar: '-240.00',
          valorEmGuarani: '-1200000',
        },
      ],
    );
    await abrir(m, 'Curva ABC dos produtos');
    expect(await screen.findByText('Colar Luna')).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('Fora da curva')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Totais' })).getByText(
        'Fora da curva (acerto desfeito)',
      ),
    ).toBeInTheDocument();
  });
});
