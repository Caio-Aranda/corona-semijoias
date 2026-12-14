import { Aviso, Botao } from '@corona/ui';
import { TEXTOS } from '../textos';

/** Os códigos lidos que não entraram e cujo aviso já saiu da tela (ver `useFilaDeLeituras`). */
export function LeiturasQueNaoEntraram({
  codigos,
  aoLimpar,
}: {
  codigos: readonly string[];
  aoLimpar: () => void;
}) {
  if (codigos.length === 0) return null;
  const T = TEXTOS.leituras;
  return (
    <Aviso tipo="atencao" titulo={T.naoEntraram}>
      <p>{T.lerDeNovo(codigos.join(', '))}</p>
      <Botao onClick={aoLimpar}>{T.limpar}</Botao>
    </Aviso>
  );
}
