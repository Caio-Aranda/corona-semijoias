/**
 * A "Nota de remessa" para a impressora (issue 406): o MESMO desenho do PDF (`desenharNota`), cada página
 * numa folha A4 em SVG, com os textos, as linhas e o fundo cinza nos mesmos pontos. A folha é aberta numa
 * janela escondida do Corona Gestão e vai para a janela de impressão do Windows. Sem script e sem nada
 * de fora: só o HTML da folha.
 */
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import {
  desenharNota,
  FOLHA_DA_NOTA,
  rotuloDaMaleta,
  type Desenho,
  type NotaParaPdf,
} from './pdf-nota';

const { largura: LARGURA, altura: ALTURA } = FOLHA_DA_NOTA;

const escapar = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** O PDF conta y de baixo para cima; a folha, de cima para baixo. */
const yDaFolha = (y: number): string => (ALTURA - y).toFixed(2);
const n = (v: number): string => v.toFixed(2);

function desenhoEmSvg(d: Desenho): string {
  switch (d.tipo) {
    case 'texto':
      return `<text x="${n(d.x)}" y="${yDaFolha(d.y)}" font-size="${d.tamanho}"${d.negrito ? ' font-weight="bold"' : ''}>${escapar(d.s)}</text>`;
    case 'traco':
      return `<line x1="${n(d.x1)}" y1="${yDaFolha(d.y)}" x2="${n(d.x2)}" y2="${yDaFolha(d.y)}" stroke="#000" stroke-width="0.5"/>`;
    case 'fundo':
      return `<rect x="${n(d.x)}" y="${yDaFolha(d.yBaixo + d.altura)}" width="${n(d.largura)}" height="${n(d.altura)}" fill="#ebebeb"/>`;
    case 'tabela': {
      const linhas = [
        ...d.ys.map(
          (y) =>
            `<line x1="${n(d.xEsq)}" y1="${yDaFolha(y)}" x2="${n(d.xDir)}" y2="${yDaFolha(y)}"/>`,
        ),
        ...d.xs.map(
          (x) =>
            `<line x1="${n(x)}" y1="${yDaFolha(d.base)}" x2="${n(x)}" y2="${yDaFolha(d.topo)}"/>`,
        ),
      ];
      return `<g stroke="#737373" stroke-width="0.4">${linhas.join('')}</g>`;
    }
  }
}

/** O documento inteiro da folha de impressão da nota. */
export function gerarFolhaDaNota(nota: NotaParaPdf): string {
  const paginas = desenharNota(nota).map(
    (pagina) =>
      `<svg class="folha" viewBox="0 0 ${LARGURA} ${ALTURA}" width="210mm" height="297mm">${pagina
        .map(desenhoEmSvg)
        .join('')}</svg>`,
  );
  const titulo = `${TEXTOS_DE_MALETAS.nota.titulo} ${rotuloDaMaleta(nota)}`;
  return [
    '<!DOCTYPE html>',
    '<html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">`,
    `<title>${escapar(titulo)}</title>`,
    '<style>',
    '@page { size: A4; margin: 0; }',
    'html, body { margin: 0; padding: 0; background: #fff; }',
    '.folha { display: block; break-after: page; font-family: Helvetica, Arial, sans-serif; fill: #000; }',
    '.folha:last-child { break-after: auto; }',
    'text { white-space: pre; }',
    '</style></head><body>',
    ...paginas,
    '</body></html>',
  ].join('\n');
}
