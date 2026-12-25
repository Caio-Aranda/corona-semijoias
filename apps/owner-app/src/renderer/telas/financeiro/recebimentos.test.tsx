// @vitest-environment jsdom
import type userEvent from '@testing-library/user-event';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ID_VENDEDOR,
  abrir,
  chamadasDe,
  ehUuid,
  montar,
  ultima,
  type Manipulador,
} from '../acertos/apoio-de-teste';

const ID_CONTA = 'c1000000-ceea-4672-a1b9-3a1a0f7c4d11';
const ID_CONTA_2 = 'c2000000-ceea-4672-a1b9-3a1a0f7c4d22';
const ID_RECEBIMENTO = 'e1000000-ceea-4672-a1b9-3a1a0f7c4d11';
const ID_NO_ACERTO = 'e2000000-ceea-4672-a1b9-3a1a0f7c4d22';
const ID_DESFEITO = 'e3000000-ceea-4672-a1b9-3a1a0f7c4d33';

const contaDoVendedor = (extra: Record<string, unknown> = {}) => ({
  id: ID_CONTA,
  nivel: 'VENDEDOR',
  origem: 'ACERTO',
  vendedorId: ID_VENDEDOR,
  vendedorNome: 'Ana Representante',
  numero: 1,
  totalDeParcelas: 2,
  vencimento: '2026-11-30',
  valor: '500.00',
  valorPago: '100.00',
  valorCancelado: '0.00',
  emAberto: '400.00',
  status: 'PARCIAL',
  vencida: false,
  ...extra,
});

const contaDoCliente = contaDoVendedor({
  id: ID_CONTA_2,
  nivel: 'CLIENTE',
  origem: 'VENDA',
  clienteNome: 'Maria Cliente',
  vendaId: 'v1',
  numero: 2,
  totalDeParcelas: 3,
  vencimento: '2026-11-10',
  valor: '90.00',
  valorPago: '0.00',
  emAberto: '90.00',
  status: 'ABERTA',
  vencida: true,
});

const recebimento = (extra: Record<string, unknown> = {}) => ({
  id: ID_RECEBIMENTO,
  vendedorId: ID_VENDEDOR,
  vendedorNome: 'Ana Representante',
  momento: 'AVULSO',
  aplicadoEm: 'CONTAS',
  forma: 'PIX',
  valor: '100.00',
  recebidoEm: '2026-11-12T15:00:00Z',
  estornado: false,
  contas: [{ contaId: ID_CONTA, valor: '100.00' }],
  ...extra,
});

function servidor(extra: Record<string, Manipulador> = {}) {
  return montar({
    'contasAReceber.listar': (p) => ({
      ok: true,
      dados:
        p.parametros?.nivel === 'VENDEDOR'
          ? [contaDoVendedor()]
          : [contaDoVendedor(), contaDoCliente],
    }),
    'recebimentos.listar': () => ({
      ok: true,
      dados: [
        recebimento(),
        recebimento({
          id: ID_NO_ACERTO,
          momento: 'ACERTO',
          aplicadoEm: 'ACERTO',
          acertoId: 'a1',
          valor: '300.00',
          forma: 'DINHEIRO',
        }),
        recebimento({ id: ID_DESFEITO, estornado: true, valor: '50.00' }),
        recebimento({ id: 'e4', estornaId: ID_DESFEITO, valor: '-50.00', motivo: 'Errei' }),
      ],
    }),
    'recebimentos.receber': () => ({ ok: true, dados: {}, criado: true }),
    'recebimentos.estornar': () => ({ ok: true, dados: {}, criado: true }),
    ...extra,
  });
}

