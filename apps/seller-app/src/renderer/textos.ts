import { idiomaAtual } from './idioma';
import { TEXTOS_ES } from './textos-es';
import { TEXTOS_PT } from './textos-pt';

export { TEXTOS_ES, TEXTOS_PT };

type Grupo = Record<string | symbol, unknown>;

const ehGrupo = (v: unknown): v is Grupo =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Um grupo de textos que olha o idioma a cada leitura, em qualquer profundidade (`TEXTOS.consignado.cobranca.salvo`). */
function vivo(ler: () => Grupo): Grupo {
  const subgrupos = new Map<string | symbol, Grupo>();
  const valor = (chave: string | symbol): unknown => {
    const v = ler()[chave];
    if (!ehGrupo(v)) return v;
    let grupo = subgrupos.get(chave);
    if (!grupo) {
      grupo = vivo(() => ler()[chave] as Grupo);
      subgrupos.set(chave, grupo);
    }
    return grupo;
  };
  return new Proxy(
    {},
    {
      get: (_alvo, chave) => valor(chave),
      has: (_alvo, chave) => chave in ler(),
      ownKeys: () => Reflect.ownKeys(ler()),
      getOwnPropertyDescriptor: (_alvo, chave) =>
        chave in ler() ? { enumerable: true, configurable: true, value: valor(chave) } : undefined,
    },
  );
}

/**
 * Os textos de tela no idioma de agora (espanhol ou português). Cada leitura olha o idioma escolhido, então basta
 * a tela desenhar de novo quando a pessoa troca (o `App` assina `useIdioma`). Nenhum texto fica solto no componente.
 * Vale também para um pedaço guardado (`const T = TEXTOS.consignado.pedido`): lido depois da troca, já vem no outro.
 */
export const TEXTOS = vivo(() =>
  idiomaAtual() === 'es' ? TEXTOS_ES : TEXTOS_PT,
) as typeof TEXTOS_PT;
