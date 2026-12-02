import { describe, expect, it } from 'vitest';
import { DEFINICOES } from '../cadastros/definicoes';
import { CAMPOS_DA_TELA_DAS_ABAS, CAMPOS_DO_CADASTRO } from './campos';

const larguraDe = (campos: { nome: string; largura?: string }[], nome: string) =>
  campos.find((c) => c.nome === nome)?.largura;

describe('Arrumação dos formulários na grade (revisão 3, seção 3.1)', () => {
  it('ficha, aba Cadastro: nome inteiro, telefones lado a lado e três blocos', () => {
    expect(larguraDe(CAMPOS_DO_CADASTRO, 'nome')).toBe('inteira');
    expect(larguraDe(CAMPOS_DO_CADASTRO, 'telefone1')).toBe('terco');
    expect(larguraDe(CAMPOS_DO_CADASTRO, 'rgUf')).toBe('data');
    const blocos = CAMPOS_DO_CADASTRO.map((c) => c.bloco).filter(
      (b, i, todos) => b !== todos[i - 1],
    );
    expect(blocos).toEqual(['dadosPessoais', 'contato', 'consignado']);
  });

  it('endereço: rua larga, número e CEP estreitos, valor com "R$"', () => {
    const e = CAMPOS_DA_TELA_DAS_ABAS.endereco;
    expect(e[0]?.nome).toBe('logradouro');
    expect(e[1]?.nome).toBe('numero');
    expect(larguraDe(e, 'logradouro')).toBe('larga');
    expect(larguraDe(e, 'numero')).toBe('estreita');
    expect(larguraDe(e, 'cep')).toBe('estreita');
    expect(larguraDe(e, 'valorResidencia')).toBe('valor');
  });

  it('fornecedor e cliente: nome inteiro, documento e telefones na metade, endereço como na ficha', () => {
    const f = DEFINICOES.fornecedores.campos;
    expect(larguraDe(f, 'razaoSocial')).toBe('inteira');
    expect(larguraDe(f, 'telefone')).toBe('metade');
    const c = DEFINICOES.clientes.campos;
    expect(c[0]?.nome).toBe('nome');
    expect(larguraDe(c, 'documentoTipo')).toBe('data');
    expect(c.find((x) => x.endereco && x.nome === 'numero')?.largura).toBe('estreita');
  });
});
