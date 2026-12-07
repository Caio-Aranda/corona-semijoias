import { Aviso, Botao } from '@corona/ui';
import { useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { guardarNotaDaMaletaEmPdf, imprimirNotaDaMaleta } from '../../nucleo/nota-da-maleta';
import { TEXTOS_DE_IMPRESSAO } from '../../textos-impressao';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';

const I = TEXTOS_DE_IMPRESSAO;
const T = TEXTOS_DE_MALETAS;

type Resultado = { tipo: 'sucesso' | 'erro'; texto: string } | null;

/**
 * "Imprimir nota" abre a janela de impressão do Windows com a nota da maleta enviada (issue 406).
 * "Guardar em PDF" (quando `guardarEmPdf`) gera o mesmo PDF de antes e deixa a pessoa escolher onde guardar.
 */
export function BotaoImprimirNota({
  ponte,
  maletaId,
  vendedorNome,
  guardarEmPdf = true,
}: {
  ponte: PonteDoCorona;
  maletaId: string;
  vendedorNome: string;
  /** Mostra também o botão "Guardar em PDF". Nas tabelas fica só o "Imprimir nota", para caber na linha. */
  guardarEmPdf?: boolean;
}) {
  const [fazendo, setFazendo] = useState<'imprimir' | 'pdf' | null>(null);
  const [resultado, setResultado] = useState<Resultado>(null);

  async function imprimir() {
    if (fazendo) return;
    setFazendo('imprimir');
    setResultado(null);
    const r = await imprimirNotaDaMaleta(ponte, maletaId);
    if (!r.ok) setResultado({ tipo: 'erro', texto: r.mensagem });
    else if (r.como === 'impresso') setResultado({ tipo: 'sucesso', texto: I.impresso });
    else if (r.como === 'sem-impressora') setResultado({ tipo: 'erro', texto: I.semImpressora });
    else if (r.como === 'erro') setResultado({ tipo: 'erro', texto: I.erro });
    // Fechou a janela de impressão sem imprimir: nada a dizer.
    setFazendo(null);
  }

  async function guardar() {
    if (fazendo) return;
    setFazendo('pdf');
    setResultado(null);
    const r = await guardarNotaDaMaletaEmPdf(ponte, maletaId);
    setResultado(
      r.ok
        ? { tipo: 'sucesso', texto: T.nota.pronta(r.arquivo) }
        : { tipo: 'erro', texto: r.mensagem },
    );
    setFazendo(null);
  }

  return (
    <>
      <Botao
        disabled={fazendo !== null}
        aria-label={I.imprimirDe(vendedorNome)}
        onClick={() => void imprimir()}
      >
        {fazendo === 'imprimir' ? I.abrindo : I.imprimir}
      </Botao>
      {guardarEmPdf ? (
        <Botao
          disabled={fazendo !== null}
          aria-label={I.guardarPdfDe(vendedorNome)}
          onClick={() => void guardar()}
        >
          {fazendo === 'pdf' ? T.nota.gerando : I.guardarPdf}
        </Botao>
      ) : null}
      {resultado ? <Aviso tipo={resultado.tipo}>{resultado.texto}</Aviso> : null}
    </>
  );
}
