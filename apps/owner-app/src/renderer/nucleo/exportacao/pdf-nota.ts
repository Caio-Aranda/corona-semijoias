/**
 * PDF da "Nota de remessa" (tarefa 3.7): A4 em pé, no mesmo gerador à mão dos relatórios (Helvetica,
 * sem biblioteca). Cabeçalho da loja e a tabela de peças se repetem em cada página; os totais, o aviso
 * da cotação e as linhas de assinatura ficam só na última. Sem foto (decisão da tarefa 3.7). Os valores
 * vêm prontos do servidor: nada de dinheiro é calculado aqui.
 */
import { formatarDolar, formatarGuarani, formatarReais, centavosDeTexto } from '../moedas';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { dataEHoraDaCotacao } from '../cotacao-da-loja';
import { dataEHoraParaTela } from './grade';
import { fundoCinza, linhasDaTabela, montarArquivoPdf, paraPdf } from './pdf';
import { TEXTOS_SOLTOS as SOLTOS } from '../../textos-soltos';

const T = TEXTOS_DE_MALETAS.nota;

const LARGURA = 595;
const ALTURA = 842;
const MARGEM = 40;
const LINHA = 13;
const CORPO = 9;
const LARGURA_DO_CARACTERE = 0.52;
/** Colunas: código, peça, Tam./Ton., quantidade, preço, subtotal (x inicial e largura). */
const COLUNAS = [
  { x: MARGEM, largura: 75 },
  { x: MARGEM + 75, largura: 160 },
  { x: MARGEM + 235, largura: 70 },
  { x: MARGEM + 305, largura: 35 },
  { x: MARGEM + 340, largura: 90 },
  { x: MARGEM + 430, largura: 85 },
];
/** Espaço que a última página precisa para totais, aviso e as duas assinaturas. */
const ALTURA_DO_FIM = 190;

export interface NotaParaPdf {
  loja: string;
  /** O código da maleta (0007), que a Lucia e o representante falam; vazio em nota antiga. */
  codigo?: string;
  numero: string;
  vendedor: string;
  praca: string;
  semana: string;
  tipo: string;
  enviadaEm: string;
  cancelada: boolean;
  motivoDoCancelamento: string;
  itens: {
    codigo: string;
    nome: string;
    /** Tamanho ou tonalidade da peça (V057); vazio quando não tem. */
    tamTon: string;
    quantidade: string;
    preco: string;
    subtotal: string;
    /** O preço e o subtotal em Guaraní pela cotação do envio ("Gs. 5.900"); vazio sem cotação. */
    precoGs: string;
    subtotalGs: string;
  }[];
  totalPecas: string;
  totalValor: string;
  cotacao: { data: string; totalEmDolar: string; totalEmGuarani: string } | null;
}

/** "0007 (S12-V7-2)": o código da maleta e, entre parênteses, o número longo de antes. */
export function rotuloDaMaleta(nota: NotaParaPdf): string {
  return nota.codigo ? `${nota.codigo} (${nota.numero})` : nota.numero;
}

function reais(valor: string): string {
  const c = centavosDeTexto(valor);
  return c === null ? valor : formatarReais(c);
}

function guaranis(valor: string): string {
  const c = valor ? centavosDeTexto(valor) : null;
  return c === null ? '' : formatarGuarani(c / 100n);
}

/** Quebra o texto em linhas que cabem na largura (por palavras; palavra enorme é cortada). */
export function quebrar(texto: string, largura: number, tamanho: number): string[] {
  const maximo = Math.max(4, Math.floor(largura / (tamanho * LARGURA_DO_CARACTERE)));
  const linhas: string[] = [];
  let atual = '';
  for (let palavra of texto.split(/\s+/).filter(Boolean)) {
    while (palavra.length > maximo) {
      if (atual) {
        linhas.push(atual);
        atual = '';
      }
      linhas.push(palavra.slice(0, maximo));
      palavra = palavra.slice(maximo);
    }
    if (!atual) atual = palavra;
    else if (`${atual} ${palavra}`.length <= maximo) atual = `${atual} ${palavra}`;
    else {
      linhas.push(atual);
      atual = palavra;
    }
  }
  if (atual) linhas.push(atual);
  return linhas.length > 0 ? linhas : [''];
}

