import type { InputHTMLAttributes } from 'react';

export interface CaixaDeMarcarProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'checked' | 'onChange' | 'disabled'
> {
  /** O texto ao lado da caixa; clicar nele também marca. */
  rotulo: string;
  marcada: boolean;
  aoMudar: (marcada: boolean) => void;
  desabilitada?: boolean;
}

/** Caixa de marcar com o texto ao lado, na mesma linha. O texto é o rótulo da caixa (clicável). */
export function CaixaDeMarcar({
  rotulo,
  marcada,
  aoMudar,
  desabilitada,
  className,
  ...resto
}: CaixaDeMarcarProps) {
  return (
    <label className={`cs-marcar${className ? ` ${className}` : ''}`}>
      <input
        {...resto}
        type="checkbox"
        checked={marcada}
        disabled={desabilitada}
        onChange={(e) => aoMudar(e.target.checked)}
      />
      <span>{rotulo}</span>
    </label>
  );
}
