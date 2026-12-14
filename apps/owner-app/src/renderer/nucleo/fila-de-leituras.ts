import { useRef, useState } from 'react';

/**
 * O fim de uma leitura: a peça entrou; não entrou (a tela diz por quê); ou parar, quando não há
 * internet e não adianta tentar as que estão na fila.
 */
export type FimDaLeitura = 'entrou' | 'nao-entrou' | 'parar';

interface Leitura {
  codigo: string;
  fazer: (temOutraEsperando: () => boolean) => Promise<FimDaLeitura>;
  terminar: (fim: FimDaLeitura) => void;
}

/**
 * Fila do leitor de código: quem lê é mais rápido que a internet, então cada leitura espera a sua
 * vez em vez de se perder enquanto a anterior está sendo procurada.
 *
 * `naoEntraram` guarda os códigos que não entraram e cujo aviso já saiu da tela, porque outra peça
 * foi lida depois. O código sai da lista quando entra numa leitura seguinte.
 */
export function useFilaDeLeituras() {
  const fila = useRef<Leitura[]>([]);
  const rodando = useRef(false);
  /** A última que não entrou: o aviso dela ainda está na tela. */
  const comAviso = useRef<string | null>(null);
  const [lendo, setLendo] = useState(false);
  const [naoEntraram, setNaoEntraram] = useState<string[]>([]);

  const guardar = (codigos: string[]) =>
    setNaoEntraram((lista) => [...new Set([...lista, ...codigos])]);

  async function rodar() {
    rodando.current = true;
    setLendo(true);
    for (let vez = fila.current.shift(); vez; vez = fila.current.shift()) {
      const { codigo } = vez;
      if (comAviso.current !== null && comAviso.current !== codigo) guardar([comAviso.current]);
      comAviso.current = null;
      const fim = await vez
        .fazer(() => fila.current.length > 0)
        .catch((): FimDaLeitura => 'nao-entrou');
      if (fim === 'entrou') setNaoEntraram((lista) => lista.filter((c) => c !== codigo));
      else comAviso.current = codigo;
      vez.terminar(fim);
      if (fim === 'parar') {
        const restantes = fila.current.splice(0);
        guardar(restantes.map((l) => l.codigo));
        for (const l of restantes) l.terminar('nao-entrou');
      }
      // Deixa a tela se desenhar: a próxima leitura conta a partir do que esta mudou.
      await new Promise((seguir) => setTimeout(seguir));
    }
    rodando.current = false;
    setLendo(false);
  }

  /** Põe a leitura na fila e devolve como ela terminou. */
  function enfileirar(codigo: string, fazer: Leitura['fazer']): Promise<FimDaLeitura> {
    return new Promise((terminar) => {
      fila.current.push({ codigo, fazer, terminar });
      if (!rodando.current) void rodar();
    });
  }

  /**
   * A dona resolveu o aviso da última leitura (escolheu a peça, ajustou o estoque, acrescentou o
   * código): tenta de novo com o código daquela leitura, para ele sair das que não entraram.
   */
  function repetir(codigo: string, fazer: Leitura['fazer']): Promise<FimDaLeitura> {
    return enfileirar(comAviso.current ?? codigo, fazer);
  }

  return { lendo, enfileirar, repetir, naoEntraram, limparNaoEntraram: () => setNaoEntraram([]) };
}