describe('Contas a receber', () => {
  async function abrirContas(m: ReturnType<typeof servidor>) {
    const u = await abrir(m, 'Contas a receber');
    await screen.findByRole('heading', { name: 'Contas a receber', level: 1 });
    await screen.findByText('Maria Cliente');
    return u;
  }

  it('lista as contas dos dois lados como o servidor mandou, sem refazer conta', async () => {
    await abrirContas(servidor());
    expect(screen.getByText('Do cliente ao representante', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('Do representante à loja', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('R$ 400,00')).toBeInTheDocument();
    expect(screen.getByText('1 de 2')).toBeInTheDocument();
    expect(screen.getByText('2 de 3')).toBeInTheDocument();
    expect(screen.getByText('30/11/2026')).toBeInTheDocument();
    expect(screen.getByText('Vencida', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('Parcial', { selector: 'td' })).toBeInTheDocument();
  });

  it('Valor e Já pago em Dólar e Guarani como o servidor calculou (cotação do dia de cada lançamento)', async () => {
    await abrirContas(
      servidor({
        'contasAReceber.listar': () => ({
          ok: true,
          dados: [
            contaDoVendedor({
              valorEmDolar: '100.00',
              valorEmGuarani: '500000.00',
              valorPagoEmDolar: '18.00',
              valorPagoEmGuarani: '95000.00',
            }),
            contaDoCliente,
          ],
        }),
      }),
    );
    expect(screen.getByText('US$ 100,00 · Gs. 500.000')).toBeInTheDocument();
    expect(screen.getByText('US$ 18,00 · Gs. 95.000')).toBeInTheDocument();
  });

  it('os filtros mandam representante, situação e de quem é a conta', async () => {
    const m = servidor();
    const u = await abrirContas(m);
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.selectOptions(screen.getByLabelText('De quem é a conta'), 'VENDEDOR');
    await u.selectOptions(screen.getByLabelText('Situação'), 'EM_ABERTO');
    await waitFor(() =>
      expect(ultima(m, 'contasAReceber.listar')).toEqual({
        vendedorId: ID_VENDEDOR,
        nivel: 'VENDEDOR',
        situacao: 'EM_ABERTO',
      }),
    );
  });

  it('é só consulta: nenhum botão de registrar na lista', async () => {
    await abrirContas(servidor());
    expect(screen.queryByRole('button', { name: /Registrar/ })).toBeNull();
  });

  it('sem internet ao abrir: avisa e deixa tentar de novo', async () => {
    const m = servidor({ 'contasAReceber.listar': () => ({ ok: false, motivo: 'sem-conexao' }) });
    await abrir(m, 'Contas a receber');
    expect(await screen.findByText(/Sem conexão com a internet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});

describe('Recebimentos do representante', () => {
  async function abrirRecebimentos(m: ReturnType<typeof servidor>) {
    const u = await abrir(m, 'Recebimentos do representante');
    await screen.findByRole('heading', { name: 'Recebimentos do representante', level: 1 });
    await screen.findAllByText('Recebimento avulso', { selector: 'td' });
    return u;
  }

  it('lista com a situação de cada um (desfeito e estorno marcados)', async () => {
    await abrirRecebimentos(servidor());
    expect(screen.getByText('Pago no acerto')).toBeInTheDocument();
    expect(screen.getByText('Desfeito')).toBeInTheDocument();
    expect(screen.getAllByText('Estorno').length).toBeGreaterThan(0);
    expect(screen.getByText('-R$ 50,00')).toBeInTheDocument();
  });

  it('só o recebimento que vale tem Estornar recebimento', async () => {
    await abrirRecebimentos(servidor());
    expect(screen.getAllByRole('button', { name: /^Estornar o recebimento de/ })).toHaveLength(2);
  });

  it('registrar: representante, conta em aberto do representante, três formas e valor com ponto', async () => {
    const m = servidor();
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    const formas = within(screen.getByLabelText('Forma')).getAllByRole('option');
    expect(formas.map((o) => o.textContent)).toEqual(['Dinheiro', 'Transferência (PIX)', 'Boleto']);
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await waitFor(() =>
      expect(ultima(m, 'contasAReceber.listar')).toEqual({
        vendedorId: ID_VENDEDOR,
        nivel: 'VENDEDOR',
        situacao: 'EM_ABERTO',
      }),
    );
    const contas = within(await screen.findByLabelText('Conta a baixar')).getAllByRole('option');
    expect(contas.map((o) => o.textContent)).toEqual([
      'As contas em aberto, da mais antiga para a mais nova',
      'Vencimento 30/11/2026, em aberto R$ 400,00',
    ]);
    await u.selectOptions(screen.getByLabelText('Forma'), 'PIX');
    await u.type(screen.getByLabelText('Valor recebido'), '1.250,5');
    await irEVoltar(u, screen.getByLabelText('Valor recebido'));
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(1));
    const p = ultima(m, 'recebimentos.receber');
    expect(p).toMatchObject({ vendedorId: ID_VENDEDOR, forma: 'PIX', valor: '1250.50' });
    expect(Object.keys(p ?? {}).sort()).toEqual(['forma', 'id', 'valor', 'vendedorId']);
    expect(ehUuid(p?.id)).toBe(true);
    expect(await screen.findByText('Recebimento registrado.')).toBeInTheDocument();
  });

  it('com conta escolhida, manda a conta', async () => {
    const m = servidor();
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.selectOptions(await screen.findByLabelText('Conta a baixar'), ID_CONTA);
    await u.type(screen.getByLabelText('Valor recebido'), '10{Enter}');
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(1));
    expect(ultima(m, 'recebimentos.receber')).toMatchObject({ contaId: ID_CONTA, valor: '10.00' });
  });

  it('sem internet, a nova tentativa manda o mesmo id; depois de feito, o próximo recebimento tem id novo', async () => {
    let tentativas = 0;
    const m = servidor({
      'recebimentos.receber': () => {
        tentativas += 1;
        return tentativas === 1
          ? { ok: false, motivo: 'sem-conexao' }
          : { ok: true, dados: {}, criado: true };
      },
    });
    const u = await abrirRecebimentos(m);
    const preencher = async () => {
      await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
      await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
      await u.type(screen.getByLabelText('Valor recebido'), '10');
    };
    await preencher();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    expect(await screen.findByText(/Sem conexão com a internet/)).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(2));
    await screen.findByText('Recebimento registrado.');
    await preencher();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(3));
    const ids = chamadasDe(m, 'recebimentos.receber').map((c) => c.parametros?.id);
    expect(ids[1]).toBe(ids[0]);
    expect(ids[2]).not.toBe(ids[0]);
  });

  it('recusa representante e valor que faltam antes de mandar; mostra a recusa do servidor', async () => {
    const m = servidor({
      'recebimentos.receber': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        mensagem: 'Este representante não tem conta em aberto.',
      }),
    });
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    expect(await screen.findByText('Escolha o representante.')).toBeInTheDocument();
    expect(
      screen.getByText('Digite o valor recebido, em reais, maior que zero.'),
    ).toBeInTheDocument();
    expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(0);
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.type(screen.getByLabelText('Valor recebido'), '10');
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    expect(
      await screen.findByText('Este representante não tem conta em aberto.'),
    ).toBeInTheDocument();
  });

  it('estornar pede o motivo e manda o id do comando; o vencimento só aparece se o recebimento pagou um acerto', async () => {
    const m = servidor();
    const u = await abrirRecebimentos(m);
    await u.click(screen.getAllByRole('button', { name: /^Estornar o recebimento de/ })[0]!);
    expect(screen.queryByLabelText(/Novo vencimento/)).toBeNull();
    await u.click(screen.getByRole('button', { name: 'Estornar recebimento' }));
    expect(await screen.findByText('Diga o motivo de estornar o recebimento.')).toBeInTheDocument();
    await u.type(screen.getByLabelText('Motivo do estorno'), 'Não caiu na conta');
    await u.click(screen.getByRole('button', { name: 'Estornar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.estornar')).toHaveLength(1));
    const p = ultima(m, 'recebimentos.estornar');
    expect(p).toMatchObject({ id: ID_RECEBIMENTO, motivo: 'Não caiu na conta' });
    expect(ehUuid(p?.comandoId)).toBe(true);
    expect(p).not.toHaveProperty('vencimento');
    expect(await screen.findByText('Recebimento estornado.')).toBeInTheDocument();
  });

  it('estornar o que pagou o acerto deixa escolher o novo vencimento', async () => {
    const m = servidor();
    const u = await abrirRecebimentos(m);
    await u.click(screen.getAllByRole('button', { name: /^Estornar o recebimento de/ })[1]!);
    fireEvent.change(screen.getByLabelText(/Novo vencimento da conta/), {
      target: { value: '2026-12-01' },
    });
    await u.type(screen.getByLabelText('Motivo do estorno'), 'Errado');
    await u.click(screen.getByRole('button', { name: 'Estornar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.estornar')).toHaveLength(1));
    expect(ultima(m, 'recebimentos.estornar')).toMatchObject({
      id: ID_NO_ACERTO,
      vencimento: '2026-12-01',
    });
  });

  it('sem internet ao abrir: avisa e deixa tentar de novo', async () => {
    const m = servidor({ 'recebimentos.listar': () => ({ ok: false, motivo: 'sem-conexao' }) });
    await abrir(m, 'Recebimentos do representante');
    expect(await screen.findByText(/Sem conexão com a internet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  // --- em Guarani, Dólar ou Real (23/11/2026) ---

  const comCotacao = {
    'cotacao.hoje': () => ({
      ok: true as const,
      dados: {
        disponivel: true,
        cotacao: { dataCotacao: '2026-11-23', dolar: '5.50130000', guarani: '0.00089500' },
      },
    }),
  };

  it('sem cotação do dia: avisa e só deixa registrar em reais', async () => {
    const m = servidor();
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    expect(
      screen.getByText(
        'Ainda não há cotação do dia. Por enquanto, registre o recebimento em reais.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Moeda')).toBeNull();
  });

  it('em Guarani: mostra as três moedas antes de confirmar e manda só o valor em Guarani', async () => {
    const m = servidor(comCotacao);
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    const moedas = within(screen.getByLabelText('Moeda')).getAllByRole('option');
    expect(moedas.map((o) => o.textContent)).toEqual(['Real', 'Dólar', 'Guarani']);
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.selectOptions(screen.getByLabelText('Moeda'), 'GUARANI');
    await u.type(screen.getByLabelText('Valor recebido em Guarani'), '500.000');
    // Gs. 500.000 x 0,000895 = R$ 447,50; 447,50 / 5,5013 = US$ 81,34.
    expect(await screen.findByText('R$ 447,50')).toBeInTheDocument();
    expect(screen.getByText('US$ 81,34 · Gs. 500.000')).toBeInTheDocument();
    expect(screen.getByText(/Fica assim/)).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(1));
    const p = ultima(m, 'recebimentos.receber');
    expect(p).toMatchObject({
      vendedorId: ID_VENDEDOR,
      forma: 'DINHEIRO',
      moeda: 'GUARANI',
      valorNaMoeda: '500000',
      cotacaoData: '2026-11-23',
    });
    expect(p).not.toHaveProperty('valor');
  });

  it('com a cotação da loja: manda o id dela; se a dona mudou a cotação, busca a nova e refaz a conta sozinho', async () => {
    let cotacao: Record<string, unknown> = {
      id: 'c1000000-ceea-4672-a1b9-3a1a0f7c4d11',
      dataCotacao: '2026-11-23',
      dolar: '5.80000000',
      guarani: '0.00074074',
      guaranisPorReal: '1350.00000000',
      origem: 'DONA',
      vigenteDesde: '2026-11-23T13:15:00Z',
    };
    let tentativas = 0;
    const m = servidor({
      'cotacao.hoje': () => ({ ok: true, dados: { disponivel: true, cotacao } }),
      'recebimentos.receber': () => {
        tentativas += 1;
        if (tentativas === 1) {
          // Enquanto a janela estava aberta, a dona lançou outra cotação.
          cotacao = {
            ...cotacao,
            id: 'c2000000-ceea-4672-a1b9-3a1a0f7c4d22',
            dolar: '6.00000000',
            guarani: '0.00070000',
            guaranisPorReal: '1428.57000000',
            vigenteDesde: '2026-11-23T14:00:00Z',
          };
          return {
            ok: false,
            motivo: 'erro',
            status: 409,
            codigo: 'COTACAO_DO_RECEBIMENTO_MUDOU',
            mensagem:
              'A cotação mudou enquanto você digitava. Confira o valor em reais e grave de novo.',
          };
        }
        return { ok: true, dados: {}, criado: true };
      },
    });
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.selectOptions(screen.getByLabelText('Moeda'), 'GUARANI');
    await u.type(screen.getByLabelText('Valor recebido em Guarani'), '50.000.000');
    // Gs. 50.000.000 ÷ 1.350 = R$ 37.037,04 (a conta da cotação da loja).
    expect(await screen.findByText('R$ 37.037,04')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(1));
    expect(ultima(m, 'recebimentos.receber')).toMatchObject({
      moeda: 'GUARANI',
      valorNaMoeda: '50000000',
      cotacaoId: 'c1000000-ceea-4672-a1b9-3a1a0f7c4d11',
    });
    expect(ultima(m, 'recebimentos.receber')).not.toHaveProperty('cotacaoData');
    // O sistema recusou: a tela mostra a mensagem, busca a cotação nova e recalcula sozinha, com a janela aberta.
    expect(
      await screen.findByText(
        'A cotação mudou enquanto você digitava. Confira o valor em reais e grave de novo.',
      ),
    ).toBeInTheDocument();
    // Gs. 50.000.000 ÷ 1.428,57 = R$ 35.000,04.
    expect(await screen.findByText('R$ 35.000,04')).toBeInTheDocument();
    // A dona só confere e clica de novo: agora vai com o id da cotação nova.
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(2));
    expect(ultima(m, 'recebimentos.receber')).toMatchObject({
      cotacaoId: 'c2000000-ceea-4672-a1b9-3a1a0f7c4d22',
    });
  });

  it('em Guarani com vírgula: explica que o Guarani não tem centavos e não manda', async () => {
    const m = servidor(comCotacao);
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.selectOptions(screen.getByLabelText('Moeda'), 'GUARANI');
    await u.type(screen.getByLabelText('Valor recebido em Guarani'), '500,5');
    expect(
      screen.getByText('Digite o valor em Guarani, sem vírgula: o Guarani não tem centavos.'),
    ).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(0);
  });

  it('em Dólar: manda a moeda e o valor em Dólar', async () => {
    const m = servidor(comCotacao);
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.selectOptions(screen.getByLabelText('Moeda'), 'DOLAR');
    await u.type(screen.getByLabelText('Valor recebido em Dólar'), '100');
    expect(await screen.findByText('R$ 550,13')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(1));
    expect(ultima(m, 'recebimentos.receber')).toMatchObject({
      moeda: 'DOLAR',
      valorNaMoeda: '100.00',
    });
  });

  it('em Real com cotação: igual a antes, sem moeda no pedido', async () => {
    const m = servidor(comCotacao);
    const u = await abrirRecebimentos(m);
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await u.selectOptions(screen.getByLabelText('Representante'), ID_VENDEDOR);
    await u.type(screen.getByLabelText('Valor recebido'), '10');
    await u.click(screen.getByRole('button', { name: 'Registrar recebimento' }));
    await waitFor(() => expect(chamadasDe(m, 'recebimentos.receber')).toHaveLength(1));
    const p = ultima(m, 'recebimentos.receber');
    expect(Object.keys(p ?? {}).sort()).toEqual(['forma', 'id', 'valor', 'vendedorId']);
  });

  it('a lista mostra as três moedas que o sistema mandou e "Recebido em" na moeda digitada', async () => {
    const m = servidor({
      'recebimentos.listar': () => ({
        ok: true,
        dados: [
          recebimento({
            valor: '447.50',
            moeda: 'GUARANI',
            valorNaMoeda: '500000',
            dolar: '81.34',
            guarani: '500000',
            dataCotacao: '2026-11-23',
          }),
        ],
      }),
    });
    await abrirRecebimentos(m);
    expect(screen.getByText('R$ 447,50')).toBeInTheDocument();
    expect(screen.getByText('US$ 81,34 · Gs. 500.000')).toBeInTheDocument();
    expect(screen.getByText('Recebido em Gs. 500.000')).toBeInTheDocument();
    expect(
      screen.getByText('Dólar e Guarani pela cotação do Banco Central do dia de cada recebimento.'),
    ).toBeInTheDocument();
  });
});

/** Sai do campo, volta e sai de novo (a máscara de dinheiro aparece ao sair): o que se envia não pode mudar. */
async function irEVoltar(u: ReturnType<typeof userEvent.setup>, campo: HTMLElement): Promise<void> {
  await u.tab();
  await u.click(campo);
  await u.tab();
}
