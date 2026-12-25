import { describe, expect, it } from 'vitest';
import { lerCsv, lerXlsx } from '../planilha';
import { RELATORIOS } from '../relatorios';
import { gerarCsv } from './csv';
import { montarGrade } from './grade';
import { gerarPdf } from './pdf';
import { gerarXlsx } from './xlsx';

const grade = () =>
  montarGrade({
    loja: 'Corona Semijoias',
    titulo: 'Fornecedores',
    filtros: [],
    geradoEm: '10/11/2026 às 09:30',
    geradoPor: 'Maria',
    linhaDaCotacao: null,
    dataDaCotacao: null,
    cotacao: null,
    colunas: [
      { chave: 'telefone', titulo: 'Telefone', tipo: 'telefone' },
      { chave: 'cnpj', titulo: 'CNPJ', tipo: 'cnpj' },
    ],
    linhas: [{ telefone: '0981123456', cnpj: '11222333000181' }],
    totais: [],
    totaisDeValor: {},
  });

describe('celular e CNPJ nos arquivos', () => {
  it('o PDF sai formatado', () => {
    const pdf = new TextDecoder('latin1').decode(gerarPdf(grade()));
    expect(pdf).toContain('0981 123 456');
    expect(pdf).toContain('11.222.333/0001-81');
  });

  it('a planilha continua como está gravado', async () => {
    const csv = lerCsv(gerarCsv(grade()));
    const xlsx = await lerXlsx(gerarXlsx(grade()));
    for (const lido of [csv, xlsx]) {
      const tudo = JSON.stringify(lido);
      expect(tudo).toContain('0981123456');
      expect(tudo).toContain('11222333000181');
      expect(tudo).not.toContain('0981 123 456');
    }
  });

  it('os relatórios de cadastro marcam as colunas de telefone e CNPJ', () => {
    const tipos = (nome: 'clientes' | 'fornecedores' | 'aniversariantes') =>
      Object.fromEntries(RELATORIOS[nome].colunas.map((c) => [c.chave, c.tipo]));
    expect(tipos('clientes')).toMatchObject({ telefone: 'telefone', whatsapp: 'telefone' });
    expect(tipos('fornecedores')).toMatchObject({ telefone: 'telefone', cnpj: 'cnpj' });
    expect(tipos('aniversariantes')).toMatchObject({ telefone: 'telefone', whatsapp: 'telefone' });
  });
});
