import { describe, expect, it, vi } from 'vitest';
import { gerarFolhaDaNota } from './folha-da-nota';
import { desenharNota, type NotaParaPdf } from './pdf-nota';

function nota(quantas: number, extra: Partial<NotaParaPdf> = {}): NotaParaPdf {
  return {
    loja: 'Corona Semijoias',
    codigo: '0007',
    numero: 'S12-V7-1',
    vendedor: 'Maria <Souza> & Cia',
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
      precoGs: 'Gs. 11.800',
      subtotalGs: 'Gs. 23.600',
    })),
    totalPecas: String(quantas * 2),
    totalValor: String(quantas * 20),
    cotacao: { data: '2026-11-09', totalEmDolar: '36.35', totalEmGuarani: '224000.00' },
    ...extra,
  };
}

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

describe('folha da nota para a impressora (issue 406)', () => {
  it('traz cada texto do PDF, na mesma ordem e no mesmo lugar, uma folha A4 por página', () => {
    const n = nota(120);
    const paginas = desenharNota(n);
    const html = gerarFolhaDaNota(n);
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html.match(/<svg /g)).toHaveLength(paginas.length);
    expect(html).toContain('@page { size: A4; margin: 0; }');
    let desde = 0;
    for (const pagina of paginas) {
      for (const d of pagina) {
        if (d.tipo !== 'texto') continue;
        // y do PDF conta de baixo para cima; na folha, de cima para baixo.
        const marca = `y="${(842 - d.y).toFixed(2)}"`;
        const onde = html.indexOf(`>${escapar(d.s)}</text>`, desde);
        expect(onde, d.s).toBeGreaterThan(-1);
        expect(html.lastIndexOf(marca, onde)).toBeGreaterThan(desde - 1);
        desde = onde;
      }
    }
  });

  it('mostra o Guaraní por peça, a cotação e as duas assinaturas', () => {
    const html = gerarFolhaDaNota(nota(3));
    for (const t of [
      'Gs. 11.800',
      'Gs. 23.600',
      'US$ 36,35',
      'Cotação do Banco Central do dia do envio (09/11/2026).',
      'Dona',
      'Representante: Maria &lt;Souza&gt; &amp; Cia',
      'Maleta: 0007 (S12-V7-1)',
    ]) {
      expect(html).toContain(t);
    }
  });

  it('em espanhol, a assinatura da dona sai "Dueña" no PDF e na folha (issue 410)', async () => {
    // A nota guarda os textos quando o módulo carrega: carregar de novo já em espanhol.
    vi.resetModules();
    const idioma = await import('../../idioma/idioma');
    idioma.definirIdioma('es');
    try {
      const pdf = await import('./pdf-nota');
      const folha = await import('./folha-da-nota');
      const textos = pdf
        .desenharNota(nota(3))
        .flat()
        .flatMap((d) => (d.tipo === 'texto' ? [d.s] : []));
      expect(textos).toContain('Dueña');
      expect(textos).not.toContain('Vendedor');
      expect(folha.gerarFolhaDaNota(nota(3))).toContain('>Dueña</text>');
    } finally {
      idioma.definirIdioma('pt');
    }
  });

  it('não leva script nem busca nada fora da folha', () => {
    const html = gerarFolhaDaNota(nota(2, { vendedor: '<script>alert(1)</script>' }));
    expect(html).not.toContain('<script>');
    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/https?:/);
  });

  it('o título da folha é o nome da nota (aparece na fila da impressora)', () => {
    expect(gerarFolhaDaNota(nota(1))).toContain('<title>Nota de remessa 0007 (S12-V7-1)</title>');
  });
});
