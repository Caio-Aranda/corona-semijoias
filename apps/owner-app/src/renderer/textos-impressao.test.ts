import { afterEach, describe, expect, it } from 'vitest';
import { definirIdioma } from './idioma/idioma';
import { TEXTOS_DE_IMPRESSAO as I } from './textos-impressao';

afterEach(() => definirIdioma('pt'));

describe('textos de imprimir a nota (issue 406)', () => {
  it('em espanhol: Imprimir nota, Guardar en PDF, Maletas abiertas e o aviso sem impressora', () => {
    definirIdioma('es');
    expect(I.imprimir).toBe('Imprimir nota');
    expect(I.guardarPdf).toBe('Guardar en PDF');
    expect(I.abertas.titulo).toBe('Maletas abiertas');
    expect(I.semImpressora).toBe(
      'Esta computadora no tiene impresora instalada. Instale la impresora en Windows o use el botón "Guardar en PDF".',
    );
    expect(I.impresso).toBe('La nota fue a la impresora.');
    expect(I.abertas.abrirDe('0007')).toBe('Abrir la maleta 0007');
  });

  it('em português: Guardar em PDF e Maletas em aberto', () => {
    definirIdioma('pt');
    expect(I.guardarPdf).toBe('Guardar em PDF');
    expect(I.abertas.titulo).toBe('Maletas em aberto');
  });

  it('sem termo técnico na tela', () => {
    for (const idioma of ['pt', 'es'] as const) {
      definirIdioma(idioma);
      const textos = JSON.stringify(I);
      expect(textos).not.toMatch(/\b(status|html|sync|erro \d|webContents)\b/i);
    }
  });
});
