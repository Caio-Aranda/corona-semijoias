import { Botao } from '@corona/ui';
import { useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { normalizarCodigo } from '../../nucleo/codigos';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import type { Produto } from '../produtos/dados';
import { AcrescentarCodigoAUmaPeca } from './AcrescentarCodigoAUmaPeca';

const T = TEXTOS_DE_MALETAS.leitor.acrescentar;

export interface AcrescentarCodigoLidoProps {
  ponte: PonteDoCorona;
  /** O código que o leitor leu e que não é de nenhuma peça. */
  codigo: string;
  desativado?: boolean;
  /** Avisa quando o quadro abre ou fecha (o leitor não puxa o foco de volta enquanto ele está aberto). */
  aoMudarAberto?: (aberto: boolean) => void;
  /**
   * O código foi gravado na peça: a tela segue como se tivesse lido a peça. Recebe a frase pronta
   * ("O código X agora é da peça Y.") para mostrar, se quiser.
   */
  aoAcrescentado: (produto: Produto, frase: string) => void | Promise<void>;
}

/**
 * A oferta que aparece quando um leitor de código não acha a peça: o botão "Acrescentar este código
 * a uma peça" e, ao clicar, o quadro para procurar a peça e confirmar. É o mesmo para todas as telas
 * que leem código (maleta, compra, contagem, consulta); cada tela só decide o que fazer depois.
 */
export function AcrescentarCodigoLido({
  ponte,
  codigo,
  desativado,
  aoMudarAberto,
  aoAcrescentado,
}: AcrescentarCodigoLidoProps) {
  const [aberto, setAberto] = useState(false);
  const lido = normalizarCodigo(codigo);

  function mudar(valor: boolean) {
    setAberto(valor);
    aoMudarAberto?.(valor);
  }

  if (!aberto) {
    return (
      <Botao onClick={() => mudar(true)} disabled={desativado}>
        {T.botao}
      </Botao>
    );
  }
  return (
    <AcrescentarCodigoAUmaPeca
      ponte={ponte}
      codigo={lido}
      aoAcrescentado={async (produto) => {
        mudar(false);
        await aoAcrescentado(produto, T.feito(lido, produto.nome));
      }}
      aoCancelar={() => mudar(false)}
    />
  );
}
