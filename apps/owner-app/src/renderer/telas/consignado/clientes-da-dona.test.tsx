// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  EstadoDaSessao,
  PedidoDeChamada,
  PonteDoCorona,
  ResultadoDeChamada,
} from '../../../shared/ponte';
import { App } from '../../App';
import { ES_TEXTOS_DE_CONSIGNADO } from '../../idioma/es/consignado';
import { TEXTOS } from '../../textos';
import { TEXTOS_DE_CONSIGNADO } from '../../textos-consignado';

// O navegador de teste não desenha imagens: a conversão para JPEG devolve os bytes do próprio arquivo.
vi.mock('../../nucleo/foto-de-arquivo', () => ({
  jpegDoArquivo: (arquivo: File) =>
    Promise.resolve(arquivo.name.endsWith('.txt') ? null : new TextEncoder().encode(arquivo.name)),
}));

const T = TEXTOS_DE_CONSIGNADO.clientes;
const F = T.formulario;
const ID_VEND = '2c4e28ba-2fa1-41d3-b9a5-2c3a9a8f6b33';
const ID_CLIENTE = '5f6a28ba-2fa1-41d3-b9a5-2c3a9a8f6b66';
const ID_OUTRA = '6a7b28ba-2fa1-41d3-b9a5-2c3a9a8f6b77';

type Manipulador = (p: PedidoDeChamada) => ResultadoDeChamada | Promise<ResultadoDeChamada>;

const pagina = (itens: unknown[]) => ({
  ok: true as const,
  dados: { itens, pagina: 0, tamanho: 20, total: itens.length },
});

const ficha = {
  clienteId: ID_CLIENTE,
  nome: 'Rosa Benítez',
  pendencia: 0,
  notas: [],
  pecasComEle: [],
  cadastro: {
    telefone: '0983111222',
    whatsapp: '',
    endereco: 'Calle Palma, 123',
    documento: '4.555',
    documentoTipo: 'CI',
    indicadoPor: '',
    comoConheceu: '',
    representante: 'Joana Representante',
    temFoto: true,
    temFotoDoDocumentoFrente: true,
    temFotoDoDocumentoVerso: true,
  },
};

const cadastro = {
  id: ID_CLIENTE,
  version: 4,
  nome: 'Rosa Benítez',
  telefone: '0983111222',
  whatsapp: null,
  endereco: {
    logradouro: 'Calle Palma',
    numero: '123',
    complemento: null,
    bairro: 'Centro',
    cidade: 'Pedro Juan',
    uf: 'Amambay',
    cep: null,
  },
  observacoes: null,
  vendedorResponsavelId: ID_VEND,
  documento: '4.555',
  documentoTipo: 'CI',
  indicadoPorClienteId: null,
  indicadoPorNome: 'Ana',
  comoConheceu: null,
  comissaoPercentual: 35,
};

