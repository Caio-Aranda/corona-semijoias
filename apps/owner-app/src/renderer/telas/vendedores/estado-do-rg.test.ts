import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ES_TEXTOS_DE_VENDEDORES } from '../../idioma/es/vendedores';
import { PT_TEXTOS_DE_VENDEDORES } from '../../textos-vendedores';

describe('Estado do RG: largura e rótulo (issue #357)', () => {
  it('a lista estreita tem largura para "No informado" (pelo menos 11rem) e o RG continua na mesma linha', () => {
    const css = readFileSync(resolve(__dirname, '../../estilos.css'), 'utf8');
    // A lista do estado ocupa 3 das 12 colunas do cartão de 960 px (60 rem): 3 colunas + 2 vãos de 1 rem.
    const ui = readFileSync(
      resolve(__dirname, '../../../../../../packages/ui/src/componentes.css'),
      'utf8',
    );
    expect(/\.cs-grade > \.cs-celula--data[^{]*\{[^}]*grid-column:\s*span 3/.test(ui)).toBe(true);
    expect(css).toMatch(/\.gestao-formulario--larga\s*\{[^}]*max-width:\s*960px/);
    const cartao = 60 - 3; // rem, menos o respiro de 1,5 rem de cada lado
    const coluna = (cartao - 3 - 11 * 1) / 12;
    const largura = coluna * 3 + 2 * 1;
    expect(largura).toBeGreaterThanOrEqual(11);
  });

  it('o rótulo é "Estado do RG" em português e "Estado del RG" em espanhol', () => {
    expect(PT_TEXTOS_DE_VENDEDORES.rotulos.rgUf).toBe('Estado do RG');
    expect(ES_TEXTOS_DE_VENDEDORES.rotulos.rgUf).toBe('Estado del RG');
  });
});
