import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { definirIdioma } from '../idioma/idioma';
import { dataEHora } from '../telas/sincronizacao/dados';

describe('hora sempre em 24 horas (revisão 3, achado 1.1)', () => {
  afterEach(() => definirIdioma('pt'));

  for (const idioma of ['es', 'pt'] as const) {
    it(`18:42 de Brasília aparece como 18:42 em ${idioma}`, () => {
      definirIdioma(idioma);
      expect(dataEHora('2026-12-01T21:42:00Z')).toMatch(/ 18:42$/);
    });

    it(`meia-noite e cinco aparece como 00:05 em ${idioma}`, () => {
      definirIdioma(idioma);
      expect(dataEHora('2026-12-01T03:05:00Z')).toMatch(/ 00:05$/);
    });
  }
});

describe('nenhum formatador de hora fica sem 24 horas no código', () => {
  const app = resolve(__dirname, '../../..');
  const pastas = [join(app, 'src'), resolve(app, '../../packages')];

  function arquivos(pasta: string): string[] {
    return readdirSync(pasta).flatMap((nome) => {
      if (nome === 'node_modules' || nome === 'dist' || nome === 'release') return [];
      const caminho = join(pasta, nome);
      if (statSync(caminho).isDirectory()) return arquivos(caminho);
      return /\.(ts|tsx)$/.test(nome) && !/\.test\.tsx?$/.test(nome) ? [caminho] : [];
    });
  }

  it('todo Intl.DateTimeFormat com hora tem hourCycle h23', () => {
    const faltando: string[] = [];
    for (const pasta of pastas) {
      for (const arq of arquivos(pasta)) {
        const fonte = readFileSync(arq, 'utf8');
        for (const m of fonte.matchAll(/DateTimeFormat\([\s\S]*?\{([\s\S]*?)\}\)/g)) {
          const corpo = m[1] ?? '';
          if (/\b(hour|minute|timeStyle)\b/.test(corpo) && !/hourCycle:\s*'h23'/.test(corpo)) {
            faltando.push(arq);
          }
        }
        if (/toLocaleTimeString|toLocaleString\(/.test(fonte)) faltando.push(arq);
      }
    }
    expect(faltando).toEqual([]);
  });
});
