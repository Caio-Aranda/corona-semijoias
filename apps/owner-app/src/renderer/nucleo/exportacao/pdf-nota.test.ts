import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { gerarPdfDaNota, lerNota, type NotaParaPdf } from './pdf-nota';

const texto = (b: Uint8Array) => new TextDecoder('latin1').decode(b);
const paginas = (pdf: string) => (pdf.match(/\/Type \/Page /g) ?? []).length;

function nota(quantas: number, extra: Partial<NotaParaPdf> = {}): NotaParaPdf {
  return {
    loja: 'Corona Semijoias',
    numero: 'S12-V7-1',
    vendedor: 'Maria Souza',
    praca: 'Ciudad del Este',
    semana: '12',
    tipo: 'Nova',
    enviadaEm: '10/11/2026 às 09:30',
    cancelada: false,
    motivoDoCancelamento: '',
    itens: Array.from({ length: quantas }, (_, i) => ({
      codigo: `A${i + 1}`,
      nome: `Anel de ouro número ${i + 1}`,
      tamTon: i === 0 ? 'Ouro rosé' : '',
      quantidade: '2',
      preco: 'R$ 10,00',
      subtotal: 'R$ 20,00',
      precoGs: '',
      subtotalGs: '',
    })),
    totalPecas: String(quantas * 2),
    totalValor: String(quantas * 20),
    cotacao: { data: '2026-11-09', totalEmDolar: '36.35', totalEmGuarani: '224000.00' },
    ...extra,
  };
}

describe('PDF da nota de remessa', () => {
  it('uma maleta pequena cabe numa página, com cabeçalho, peças, totais e as duas assinaturas', () => {
    const pdf = texto(gerarPdfDaNota(nota(3)));
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(paginas(pdf)).toBe(1);
    for (const t of [
      'Corona Semijoias',
      'Nota de remessa',
      'S12-V7-1',
      'Maria Souza',
      'Ciudad del Este',
      'Anel de ouro número 1',
      'Tam./Ton.',
      'Ouro rosé',
      'Total de peças: 6',
      'Valor total: R$ 60,00',
      'Cotação do Banco Central do dia do envio \\(09/11/2026\\)',
      'US$ 36,35',
      'Gs. 224.000',
      'Dona',
      'Representante: Maria Souza',
      'Página 1 de 1',
    ]) {
      expect(pdf).toContain(
        t
          .replace(/ú/g, '\xfa')
          .replace(/ç/g, '\xe7')
          .replace(/ã/g, '\xe3')
          .replace(/á/g, '\xe1')
          .replace(/ó/g, '\xf3'),
      );
    }
    expect(pdf).not.toContain('CANCELADA');
  });

  it('maleta grande vira várias páginas, com cabeçalho repetido e assinatura só na última', () => {
    const pdf = texto(gerarPdfDaNota(nota(120)));
    const n = paginas(pdf);
    expect(n).toBeGreaterThan(2);
    expect(pdf.match(/Corona Semijoias - Nota de remessa/g)).toHaveLength(n - 1);
    expect(pdf.match(/\(C\xf3digo\)/g)).toHaveLength(n);
    expect(pdf.match(/\(Dona\)/g)).toHaveLength(1);
    const assinatura = pdf.indexOf('(Dona)');
    expect(assinatura).toBeGreaterThan(pdf.indexOf(`P\xe1gina ${n - 1} de ${n}`));
    expect(assinatura).toBeLessThan(pdf.indexOf(`P\xe1gina ${n} de ${n}`));
    expect(pdf).toContain('Anel de ouro número 120'.replace('ú', '\xfa'));
  });

  it('maleta cancelada sai com a marca CANCELADA em destaque', () => {
    const pdf = texto(
      gerarPdfDaNota(nota(2, { cancelada: true, motivoDoCancelamento: 'Erro de representante' })),
    );
    expect(pdf).toContain('(CANCELADA)');
    expect(pdf).toContain('Erro de representante');
  });

  it('a cotação da dona no envio sai como "Cotação da loja ... às ..." com a hora em que passou a valer', () => {
    const pdf = texto(
      gerarPdfDaNota(
        nota(2, {
          cotacao: { data: '2026-11-23T10:15', totalEmDolar: '36.35', totalEmGuarani: '224000.00' },
        }),
      ),
    );
    // No PDF os parênteses saem com barra: "\(...\)".
    expect(pdf).toContain('Cotação da loja do envio \\(23/11/2026 às 10:15\\).');
    expect(pdf).not.toContain('Banco Central');
  });

  it('sem cotação do dia do envio não escreve Dólar nem Guarani', () => {
    const pdf = texto(gerarPdfDaNota(nota(2, { cotacao: null })));
    expect(pdf).not.toContain('US$');
    expect(pdf).not.toContain('Banco Central');
  });

  it('nome comprido quebra em mais de uma linha sem perder texto', () => {
    const longo =
      'Colar longo de pérolas cultivadas com pingente de zircônia e fecho dourado extra';
    const n = nota(1);
    n.itens[0]!.nome = longo;
    const pdf = texto(gerarPdfDaNota(n));
    expect(pdf).toContain('Colar longo');
    expect(pdf).toContain('dourado extra');
  });

  it('lê a resposta da rota da nota e recusa o que não tem peças', () => {
    expect(lerNota(null)).toBeNull();
    const lida = lerNota({
      loja: 'Corona Semijoias',
      numero: 'S1-V1-1',
      vendedor: { nome: 'Ana' },
      semana: { numero: 1 },
      tipo: 'REPOSICAO',
      itens: [
        {
          codigo: 'X',
          nome: 'Brinco',
          tamTon: 'Aro 16',
          quantidade: 1,
          precoRemessa: '5.00',
          subtotal: '5.00',
          precoEmGuarani: '5900.00',
          subtotalEmGuarani: '5900.00',
        },
      ],
      totalPecas: 1,
      totalValor: '5.00',
    });
    expect(lida).toMatchObject({ vendedor: 'Ana', tipo: 'Reposição', semana: '1', cotacao: null });
    expect(lida?.itens[0]?.preco).toBe('R$ 5,00');
    expect(lida?.itens[0]?.tamTon).toBe('Aro 16');
    expect(lida?.itens[0]?.precoGs).toBe('Gs. 5.900');
    expect(lida?.itens[0]?.subtotalGs).toBe('Gs. 5.900');
  });

  it('cada peça sai também em Guaraní, embaixo do preço e do subtotal em Real', () => {
    const n = nota(2);
    n.itens = n.itens.map((i) => ({ ...i, precoGs: 'Gs. 11.800', subtotalGs: 'Gs. 23.600' }));
    const pdf = texto(gerarPdfDaNota(n));
    expect(pdf).toContain('(Gs. 11.800) Tj');
    expect(pdf).toContain('(Gs. 23.600) Tj');
    expect(pdf).toContain('(R$ 10,00) Tj');
  });

  it('sem cotação a peça não ganha linha em Guaraní', () => {
    const pdf = texto(gerarPdfDaNota(nota(2, { cotacao: null })));
    expect(pdf).not.toContain('(Gs. ');
  });
});

