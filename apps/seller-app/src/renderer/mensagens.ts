import { useCallback, useState } from 'react';

/**
 * Um aviso guardado pela tela. Guarda COMO ler a frase, não a frase pronta: assim o aviso que já está na tela muda
 * junto quando a pessoa troca de idioma (os `TEXTOS` respondem sempre no idioma de agora).
 */
export type LerFrase = () => string;

export interface Mensagem {
  tipo: 'sucesso' | 'atencao' | 'erro';
  texto: LerFrase;
}

/** Uma frase só (o erro de uma tela): `setErro(() => r.mensagem)`; a leitura já vem no idioma de agora. */
export function useFrase(): [string | null, (ler: LerFrase | null) => void] {
  const [guardada, setGuardada] = useState<{ ler: LerFrase } | null>(null);
  const guardar = useCallback((ler: LerFrase | null) => setGuardada(ler ? { ler } : null), []);
  return [guardada ? guardada.ler() : null, guardar];
}

/** O aviso com a cor dele (verde, amarelo ou vermelho). */
export function useMensagem(
  inicial: Mensagem | null = null,
): [
  { tipo: Mensagem['tipo']; texto: string } | null,
  (nova: Mensagem | null | ((atual: Mensagem | null) => Mensagem | null)) => void,
] {
  const [guardada, setGuardada] = useState<Mensagem | null>(inicial);
  return [guardada ? { tipo: guardada.tipo, texto: guardada.texto() } : null, setGuardada];
}
