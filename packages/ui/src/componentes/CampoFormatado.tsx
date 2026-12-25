import { Campo, type CampoProps } from './Campo';
import { useValorFormatado } from './useValorFormatado';

export interface CampoFormatadoProps extends Omit<CampoProps, 'value' | 'onFocus' | 'onBlur'> {
  value: string;
  /** Como o valor aparece fora do campo em uso (ver `useValorFormatado`). */
  formatar: (valor: string) => string;
}

/** {@link Campo} que mostra o valor formatado fora de uso e o texto guardado enquanto a pessoa mexe. */
export function CampoFormatado({ value, formatar, ...resto }: CampoFormatadoProps) {
  return <Campo {...resto} {...useValorFormatado(value, formatar)} />;
}
