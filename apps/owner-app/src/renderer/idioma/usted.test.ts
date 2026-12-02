import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { acharVoseo, textosDoCodigo } from '@corona/shared/voseo';
import { describe, expect, it } from 'vitest';

const PASTA = fileURLToPath(new URL('.', import.meta.url));

describe('Corona Gestão em espanhol: "usted", nunca "vos"', () => {
  const arquivos = [
    ...readdirSync(join(PASTA, 'es')).map((a) => join('es', a)),
    'erros-es.ts',
  ].filter((a) => a.endsWith('.ts') && !a.endsWith('.test.ts'));

  it.each(arquivos)('%s não tem nenhuma forma do vos', (arquivo) => {
    const textos = textosDoCodigo(readFileSync(join(PASTA, arquivo), 'utf8'));
    const achados = textos.flatMap((t) => acharVoseo(t).map((f) => `${f}: ${t}`));
    expect(achados).toEqual([]);
  });
});
