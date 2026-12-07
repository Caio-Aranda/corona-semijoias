import type { PonteDoCorona, ResultadoDaImpressao } from '../../shared/ponte';
import { TEXTOS_DE_IMPRESSAO } from '../textos-impressao';
import { TEXTOS_DE_MALETAS } from '../textos-maletas';
import { entregarArquivo } from './arquivos';
import { chamar } from './chamadas';
import { gerarFolhaDaNota } from './exportacao/folha-da-nota';
import { gerarPdfDaNota, lerNota, type NotaParaPdf } from './exportacao/pdf-nota';

/**
 * A nota da maleta ("Nota de remessa", tarefa 3.7): busca os dados congelados no envio (rota da nota, só
 * da dona) e desenha a nota uma vez só. "Imprimir nota" manda esse desenho para a janela de impressão do
 * Windows (issue 406); "Guardar em PDF" gera o mesmo PDF de antes e entrega pelo caminho dos relatórios
 * (o Windows pergunta onde guardar). Maleta em montagem não tem nota, por isso os botões só aparecem nas
 * maletas enviadas.
 */
export const NOTA_DA_MALETA_PRONTA = true;

export type ResultadoDaNota = { ok: true; arquivo: string } | { ok: false; mensagem: string };

export type ResultadoDaImpressaoDaNota =
  { ok: true; como: ResultadoDaImpressao } | { ok: false; mensagem: string };

async function buscarNota(
  ponte: PonteDoCorona,
  maletaId: string,
): Promise<{ ok: true; nota: NotaParaPdf } | { ok: false; mensagem: string }> {
  const r = await chamar<unknown>(ponte, 'maletas.nota', { id: maletaId });
  if (!r.ok) return { ok: false, mensagem: r.erro.mensagem };
  const nota = lerNota(r.dados);
  return nota ? { ok: true, nota } : { ok: false, mensagem: TEXTOS_DE_MALETAS.nota.erro };
}

/** "Imprimir nota": abre a janela de impressão do Windows com a nota pronta. */
export async function imprimirNotaDaMaleta(
  ponte: PonteDoCorona,
  maletaId: string,
): Promise<ResultadoDaImpressaoDaNota> {
  const lida = await buscarNota(ponte, maletaId);
  if (!lida.ok) return lida;
  if (!ponte.imprimirFolha) return { ok: false, mensagem: TEXTOS_DE_IMPRESSAO.erro };
  try {
    return { ok: true, como: await ponte.imprimirFolha(gerarFolhaDaNota(lida.nota)) };
  } catch {
    return { ok: false, mensagem: TEXTOS_DE_IMPRESSAO.erro };
  }
}

/** "Guardar em PDF": o mesmo arquivo de sempre, e o Windows pergunta onde guardar. */
export async function guardarNotaDaMaletaEmPdf(
  ponte: PonteDoCorona,
  maletaId: string,
): Promise<ResultadoDaNota> {
  const lida = await buscarNota(ponte, maletaId);
  if (!lida.ok) return lida;
  const { nota } = lida;
  try {
    const arquivo = `nota-da-maleta-${nota.numero.replace(/[^A-Za-z0-9-]/g, '') || 'sem-numero'}.pdf`;
    entregarArquivo(arquivo, 'application/pdf', gerarPdfDaNota(nota));
    return { ok: true, arquivo };
  } catch {
    return { ok: false, mensagem: TEXTOS_DE_MALETAS.nota.erro };
  }
}