const larguraDe = (s: string, tamanho: number) => s.length * tamanho * LARGURA_DO_CARACTERE;

type Linha = { celulas: string[]; guarani: [string, string]; altura: number };

/**
 * O que se desenha numa página da nota, em pontos de PDF (origem embaixo à esquerda). O mesmo desenho
 * vira o PDF ("Guardar en PDF") e a folha da impressão direta (issue 406): por isso as duas saem iguais.
 */
export type Desenho =
  | { tipo: 'texto'; x: number; y: number; s: string; negrito: boolean; tamanho: number }
  | { tipo: 'traco'; y: number; x1: number; x2: number }
  | { tipo: 'fundo'; x: number; yBaixo: number; largura: number; altura: number }
  | {
      tipo: 'tabela';
      xs: number[];
      ys: number[];
      topo: number;
      base: number;
      xEsq: number;
      xDir: number;
    };

/** Tamanho da folha da nota (A4 em pé), em pontos. */
export const FOLHA_DA_NOTA = { largura: LARGURA, altura: ALTURA } as const;

export function gerarPdfDaNota(nota: NotaParaPdf): Uint8Array {
  return montarArquivoPdf(desenharNota(nota).map(paginaEmPdf), LARGURA, ALTURA);
}

/** Cada desenho escrito na linguagem do PDF, exatamente como o gerador escrevia antes. */
function paginaEmPdf(pagina: Desenho[]): string {
  return pagina
    .map((d) => {
      switch (d.tipo) {
        case 'texto':
          return `BT /${d.negrito ? 'F2' : 'F1'} ${d.tamanho} Tf ${d.x.toFixed(2)} ${d.y.toFixed(2)} Td (${paraPdf(d.s)}) Tj ET`;
        case 'traco':
          return `0.5 w ${d.x1} ${d.y.toFixed(2)} m ${d.x2} ${d.y.toFixed(2)} l S`;
        case 'fundo':
          return fundoCinza(d.x, d.yBaixo, d.largura, d.altura);
        case 'tabela':
          return linhasDaTabela(d.xs, d.ys, d.topo, d.base, d.xEsq, d.xDir);
      }
    })
    .join('\n');
}

