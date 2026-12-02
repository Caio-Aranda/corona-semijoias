import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { acharVoseo, textosDoCodigo } from '@corona/shared/voseo';
import { describe, expect, it } from 'vitest';

function ler(arquivo: string): string {
  return readFileSync(fileURLToPath(new URL(`../${arquivo}`, import.meta.url)), 'utf8');
}

/** Só o bloco em espanhol de `shared/prazo.ts` (o resto do arquivo é português). */
function blocoEmEspanholDoPrazo(): string {
  const fonte = ler('shared/prazo.ts');
  const inicio = fonte.indexOf('const TEXTOS_DO_PRAZO_ES = {');
  return fonte.slice(inicio, fonte.indexOf('\n};', inicio));
}

const FONTES: [string, () => string][] = [
  ['renderer/textos-es.ts', () => ler('renderer/textos-es.ts')],
  ['renderer/erros-es.ts', () => ler('renderer/erros-es.ts')],
  ['shared/prazo.ts (bloco em espanhol)', blocoEmEspanholDoPrazo],
];

describe('Corona Vendas em espanhol: "usted", nunca "vos" (decisão de 01/12/2026)', () => {
  it.each(FONTES)('%s não tem nenhuma forma do vos', (_nome, fonte) => {
    const textos = textosDoCodigo(fonte());
    expect(textos.length).toBeGreaterThan(5);
    const achados = textos.flatMap((t) => acharVoseo(t).map((f) => `${f}: ${t}`));
    expect(achados).toEqual([]);
  });
});
