import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { mensagemDeCampo } from './erros';
import { definirIdioma } from './idioma';

/**
 * Os avisos de campo que o servidor manda (o motivo de cada campo recusado) vêm em português. O teste lê o código da API: aviso novo sem tradução falha aqui e diz qual.
 */

const API = fileURLToPath(
  new URL('../../../../../backend/src/main/java/br/com/coronasemijoias/api/', import.meta.url),
);

const arquivos = readdirSync(API, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.java'))
  .map((f) => join(API, f));
const fontes = arquivos.map((a) => readFileSync(a, 'utf8'));

const TEXTO = /"((?:[^"\\]|\\.)*)"/g;
const juntar = (expressao: string) =>
  [...expressao.matchAll(TEXTO)].map((m) => m[1]!.replace(/\\"/g, '"')).join('');

/** As constantes de texto da API (`String SEM_SEMANA = "..." + "...";`), para os avisos escritos pelo nome. */
const CONSTANTES = new Map(
  fontes.flatMap((fonte) =>
    [...fonte.matchAll(/static final String (\w+)\s*=\s*((?:\s*\+?\s*"(?:[^"\\]|\\.)*")+);/g)].map(
      (m) => [m[1]!, juntar(m[2]!)] as const,
    ),
  ),
);

/** Parte o texto Java no sinal pedido, sem olhar dentro de aspas nem de parênteses. */
function partir(expressao: string, sinal: string): string[] {
  const partes: string[] = [];
  let inicio = 0;
  let nivel = 0;
  let aspas = '';
  for (let i = 0; i < expressao.length; i++) {
    const c = expressao[i]!;
    if (aspas) {
      if (c === '\\') i++;
      else if (c === aspas) aspas = '';
    } else if (c === '"' || c === "'") aspas = c;
    else if ('([{'.includes(c)) nivel++;
    else if (')]}'.includes(c)) nivel--;
    else if (c === sinal && nivel === 0) {
      partes.push(expressao.slice(inicio, i));
      inicio = i + 1;
    }
  }
  partes.push(expressao.slice(inicio));
  return partes.map((p) => p.trim());
}

/** As frases que uma expressão Java pode dar; o que só se sabe na hora (número, nome, código) vira 7. */
function frases(expressao: string): string[] {
  const pergunta = partir(expressao, '?');
  if (pergunta.length === 2) return partir(pergunta[1]!, ':').flatMap(frases);
  const pedacos = partir(expressao, '+').map((p): string[] => {
    if (/^"(?:[^"\\]|\\.)*"$/.test(p)) return [juntar(p)];
    if (p.startsWith('(') && p.endsWith(')') && p.includes('"')) return frases(p.slice(1, -1));
    const constante = CONSTANTES.get(p.split('.').at(-1)!);
    return [constante ?? '7'];
  });
  return pedacos.reduce((antes, p) => antes.flatMap((a) => p.map((b) => a + b)), ['']);
}

/** Os argumentos de uma chamada, a partir do parêntese que a abre. */
function argumentos(fonte: string, abre: number): string[] {
  let nivel = 0;
  let aspas = '';
  for (let i = abre; i < fonte.length; i++) {
    const c = fonte[i]!;
    if (aspas) {
      if (c === '\\') i++;
      else if (c === aspas) aspas = '';
    } else if (c === '"' || c === "'") aspas = c;
    else if (c === '(') nivel++;
    else if (c === ')' && --nivel === 0) return partir(fonte.slice(abre + 1, i), ',');
  }
  return [];
}

function avisosDoServidor(): string[] {
  const avisos = new Set<string>();
  for (const fonte of fontes) {
    for (const m of fonte.matchAll(/(?:recusar|campoInvalido|new CampoInvalido)\(/g)) {
      const [campo, aviso, ...resto] = argumentos(fonte, m.index + m[0].length - 1);
      if (!aviso || resto.length || campo!.startsWith('String ')) continue;
      for (const frase of frases(aviso)) avisos.add(frase.replaceAll('{max}', '7'));
    }
    for (const m of fonte.matchAll(/message = ((?:"(?:[^"\\]|\\.)*"|[\w.]+))/g))
      for (const frase of frases(m[1]!)) avisos.add(frase.replaceAll('{max}', '7'));
  }
  // Sem nenhuma letra, é um aviso que o código passa adiante (o texto dele é recolhido onde é escrito).
  return [...avisos].filter((a) => /[a-zç]/i.test(a)).sort();
}

describe('avisos de campo do servidor em espanhol', () => {
  afterEach(() => definirIdioma('pt'));

  it('todo aviso de campo tem tradução', () => {
    definirIdioma('es');
    const avisos = avisosDoServidor();
    expect(avisos.length).toBeGreaterThan(300);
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