function montar(manipuladores: Record<string, Manipulador> = {}) {
  const chamadas: PedidoDeChamada[] = [];
  const padrao: Record<string, Manipulador> = {
    'avisos.listar': () => ({ ok: true, dados: { avisos: [] } }),
    'cotacao.hoje': () => ({ ok: true, dados: { disponivel: false } }),
    'painel.semanal': () => ({ ok: false, motivo: 'erro' }),
    'telas.ler': () => ({ ok: true, dados: { acertoDoVendedorVisivel: false } }),
    'vendedores.escolha': () =>
      pagina([{ id: ID_VEND, nome: 'Joana Representante', codigo: 7, ativo: true }]),
    'clientes.listar': () =>
      pagina([{ id: ID_CLIENTE, version: 4, nome: 'Rosa Benítez', ativo: true }]),
    'consignado.cliente': () => ({ ok: true, dados: ficha }),
    'consignado.clienteCadastro': () => ({ ok: true, dados: cadastro }),
    'consignado.clientesDoRepresentante': () => ({
      ok: true,
      dados: [
        { id: ID_OUTRA, nome: 'Maria Antiga', documento: 'CI 999' },
        { id: ID_CLIENTE, nome: 'Rosa Benítez', documento: '4.555' },
      ],
    }),
    'consignado.clienteRegistrar': (p) => ({
      ok: true,
      dados: { id: (p.parametros as { id: string }).id, version: 1 },
      criado: true,
    }),
    'consignado.clienteCorrigir': () => ({ ok: true, dados: { id: ID_CLIENTE, version: 5 } }),
    'consignado.clienteTrocarFoto': () => ({ ok: true, dados: null }),
    ...manipuladores,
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
  const de = (operacao: string) => chamadas.filter((c) => c.operacao === operacao);
  return { ponte, chamadas, de };
}

async function abrirClientes(m: ReturnType<typeof montar>) {
  const u = userEvent.setup();
  render(<App ponte={m.ponte} />);
  const menu = await screen.findByRole('navigation', { name: TEXTOS.menu.rotulo });
  await u.click(within(menu).getByRole('button', { name: TEXTOS_DE_CONSIGNADO.menu.clientes }));
  return u;
}

type Usuario = ReturnType<typeof userEvent.setup>;

const campo = (rotulo: string) => screen.getByLabelText(new RegExp(`^${escapar(rotulo)}( \\*)?$`));
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function preencher(u: Usuario) {
  await u.type(campo(F.nome), 'Lucía Gómez');
  await u.type(campo(F.telefone), '0983 222 333');
  await u.type(campo(F.enderecoLogradouro), 'Calle Brasil');
  await u.type(campo(F.enderecoNumero), '50');
  await u.type(campo(F.enderecoBairro), 'Centro');
  await u.type(campo(F.enderecoCidade), 'Pedro Juan');
  await u.type(campo(F.enderecoUf), 'Amambay');
}

async function escolherFotos(u: Usuario) {
  await u.upload(campo(F.fotoCliente), new File(['a'], 'rosto.jpg', { type: 'image/jpeg' }));
  await u.upload(campo(F.fotoFrente), new File(['b'], 'frente.jpg', { type: 'image/jpeg' }));
  await u.upload(campo(F.fotoVerso), new File(['c'], 'verso.jpg', { type: 'image/jpeg' }));
}

async function abrirFormularioNovo(m: ReturnType<typeof montar>) {
  const u = await abrirClientes(m);
  await u.click(await screen.findByRole('button', { name: T.registrar }));
  await screen.findByRole('heading', { name: F.tituloNovo });
  return u;
}

beforeEach(() => {
  window.location.hash = '';
  URL.createObjectURL = vi.fn(() => 'blob:foto');
  URL.revokeObjectURL = vi.fn();
});

describe('Lista de clientes dos representantes', () => {
  it('com mais de 50 clientes dá para passar de página, e a busca volta à primeira', async () => {
    const m = montar({
      'clientes.listar': (p) => {
        const n = (p.parametros as { pagina: number }).pagina;
        return {
          ok: true,
          dados: {
            itens: [{ id: ID_CLIENTE, version: 1, nome: `Cliente da página ${n + 1}` }],
            pagina: n,
            tamanho: 50,
            total: 60,
          },
        };
      },
    });
    const u = await abrirClientes(m);
    await screen.findByText('Cliente da página 1');
    await u.click(screen.getByRole('button', { name: TEXTOS.lista.proxima }));
    await screen.findByText('Cliente da página 2');
    await u.type(screen.getByLabelText(T.buscar), 'Ro');
    await waitFor(() =>
      expect(m.de('clientes.listar').at(-1)!.parametros).toMatchObject({ busca: 'Ro', pagina: 0 }),
    );
  });
});

describe('A dona registra a cliente de um representante (§23.5)', () => {
  it('manda o representante escolhido, o cadastro e as três fotos, e abre a ficha', async () => {
    const m = montar();
    const u = await abrirFormularioNovo(m);
    await u.selectOptions(await screen.findByLabelText(`${F.representante} *`), ID_VEND);
    await preencher(u);
    await escolherFotos(u);
    await u.click(screen.getByRole('button', { name: F.salvar }));

    await screen.findByText(F.salvo);
    const pedido = m.de('consignado.clienteRegistrar')[0]!.parametros as Record<string, unknown>;
    expect(pedido).toMatchObject({
      vendedorId: ID_VEND,
      nome: 'Lucía Gómez',
      telefone: '0983222333',
      enderecoLogradouro: 'Calle Brasil',
      enderecoNumero: '50',
      enderecoBairro: 'Centro',
      enderecoCidade: 'Pedro Juan',
      enderecoUf: 'Amambay',
    });
    expect(pedido.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(new TextDecoder().decode(pedido.foto as Uint8Array)).toBe('rosto.jpg');
    expect(new TextDecoder().decode(pedido.fotoDocumentoVerso as Uint8Array)).toBe('verso.jpg');
  });

  it('sem os obrigatórios ou sem uma foto, avisa e não manda nada', async () => {
    const m = montar();
    const u = await abrirFormularioNovo(m);
    await u.click(screen.getByRole('button', { name: F.salvar }));
    expect(await screen.findByText(F.faltaRepresentante)).toBeInTheDocument();
    await u.selectOptions(screen.getByLabelText(`${F.representante} *`), ID_VEND);
    await u.click(screen.getByRole('button', { name: F.salvar }));
    expect(await screen.findByText(F.faltaObrigatorio)).toBeInTheDocument();
    await preencher(u);
    await u.click(screen.getByRole('button', { name: F.salvar }));
    expect(await screen.findByText(F.faltaFoto)).toBeInTheDocument();
    expect(m.de('consignado.clienteRegistrar')).toHaveLength(0);
  });

  it('o formulário da cliente não tem Comissão (a regra é a mesma para todas, issue 283)', async () => {
    const m = montar();
    await abrirFormularioNovo(m);
    expect(screen.queryByLabelText(/comiss/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /comiss/i })).not.toBeInTheDocument();
  });

  it('documento repetido na lista do representante avisa e deixa salvar', async () => {
    const m = montar();
    const u = await abrirFormularioNovo(m);
    await u.selectOptions(await screen.findByLabelText(`${F.representante} *`), ID_VEND);
    await preencher(u);
    await u.type(campo(F.documento), 'ci 999');
    expect(await screen.findByText(F.documentoRepetido('Maria Antiga'))).toBeInTheDocument();
    await escolherFotos(u);
    await u.click(screen.getByRole('button', { name: F.salvar }));
    await screen.findByText(F.salvo);
    expect(m.de('consignado.clienteRegistrar')).toHaveLength(1);
  });

  it('a cédula repetida é reconhecida com ou sem pontos', async () => {
    const m = montar({
      'consignado.clientesDoRepresentante': () => ({
        ok: true,
        dados: [{ id: ID_OUTRA, nome: 'Maria Antiga', documento: '1.234.567' }],
      }),
    });
    const u = await abrirFormularioNovo(m);
    await u.selectOptions(await screen.findByLabelText(`${F.representante} *`), ID_VEND);
    await u.type(campo(F.documento), '1234567');
    expect(await screen.findByText(F.documentoRepetido('Maria Antiga'))).toBeInTheDocument();
  });

  it('arquivo que não é imagem é avisado na hora', async () => {
    const m = montar();
    const u = userEvent.setup({ applyAccept: false });
    await abrirFormularioNovo(m);
    await u.upload(campo(F.fotoCliente), new File(['x'], 'conta.txt', { type: 'text/plain' }));
    expect(await screen.findByText(F.arquivoNaoServe)).toBeInTheDocument();
  });

  it('sem representante ativo, diz o que fazer e leva ao cadastro', async () => {
    const m = montar({ 'vendedores.escolha': () => pagina([]) });
    const u = await abrirFormularioNovo(m);
    expect(await screen.findByText(F.semRepresentante)).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: F.cadastrarRepresentante }));
    expect(window.location.hash).toBe('#/pessoas/vendedores');
  });

  it('sem internet, mantém o que foi digitado e manda o mesmo identificador de novo', async () => {
    let vez = 0;
    const m = montar({
      'consignado.clienteRegistrar': (p) =>
        vez++ === 0
          ? { ok: false, motivo: 'sem-conexao' }
          : { ok: true, dados: { id: (p.parametros as { id: string }).id, version: 1 } },
    });
    const u = await abrirFormularioNovo(m);
    await u.selectOptions(await screen.findByLabelText(`${F.representante} *`), ID_VEND);
    await preencher(u);
    await escolherFotos(u);
    await u.click(screen.getByRole('button', { name: F.salvar }));
    expect(await screen.findByText(TEXTOS.semConexao.texto)).toBeInTheDocument();
    expect(campo(F.nome)).toHaveValue('Lucía Gómez');
    await u.click(screen.getByRole('button', { name: F.salvar }));
    await screen.findByText(F.salvo);
    const [a, b] = m.de('consignado.clienteRegistrar');
    expect((a!.parametros as { id: string }).id).toBe((b!.parametros as { id: string }).id);
  });
});

