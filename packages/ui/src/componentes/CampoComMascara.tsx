import {
  mascarar,
  posicaoDoCursor,
  type Mascarado,
  type TipoDeMascara,
} from '@corona/shared/mascaras';
import { useLayoutEffect, useRef, useState, type ChangeEvent, type FocusEvent } from 'react';
import { Campo, type CampoProps } from './Campo';

export interface CampoComMascaraProps extends Omit<CampoProps, 'value' | 'onChange' | 'type'> {
  /** `null`: campo comum (por exemplo, documento do tipo RG ou "Outro"). */
  mascara: TipoDeMascara | null;
  value: string;
  /** Recebe o valor que se grava: os dígitos quando reconhecido, senão o texto como está. */
  aoMudar: (valor: string) => void;
}

const exibir = (mascara: TipoDeMascara | null, valor: string): Mascarado =>
  mascara ? mascarar(mascara, valor, false, true) : { texto: valor, valor, formatado: false };

/**
 * Campo com máscara de celular, documento, CNPJ ou CEP. A máscara é só de tela: enquanto a pessoa não mexe, o valor não é
 * reescrito; ao digitar, o cursor fica depois do mesmo número de antes.
 */
export function CampoComMascara({
  mascara,
  value,
  aoMudar,
  onBlur,
  ...resto
}: CampoComMascaraProps) {
  // O que foi digitado aqui; vale enquanto o valor e a máscara forem os mesmos (ninguém mudou por fora).
  const [digitado, setDigitado] = useState<(Mascarado & { mascara: TipoDeMascara | null }) | null>(
    null,
  );
  const doCampo = digitado && digitado.valor === value && digitado.mascara === mascara;
  const atual = doCampo ? digitado : exibir(mascara, value);
  const cursor = useRef<{ entrada: HTMLInputElement; posicao: number } | null>(null);

  useLayoutEffect(() => {
    const c = cursor.current;
    cursor.current = null;
    if (c && c.entrada.ownerDocument.activeElement === c.entrada) {
      c.entrada.setSelectionRange(c.posicao, c.posicao);
    }
  });

  function mudar(e: ChangeEvent<HTMLInputElement>) {
    const entrada = e.target;
    const texto = entrada.value;
    if (!mascara) {
      aoMudar(texto);
      return;
    }
    const novo = mascarar(mascara, texto, atual.formatado);
    if (novo.texto !== texto) {
      const paraFrente =
        (e.nativeEvent as InputEvent).inputType === 'deleteContentForward' && novo.valor === value;
      cursor.current = {
        entrada,
        posicao: posicaoDoCursor(
          texto,
          entrada.selectionStart ?? texto.length,
          novo.texto,
          paraFrente,
        ),
      };
    }
    setDigitado({ ...novo, mascara });
    aoMudar(novo.valor);
  }

  function sair(e: FocusEvent<HTMLInputElement>) {
    // Só decide o que era ambíguo no que foi digitado agora; o valor antigo não é tocado.
    if (mascara && doCampo) {
      const fim = mascarar(mascara, atual.texto, atual.formatado, true);
      setDigitado({ ...fim, mascara });
      if (fim.valor !== value) aoMudar(fim.valor);
    }
    onBlur?.(e);
  }

  return <Campo {...resto} value={atual.texto} onChange={mudar} onBlur={sair} />;
}
