import { describe, expect, it } from 'vitest';
import { conferirParametros } from './validacao-parametros';

const ID = '8f14e45f-ceea-4672-a1b9-3a1a0f7c4d11';

describe('conferência dos dados de cada operação', () => {
  it('lista de usuários: padrão, filtros e limites', () => {
    expect(conferirParametros('usuarios.listar', undefined)).toEqual({
      operacao: 'usuarios.listar',
      lista: { pagina: 0, tamanho: 20 },
    });
    expect(
      conferirParametros('usuarios.listar', {
        busca: 'maria',
        perfil: 'ADMIN',
        ativo: false,
        pagina: 2,
        tamanho: 50,
      }),
    ).toEqual({
      operacao: 'usuarios.listar',
      lista: { busca: 'maria', perfil: 'ADMIN', ativo: false, pagina: 2, tamanho: 50 },
    });
    for (const ruim of [
      { tamanho: 101 },
      { tamanho: 0 },
      { pagina: -1 },
      { pagina: 1.5 },
      { perfil: 'ROOT' },
      { ativo: 'sim' },
      { busca: 'x'.repeat(201) },
    ]) {
      expect(conferirParametros('usuarios.listar', ruim)).toBeNull();
    }
  });

  it('trocar o login de um usuário', () => {
    expect(
      conferirParametros('usuarios.trocarLogin', { id: ID, login: 'lucy', version: 2 }),
    ).toEqual({ operacao: 'usuarios.trocarLogin', troca: { id: ID, login: 'lucy', version: 2 } });
    expect(
      conferirParametros('usuarios.trocarLogin', { id: 'x', login: 'lucy', version: 2 }),
    ).toBeNull();
    expect(conferirParametros('usuarios.trocarLogin', { id: ID, login: 'lucy' })).toBeNull();
    expect(
      conferirParametros('usuarios.trocarLogin', { id: ID, login: 'lucy', version: -1 }),
    ).toBeNull();
    expect(conferirParametros('usuarios.trocarLogin', { id: ID, login: 7, version: 1 })).toBeNull();
  });

  it('criar e editar usuário', () => {
    expect(
      conferirParametros('usuarios.criar', { nome: 'Ana', login: 'ana', perfil: 'ADMIN' }),
    ).toEqual({ operacao: 'usuarios.criar', novo: { nome: 'Ana', login: 'ana', perfil: 'ADMIN' } });
    expect(
      conferirParametros('usuarios.editar', {
        id: ID,
        nome: 'Ana',
        perfil: 'VENDEDOR',
        vendedorId: ID,
        version: 3,
      }),
    ).toEqual({
      operacao: 'usuarios.editar',
      editado: { id: ID, nome: 'Ana', perfil: 'VENDEDOR', vendedorId: ID, version: 3 },
    });
    expect(
      conferirParametros('usuarios.editar', { id: ID, nome: 'Ana', perfil: 'ADMIN' }),
    ).toBeNull();
    expect(
      conferirParametros('usuarios.criar', {
        nome: 'Ana',
        login: 'ana',
        perfil: 'ADMIN',
        vendedorId: 'x',
      }),
    ).toBeNull();
  });

  it('ações por identificador', () => {
    for (const op of [
      'usuarios.desativar',
      'usuarios.reativar',
      'usuarios.redefinirSenha',
    ] as const) {
      expect(conferirParametros(op, { id: ID })).toEqual({ operacao: op, id: ID });
      expect(conferirParametros(op, { id: 'abc' })).toBeNull();
      expect(conferirParametros(op, undefined)).toBeNull();
    }
  });

  it('conversão: valor em reais como texto decimal com ponto, nunca número', () => {
    // A dona pode mudar só o Dólar ou só o Guarani (24/11/2026); as duas vazias, não.
    expect(conferirParametros('cotacao.gravar', { usd: '5.85' })).toEqual({
      operacao: 'cotacao.gravar',
      usd: '5.85',
    });
    expect(conferirParametros('cotacao.previa', { guaranisPorReal: '1400' })).toEqual({
      operacao: 'cotacao.previa',
      guaranisPorReal: '1400',
    });
    expect(conferirParametros('cotacao.gravar', {})).toBeNull();
    expect(conferirParametros('cotacao.previa', { usd: '', guaranisPorReal: '' })).toBeNull();
    expect(conferirParametros('cotacao.gravar', { usd: 'abc' })).toBeNull();
    expect(conferirParametros('cotacao.converter', { valorEmReais: '1234.56' })).toEqual({
      operacao: 'cotacao.converter',
      valorEmReais: '1234.56',
    });
    expect(
      conferirParametros('cotacao.converter', { valorEmReais: '10.00', data: '2026-11-06' }),
    ).toEqual({ operacao: 'cotacao.converter', valorEmReais: '10.00', data: '2026-11-06' });
    for (const ruim of [
      { valorEmReais: 10 },
      { valorEmReais: '10,00' },
      { valorEmReais: '1.234' },
      { valorEmReais: '10.00', data: '06/11/2026' },
    ]) {
      expect(conferirParametros('cotacao.converter', ruim)).toBeNull();
    }
  });

  it('consultas sem dados aceitam só objeto (ou nada)', () => {
    expect(conferirParametros('avisos.listar', undefined)).toEqual({ operacao: 'avisos.listar' });
    expect(conferirParametros('cotacao.hoje', {})).toEqual({ operacao: 'cotacao.hoje' });
    expect(conferirParametros('conciliacoes.conferir', undefined)).toEqual({
      operacao: 'conciliacoes.conferir',
    });
    expect(conferirParametros('conciliacoes.conferir', 'texto')).toBeNull();
    expect(conferirParametros('vendedores.escolha', 'texto')).toBeNull();
    expect(conferirParametros('vendedores.escolha', [])).toBeNull();
  });
});

