import { describe, expect, it } from 'vitest';
import { acharVoseo, textosDoCodigo } from './voseo';

describe('acharVoseo: as formas do "vos" que o espanhol da tela não usa', () => {
  it('acha o imperativo agudo, o pronome e o presente do vos', () => {
    expect(acharVoseo('Creá tu contraseña')).toEqual(['tu', 'Creá']);
    expect(acharVoseo('Leé el código. Hacé doble clic. Revisá el código.')).toEqual([
      'Leé',
      'Hacé',
      'Revisá',
    ]);
    expect(acharVoseo('¿Qué querés hacer? Vos tenés que elegí una.')).toEqual([
      'Vos',
      'querés',
      'tenés',
      'elegí',
    ]);
    expect(acharVoseo('Actualizala y conectate. Pedile ayuda.')).toEqual([
      'Actualizala',
      'conectate',
      'Pedile',
    ]);
  });

  it('não acusa o usted nem as palavras certas que terminam em á, é ou í', () => {
    expect(
      acharVoseo(
        'Cree su contraseña. Lea el código. Está listo, así que será rápido. Más tarde, después de las diez, aquí y allí. Guaraní. ¿Qué pasó?',
      ),
    ).toEqual([]);
  });
});

describe('textosDoCodigo', () => {
  it('entrega os textos e deixa de fora comentários e chaves de objeto', () => {
    const fonte = [
      '// Creá esto no conta',
      '/** Leé tampoco */',
      "const T = { 'Já pago': 'Ya pagado', ok: 'Cree su clave', f: (n) => n === 1 ? 'uno' : `varios ${n}` };",
    ].join('\n');
    expect(textosDoCodigo(fonte)).toEqual(['Ya pagado', 'Cree su clave', 'uno', 'varios ${n}']);
  });
});