/** As páginas da nota: cabeçalho, tabela de peças, totais, cotação, assinaturas e "Página x de y". */
export function desenharNota(nota: NotaParaPdf): Desenho[][] {
  // Linhas da tabela, já quebradas; a altura de cada uma depende do nome.
  const linhas: Linha[] = nota.itens.map((i) => {
    const nome = quebrar(i.nome, COLUNAS[1]!.largura - 6, CORPO);
    const tamTon = quebrar(i.tamTon, COLUNAS[2]!.largura - 6, CORPO);
    return {
      celulas: [i.codigo, nome.join('\n'), tamTon.join('\n'), i.quantidade, i.preco, i.subtotal],
      guarani: [i.precoGs, i.subtotalGs],
      altura: Math.max(nome.length, tamTon.length, i.precoGs || i.subtotalGs ? 2 : 1) * LINHA + 4,
    };
  });

  const alturaDoCabecalhoCompleto = 150 + (nota.cancelada ? 44 : 0);
  const alturaDoCabecalhoCurto = 50;
  const alturaDosTitulos = LINHA + 6;
  const limite = ALTURA - MARGEM - 24; // 24 para o "Página x de y"

  const paginas: Linha[][] = [[]];
  let usado = alturaDoCabecalhoCompleto + alturaDosTitulos;
  for (const l of linhas) {
    if (usado + l.altura > limite) {
      paginas.push([]);
      usado = alturaDoCabecalhoCurto + alturaDosTitulos;
    }
    paginas[paginas.length - 1]!.push(l);
    usado += l.altura;
  }
  // A assinatura fica na última página: se não couber o fim, ele ganha uma página só para ele.
  const fimNaUltima = usado + ALTURA_DO_FIM <= limite;
  if (!fimNaUltima) paginas.push([]);

  return paginas.map((itens, numero) => {
    const o: Desenho[] = [];
    const texto = (x: number, y: number, s: string, negrito = false, tamanho = CORPO) =>
      o.push({ tipo: 'texto', x, y, s, negrito, tamanho });
    const aDireita = (xFim: number, y: number, s: string, negrito = false, tamanho = CORPO) =>
      texto(xFim - larguraDe(s, tamanho), y, s, negrito, tamanho);
    const traco = (y: number, x1 = MARGEM, x2 = LARGURA - MARGEM) =>
      o.push({ tipo: 'traco', y, x1, x2 });

    let y = ALTURA - MARGEM;
    if (numero === 0) {
      y -= 18;
      texto(MARGEM, y, nota.loja, true, 18);
      y -= 18;
      texto(MARGEM, y, T.titulo, true, 12);
      if (nota.cancelada) {
        y -= 26;
        texto(MARGEM, y, T.cancelada, true, 22);
        if (nota.motivoDoCancelamento) {
          y -= 14;
          texto(MARGEM, y, quebrar(nota.motivoDoCancelamento, 480, CORPO)[0] ?? '', false, CORPO);
        }
      }
      y -= 22;
      texto(MARGEM, y, `${T.maleta}: ${rotuloDaMaleta(nota)}`, true, 11);
      y -= 16;
      texto(MARGEM, y, `${T.vendedor}: ${nota.vendedor}`);
      texto(MARGEM + 300, y, `${T.praca}: ${nota.praca}`);
      y -= 14;
      texto(MARGEM, y, `${T.semana}: ${nota.semana}`);
      texto(MARGEM + 300, y, `${T.tipo}: ${nota.tipo}`);
      y -= 14;
      texto(MARGEM, y, `${T.enviadaEm}: ${nota.enviadaEm}`);
      y -= 20;
    } else {
      y -= 12;
      texto(MARGEM, y, `${nota.loja} - ${T.titulo}`, true, 10);
      aDireita(LARGURA - MARGEM, y, `${T.maleta}: ${rotuloDaMaleta(nota)}`, true, 10);
      if (nota.cancelada) texto(MARGEM + 250, y, T.cancelada, true, 10);
      y -= 24;
    }

    // Tabela de verdade: cabeçalho com fundo cinza e linhas finas; os títulos se repetem em toda página.
    const topoDaTabela = y;
    const bordasX = [
      ...COLUNAS.map((c) => c.x),
      COLUNAS[COLUNAS.length - 1]!.x + COLUNAS[COLUNAS.length - 1]!.largura,
    ];
    o.push({
      tipo: 'fundo',
      x: MARGEM,
      yBaixo: y - LINHA - 4,
      largura: LARGURA - 2 * MARGEM,
      altura: LINHA + 4,
    });
    y -= LINHA;
    T.colunas.forEach((titulo, i) => {
      const c = COLUNAS[i]!;
      if (i >= 3) aDireita(c.x + c.largura - 2, y, titulo, true);
      else texto(c.x + 2, y, titulo, true);
    });
    y -= 4;
    const horizontais = [topoDaTabela, y];

    for (const l of itens) {
      const nomeLinhas = l.celulas[1]!.split('\n');
      const topo = y - LINHA;
      texto(
        COLUNAS[0]!.x + 2,
        topo,
        quebrar(l.celulas[0]!, COLUNAS[0]!.largura - 4, CORPO)[0] ?? '',
      );
      nomeLinhas.forEach((nl, k) => texto(COLUNAS[1]!.x + 2, topo - k * LINHA, nl));
      l.celulas[2]!.split('\n').forEach((tl, k) => texto(COLUNAS[2]!.x + 2, topo - k * LINHA, tl));
      for (const i of [3, 4, 5]) {
        const c = COLUNAS[i]!;
        aDireita(c.x + c.largura - 2, topo, l.celulas[i]!);
      }
      // Embaixo do Real, o mesmo valor em Guaraní (letra menor), pela cotação do dia do envio.
      l.guarani.forEach((g, k) => {
        const c = COLUNAS[4 + k]!;
        if (g) aDireita(c.x + c.largura - 2, topo - LINHA, g, false, 8);
      });
      y -= l.altura;
      horizontais.push(y);
    }
    o.push({
      tipo: 'tabela',
      xs: bordasX,
      ys: horizontais,
      topo: topoDaTabela,
      base: y,
      xEsq: MARGEM,
      xDir: LARGURA - MARGEM,
    });

    const ultima = numero === paginas.length - 1;
    if (ultima) {
      y -= 6;
      traco(y);
      y -= 18;
      texto(MARGEM, y, `${T.pecas}: ${nota.totalPecas}`, true, 10);
      y -= 15;
      texto(MARGEM, y, `${T.valor}: ${reais(nota.totalValor)}`, true, 10);
      if (nota.cotacao) {
        const d = centavosDeTexto(nota.cotacao.totalEmDolar);
        const g = centavosDeTexto(nota.cotacao.totalEmGuarani);
        y -= 14;
        const partes = [
          d !== null ? formatarDolar(d) : '',
          g !== null ? formatarGuarani(g / 100n) : '',
        ].filter(Boolean);
        if (partes.length > 0) texto(MARGEM, y, partes.join('   '), false, 10);
        y -= 13;
        const { dia, hora } = dataEHoraDaCotacao(nota.cotacao.data);
        texto(MARGEM, y, hora ? T.cotacaoDaLoja(dia, hora) : T.cotacao(dia), false, 8);
      }
      // Assinaturas: dona e vendedor.
      y -= 70;
      traco(y, MARGEM, MARGEM + 220);
      traco(y, MARGEM + 295, LARGURA - MARGEM);
      texto(MARGEM, y - 12, T.assinaturaDona);
      texto(MARGEM + 295, y - 12, `${T.assinaturaVendedor}: ${nota.vendedor}`);
    }
    texto(
      LARGURA - MARGEM - 60,
      MARGEM - 8,
      SOLTOS.arquivo.pagina(numero + 1, paginas.length),
      false,
      8,
    );
    return o;
  });
}

