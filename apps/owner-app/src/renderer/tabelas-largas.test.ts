import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

  it('nos relatórios a letra e o respiro são menores em janela estreita, sem passar de 14 px para baixo', () => {
    const inicio = css.indexOf('.gestao-tela .gestao-tabela-do-relatorio .cs-tabela :is(th, td)');
    const regras = css.slice(
      inicio,
      css.indexOf('/* Ficha do produto: os campos à esquerda', inicio),
    );
    expect(inicio).toBeGreaterThan(0);
    expect(regras).toContain('padding-left: 0.25rem');
    expect(regras).toContain('font-size: var(--letra-15)');
    expect(regras).toContain('font-size: var(--letra-14)');
  });

  it('no resumo, cada rótulo fica num grupo com o seu valor, em todas as telas', () => {
    // Soltos na grade, rótulos e valores se embaralham: o valor de um cai embaixo do rótulo do vizinho.
    const telas = join(dirname(fileURLToPath(import.meta.url)), 'telas');
    const comResumo = readdirSync(telas, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'))
      .map((f) => ({ f, codigo: readFileSync(join(telas, f), 'utf8') }))
      .filter((t) => t.codigo.includes('<dl className="gestao-resumo"'));
    expect(comResumo.length).toBeGreaterThan(5);
    for (const { f, codigo } of comResumo) {
      for (const [, resumo = ''] of codigo.matchAll(
        /<dl className="gestao-resumo"[^>]*>([^]*?)<\/dl>/g,
      )) {
        const soltos = resumo.replace(/<div>[^]*?<\/div>/g, '');
        expect(soltos, f).not.toMatch(/<dt|<dd/);
      }
    }
  });
});