describe('cadastros básicos', () => {
  it('lista com busca e página', () => {
    expect(conferirParametros('clientes.listar', { busca: 'ana', pagina: 1, tamanho: 20 })).toEqual(
      {
        operacao: 'clientes.listar',
        cadastro: 'clientes',
        acao: 'listar',
        lista: { busca: 'ana', pagina: 1, tamanho: 20 },
      },
    );
    expect(conferirParametros('clientes.listar', { tamanho: 101 })).toBeNull();
    expect(conferirParametros('clientes.listar', { pagina: -1 })).toBeNull();
  });

  it('lista aceita situação (ATIVOS, INATIVOS, TODOS) e recusa outra; semanas não têm', () => {
    expect(conferirParametros('pracas.listar', { situacao: 'TODOS' })).toMatchObject({
      lista: { situacao: 'TODOS' },
    });
    expect(conferirParametros('pracas.listar', { situacao: 'QUALQUER' })).toBeNull();
    expect(conferirParametros('semanas.listar', { situacao: 'ATIVOS' })).toBeNull();
  });

  it('inativar e reativar: só id e versão; semanas não têm', () => {
    for (const nome of [
      'fornecedores',
      'categorias',
      'pracas',
      'restricoes',
      'clientes',
    ] as const) {
      expect(conferirParametros(`${nome}.inativar`, { id: ID, version: 3 })).toMatchObject({
        id: ID,
        acao: 'inativar',
        corpo: { version: 3 },
      });
      expect(conferirParametros(`${nome}.reativar`, { id: ID })).toMatchObject({ id: ID });
      expect(conferirParametros(`${nome}.inativar`, { id: 'x', version: 3 })).toBeNull();
      expect(conferirParametros(`${nome}.inativar`, { id: ID, version: 'a' })).toBeNull();
      expect(conferirParametros(`${nome}.inativar`, { id: ID, nome: 'x' })).toBeNull();
    }
    expect(conferirParametros('semanas.inativar', { id: ID })).toBeNull();
  });

  it('cliente aceita data de nascimento no formato ISO e recusa outro', () => {
    expect(
      conferirParametros('clientes.criar', { nome: 'Ana', dataNascimento: '1990-05-17' }),
    ).toMatchObject({ corpo: { dataNascimento: '1990-05-17' } });
    expect(
      conferirParametros('clientes.criar', { nome: 'Ana', dataNascimento: '17/05/1990' }),
    ).toBeNull();
  });

  it('cria só com campos conhecidos e do tipo certo', () => {
    const ok = conferirParametros('fornecedores.criar', {
      razaoSocial: 'Ouro Fino',
      endereco: { cidade: 'Foz' },
    });
    expect(ok).toMatchObject({ corpo: { razaoSocial: 'Ouro Fino', endereco: { cidade: 'Foz' } } });
    expect(conferirParametros('fornecedores.criar', { razaoSocial: 'A', preco: '1' })).toBeNull();
    expect(conferirParametros('fornecedores.criar', { razaoSocial: 1 })).toBeNull();
    expect(
      conferirParametros('fornecedores.criar', { razaoSocial: 'A', endereco: { rua: 'x' } }),
    ).toBeNull();
    expect(
      conferirParametros('categorias.criar', { nome: 'A', endereco: { cidade: 'x' } }),
    ).toBeNull();
  });

  it('só categorias, semanas e clientes aceitam id do aplicativo', () => {
    expect(conferirParametros('categorias.criar', { nome: 'A', id: ID })).not.toBeNull();
    expect(conferirParametros('pracas.criar', { nome: 'A', id: ID })).toBeNull();
    expect(conferirParametros('categorias.criar', { nome: 'A', id: 'abc' })).toBeNull();
  });

  it('semana confere número, datas e situação', () => {
    const base = { numero: 12, inicio: '2026-11-09', fim: '2026-11-15', situacao: 'ABERTA' };
    expect(conferirParametros('semanas.criar', base)).not.toBeNull();
    expect(conferirParametros('semanas.criar', { ...base, inicio: '09/11/2026' })).toBeNull();
    expect(conferirParametros('semanas.criar', { ...base, situacao: 'X' })).toBeNull();
    expect(conferirParametros('semanas.criar', { ...base, numero: 1.5 })).toBeNull();
  });

  it('editar e excluir exigem identificador; editar exige a versão lida', () => {
    expect(conferirParametros('pracas.editar', { id: ID, nome: 'A', version: 2 })).toMatchObject({
      id: ID,
      corpo: { nome: 'A', version: 2 },
    });
    expect(conferirParametros('pracas.editar', { id: ID, nome: 'A' })).toBeNull();
    expect(conferirParametros('pracas.editar', { id: 'x', nome: 'A', version: 1 })).toBeNull();
    expect(conferirParametros('pracas.excluir', { id: ID })).toMatchObject({ id: ID });
    expect(conferirParametros('pracas.excluir', {})).toBeNull();
  });

  it('texto grande demais é recusado', () => {
    expect(conferirParametros('categorias.criar', { nome: 'a'.repeat(101) })).toBeNull();
  });

  it('painel da semana: filtros opcionais, ids e situação conferidos', () => {
    expect(conferirParametros('painel.semanal', undefined)).toEqual({ operacao: 'painel.semanal' });
    expect(
      conferirParametros('painel.semanal', {
        semana: ID,
        vendedor: ID,
        praca: ID,
        situacao: 'EM_ACERTO',
      }),
    ).toEqual({
      operacao: 'painel.semanal',
      semana: ID,
      vendedor: ID,
      praca: ID,
      situacao: 'EM_ACERTO',
    });
    expect(conferirParametros('painel.semanal', { vendedor: '' })).toEqual({
      operacao: 'painel.semanal',
    });
    for (const ruim of [{ semana: 'x' }, { vendedor: 1 }, { praca: 'a' }, { situacao: 'TUDO' }]) {
      expect(conferirParametros('painel.semanal', ruim)).toBeNull();
    }
  });
});
