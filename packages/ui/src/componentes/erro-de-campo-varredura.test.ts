// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Pasta dos apps, a partir de packages/ui/src/componentes. */
const APPS = join(__dirname, '..', '..', '..', '..', 'apps');

function arquivosDeTela(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (nome === 'node_modules' || nome === 'release' || nome === 'dist') return [];
    if (statSync(caminho).isDirectory()) return arquivosDeTela(caminho);
    return /\.tsx$/.test(nome) && !/\.test\./.test(nome) ? [caminho] : [];
  });
}

describe('erro de campo nas telas', () => {
  it('nenhuma tela escreve cs-campo__erro à mão: todas usam o componente ErroDeCampo', () => {
    const soltos = readdirSync(APPS)
      .map((app) => join(APPS, app, 'src'))
      .filter((src) => {
        try {
          return statSync(src).isDirectory();
        } catch {
          return false;
        }
      })
      .flatMap(arquivosDeTela)
      .filter((arquivo) => readFileSync(arquivo, 'utf8').includes('cs-campo__erro'));
    expect(soltos).toEqual([]);
  });
});