describe('PDF da nota: tabela com linhas', () => {
  it('desenha o fundo do cabeçalho e as linhas finas da tabela, em cada página', () => {
    const pdf = texto(gerarPdfDaNota(nota(80)));
    expect(paginas(pdf)).toBeGreaterThan(1);
    expect((pdf.match(/0\.92 g/g) ?? []).length).toBe(paginas(pdf));
    expect((pdf.match(/0\.45 G 0\.4 w/g) ?? []).length).toBeGreaterThanOrEqual(paginas(pdf) - 1);
  });
});

/**
 * Issue 406: a nota passou a ser desenhada uma vez só e entregue ao PDF e à impressão. O arquivo do
 * "Guardar en PDF" não pode mudar nem num byte: as impressões digitais abaixo saíram do gerador de antes.
 */
describe('PDF da nota: o mesmo arquivo de antes', () => {
  const digital = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
  const comGuarani = (n: NotaParaPdf): NotaParaPdf => ({
    ...n,
    itens: n.itens.map((i) => ({ ...i, precoGs: 'Gs. 11.800', subtotalGs: 'Gs. 23.600' })),
  });
  it.each([
    ['pequena', () => nota(3), '46adc4bd7312f2d1e6673245fafafa1dae363375247826c31a84af5660b3225b'],
    [
      'com Guaraní e código',
      () => comGuarani(nota(4, { codigo: '0007' })),
      '6f58beb66a7b4440b11226349374bb9955383c8d1d3120f2f12a558950faa99a',
    ],
    [
      'várias páginas',
      () => comGuarani(nota(120)),
      'b92fbcb59540118215d81a368d69e28594459fc2805d16176a3c3d6b023affd9',
    ],
    [
      'cancelada',
      () => nota(2, { cancelada: true, motivoDoCancelamento: 'Erro de representante' }),
      '0ed85d42579aba3adba499b46998ce78b9f651a95ec7cf3d9ddb91395e1996e7',
    ],
    [
      'sem cotação',
      () => nota(2, { cotacao: null }),
      '69300f0544a23f656367a2fdd6840230e18364e439c5226ed2d5b5298bf317b3',
    ],
    [
      'cotação da loja',
      () =>
        nota(2, {
          cotacao: { data: '2026-11-23T10:15', totalEmDolar: '36.35', totalEmGuarani: '224000.00' },
        }),
      '13d2134b1638db7dfb518a25e30336e93b620d4863638383c193392aae36ab1a',
    ],
  ])('nota %s', (_nome, montar, esperada) => {
    expect(digital(gerarPdfDaNota(montar()))).toBe(esperada);
  });
});
