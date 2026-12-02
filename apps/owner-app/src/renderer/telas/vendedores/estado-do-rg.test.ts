import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ES_TEXTOS_DE_VENDEDORES } from '../../idioma/es/vendedores';
import { PT_TEXTOS_DE_VENDEDORES } from '../../textos-vendedores';

describe('Estado do RG: largura e rótulo (issue #357)', () => {
  it('a lista estreita tem largura para "No informado" (pelo menos 11rem) e o RG continua na mesma linha', () => {
    const css = readFileSync(resolve(__dirname, '../../estilos.css'), 'utf8');
    const bloco = /\.gestao-linha-de-campos > \.cs-campo--estreito\s*\{([^}]*)\}/.exec(css);
    expect(bloco).not.toBeNull();
    const rem = /flex:\s*0 0 ([\d.]+)rem/.exec(bloco![1] ?? '');
    expect(rem).not.toBeNull();
    const largura = Number(rem![1]);
    expect(largura).toBeGreaterThanOrEqual(11);
    // O formulário tem no máximo 720 px (45rem): sobra mais de 25rem para o RG, também em 1366 px.
    expect(45 - largura).toBeGreaterThan(20);
    expect(css).toMatch(/\.gestao-linha-de-campos\s*\{[^}]*display:\s*flex/);
    expect(css).not.toMatch(/\.gestao-linha-de-campos\s*\{[^}]*flex-wrap/);
  });

  it('o rótulo é "Estado do RG" em português e "Estado del RG" em espanhol', () => {
    expect(PT_TEXTOS_DE_VENDEDORES.rotulos.rgUf).toBe('Estado do RG');
    expect(ES_TEXTOS_DE_VENDEDORES.rotulos.rgUf).toBe('Estado del RG');
  });
});