/** Lê a resposta da rota da nota (dados congelados no envio) para o gerador; `null` se vier faltando algo. */
export function lerNota(bruto: unknown): NotaParaPdf | null {
  const n = (typeof bruto === 'object' && bruto !== null ? bruto : null) as Record<
    string,
    unknown
  > | null;
  if (!n || !Array.isArray(n.itens)) return null;
  const txt = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
  const obj = (v: unknown) =>
    typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};
  const itens = n.itens.map((i) => {
    const x = obj(i);
    return {
      codigo: txt(x.codigo),
      nome: txt(x.nome),
      tamTon: txt(x.tamTon),
      quantidade: txt(x.quantidade),
      preco: reais(txt(x.precoRemessa)),
      subtotal: reais(txt(x.subtotal)),
      precoGs: guaranis(txt(x.precoEmGuarani)),
      subtotalGs: guaranis(txt(x.subtotalEmGuarani)),
    };
  });
  const cot = obj(n.cotacao);
  const enviada = txt(n.enviadaEm);
  const tipo = txt(n.tipo);
  return {
    loja: txt(n.loja) || 'Corona Semijoias',
    codigo: txt(n.codigo),
    numero: txt(n.numero),
    vendedor: txt(obj(n.vendedor).nome),
    praca: txt(n.praca),
    semana: txt(obj(n.semana).numero),
    tipo:
      tipo === 'REPOSICAO'
        ? SOLTOS.arquivo.nota.reposicao
        : tipo === 'NOVA'
          ? SOLTOS.arquivo.nota.nova
          : tipo,
    enviadaEm: enviada ? dataEHoraParaTela(enviada) : '',
    cancelada: n.cancelada === true,
    motivoDoCancelamento: txt(n.motivoDoCancelamento),
    itens,
    totalPecas: txt(n.totalPecas),
    totalValor: txt(n.totalValor),
    cotacao:
      txt(cot.data) && txt(cot.totalEmDolar) && txt(cot.totalEmGuarani)
        ? {
            data: txt(cot.data),
            totalEmDolar: txt(cot.totalEmDolar),
            totalEmGuarani: txt(cot.totalEmGuarani),
          }
        : null,
  };
}
