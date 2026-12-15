import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { mensagemDeCampo } from './erros';
import { definirIdioma } from './idioma';

/**
 * Os avisos de campo que o servidor manda nos formulários de cadastro (peça, cliente, representante, semana, fornecedor) vêm
 * em português. O teste lê o código da API: aviso novo sem tradução falha aqui e diz qual.
 */

const API = fileURLToPath(
  new URL('../../../../../backend/src/main/java/br/com/coronasemijoias/api/', import.meta.url),
);

const arquivos = ['cadastros', 'vendedores', 'produtos'].flatMap((pasta) =>
  readdirSync(join(API, pasta))
    .filter((f) => f.endsWith('.java'))
    .map((f) => join(API, pasta, f)),
);

/** O texto de uma expressão Java `"a" + nome + "b"`: o que não é texto entre aspas vira o número 7. */
function montar(expressao: string): string | null {
  const partes = [...expressao.matchAll(/"((?:[^"\\]|\\.)*)"|([A-Za-z_][\w.]*(?:\(\))?)/g)];
  if (!partes.some((p) => p[1] !== undefined)) return null;
  return partes
    .map((p) => (p[1] === undefined ? '7' : p[1].replace(/\\"/g, '"')))
    .join('')
    .replaceAll('{max}', '7');
}

function avisosDoServidor(): string[] {
  const avisos = new Set<string>();
  const texto = String.raw`"(?:[^"\\]|\\.)*"`;
  const chamada = new RegExp(
    String.raw`(?:recusar|new CampoInvalido)\(\s*(?:${texto}|[\w.]+(?:\([^()]*\))?)\s*(?:\+\s*[^,]+)?,\s*((?:${texto}|[^;()"])+)\)`,
    'g',
  );
  for (const arquivo of arquivos) {
    const fonte = readFileSync(arquivo, 'utf8');
    for (const m of fonte.matchAll(chamada)) {
      const aviso = montar(m[1]!);
      if (aviso) avisos.add(aviso);
    }
    for (const m of fonte.matchAll(new RegExp(`message = (${texto})`, 'g')))
      avisos.add(montar(m[1]!)!);
    if (arquivo.endsWith('Mensagens.java'))
      for (const m of fonte.matchAll(new RegExp(`String \\w+ = (${texto});`, 'g')))
        avisos.add(montar(m[1]!)!);
  }
  return [...avisos].sort();
}

describe('avisos de campo do servidor em espanhol', () => {
  afterEach(() => definirIdioma('pt'));

  it('todo aviso dos cadastros tem tradução', () => {
    definirIdioma('es');
    const avisos = avisosDoServidor();
    expect(avisos.length).toBeGreaterThan(40);
    expect(avisos.filter((a) => mensagemDeCampo(a) === a)).toEqual([]);
  });

  it('o número e o código que o servidor escreveu continuam na frase', () => {
    definirIdioma('es');
    expect(mensagemDeCampo('Use no máximo 2000 caracteres.')).toBe(
      'Use como máximo 2000 caracteres.',
    );
    expect(mensagemDeCampo('O código AB-1 aparece mais de uma vez nesta peça.')).toBe(
      'El código AB-1 aparece más de una vez en esta pieza.',
    );
  });

  it('em português fica como o servidor mandou', () => {
    definirIdioma('pt');
    expect(mensagemDeCampo('Preencha este campo.')).toBe('Preencha este campo.');
  });
});