describe('A dona corrige o cadastro pela ficha', () => {
  async function abrirCorrecao(m: ReturnType<typeof montar>) {
    const u = await abrirClientes(m);
    await u.click(await screen.findByRole('button', { name: T.abrirDe('Rosa Benítez') }));
    await u.click(await screen.findByRole('button', { name: T.alterar }));
    await screen.findByRole('heading', { name: F.tituloEditar });
    await waitFor(() => expect(campo(F.nome)).toHaveValue('Rosa Benítez'));
    return u;
  }

  it('manda a versão lida, o cadastro corrigido e só a foto trocada', async () => {
    const m = montar();
    const u = await abrirCorrecao(m);
    // O representante não muda: aparece só o nome.
    expect(screen.queryByLabelText(`${F.representante} *`)).toBeNull();
    expect(screen.getByText('Joana Representante')).toBeInTheDocument();
    await u.clear(campo(F.enderecoNumero));
    await u.type(campo(F.enderecoNumero), '456');
    await u.upload(campo(F.fotoFrente), new File(['b'], 'nova.jpg', { type: 'image/jpeg' }));
    await u.click(screen.getByRole('button', { name: F.salvar }));

    await screen.findByText(F.atualizado);
    expect(m.de('consignado.clienteCorrigir')[0]!.parametros).toMatchObject({
      id: ID_CLIENTE,
      version: 4,
      nome: 'Rosa Benítez',
      enderecoNumero: '456',
      documento: '4.555',
      documentoTipo: 'CI',
      indicadoPorNome: 'Ana',
    });
    expect(m.de('consignado.clienteTrocarFoto')).toHaveLength(1);
    expect(m.de('consignado.clienteTrocarFoto')[0]!.parametros).toMatchObject({
      id: ID_CLIENTE,
      tipo: 'documento-frente',
    });
  });

  it('se outra pessoa mudou o cadastro, avisa e o botão busca de novo', async () => {
    const m = montar({
      'consignado.clienteCorrigir': () => ({
        ok: false,
        motivo: 'erro',
        status: 409,
        codigo: 'CADASTRO_ALTERADO',
        mensagem: 'Este cadastro foi alterado por outra pessoa.',
      }),
    });
    const u = await abrirCorrecao(m);
    await u.click(screen.getByRole('button', { name: F.salvar }));
    expect(
      await screen.findByText('Este cadastro foi alterado por outra pessoa.'),
    ).toBeInTheDocument();
    const antes = m.de('consignado.clienteCadastro').length;
    await u.click(screen.getByRole('button', { name: TEXTOS.lista.atualizar }));
    await waitFor(() => expect(m.de('consignado.clienteCadastro').length).toBe(antes + 1));
  });

  it('se uma foto não subir, o cadastro fica salvo e dá para tentar de novo', async () => {
    let vez = 0;
    const m = montar({
      'consignado.clienteTrocarFoto': () =>
        vez++ === 0 ? { ok: false, motivo: 'sem-conexao' } : { ok: true, dados: null },
    });
    const u = await abrirCorrecao(m);
    await u.upload(campo(F.fotoCliente), new File(['b'], 'nova.jpg', { type: 'image/jpeg' }));
    await u.click(screen.getByRole('button', { name: F.salvar }));
    expect(await screen.findByText(F.fotoNaoSubiu)).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: F.salvar }));
    await screen.findByText(F.atualizado);
    expect(m.de('consignado.clienteTrocarFoto')).toHaveLength(2);
  });

  it('em espanhol: os botões são "Registrar cliente" e "Cambiar el registro"', () => {
    expect(ES_TEXTOS_DE_CONSIGNADO.clientes.registrar).toBe('Registrar cliente');
    expect(ES_TEXTOS_DE_CONSIGNADO.clientes.alterar).toBe('Cambiar el registro');
  });
});
