import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// A janela da loja é de 1366 x 768 (Revisão 2, item 3.2). O jsdom não mede largura, então o teste confere que as
// regras que fazem as tabelas caberem continuam no CSS; a marcação da coluna é conferida no teste da Tabela.
const css = readFileSync(new URL('./estilos.css', import.meta.url), 'utf8');

describe('tabelas em telas de 1366 px', () => {
  it('a coluna de ações fica presa à direita, com fundo próprio', () => {
    const regra = /\.gestao-tela \.cs-tabela \.cs-acoes \{[^}]*\}/.exec(css)?.[0] ?? '';
    expect(regra).toContain('position: sticky');
    expect(regra).toContain('right: 0');
    expect(regra).toContain('background');
  });

  it('o título da coluna presa tem fundo próprio, mesmo com o cabeçalho transparente das outras colunas', () => {
    const transparente = css.indexOf(":root[data-app='gestao'] .gestao-tela .cs-tabela th {");
    const preso = css.indexOf(":root[data-app='gestao'] .gestao-tela .cs-tabela th.cs-acoes {");
    expect(preso).toBeGreaterThan(transparente);
    expect(css.slice(preso, css.indexOf('}', preso))).toContain('background: var(--cor-fundo)');
  });

  it('em janela estreita as células têm menos respiro e o botão da linha pode quebrar o texto', () => {
    const estreita = css.slice(css.indexOf('@media (max-width: 1440px)'));
    expect(estreita).toContain('padding-left: 0.375rem');
    expect(estreita).toContain('white-space: normal');
  });

  it('o resumo "rótulo e valor" tem colunas em pares: o valor nunca cai embaixo do rótulo do vizinho', () => {
    const regra = /\.gestao-resumo \{[^}]*\}/.exec(css)?.[0] ?? '';
    // auto-fit/auto-fill criam um número de colunas que muda com a largura; com número ímpar os pares se embaralham.
    expect(regra).not.toMatch(/auto-(fit|fill)/);
    const colunas = /grid-template-columns:\s*([^;]+);/.exec(regra)?.[1]?.trim().split(/\s+/) ?? [];
    expect(colunas.length % 2).toBe(0);
    expect(colunas.length).toBeGreaterThanOrEqual(2);
  });
});
