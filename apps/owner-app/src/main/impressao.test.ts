import { describe, expect, it, vi } from 'vitest';

vi.mock('electron', () => ({ BrowserWindow: class {}, session: {} }));

describe('como terminou a impressão (issue 406)', () => {
  it('traduz o que o Electron diz para a tela', async () => {
    const { comoTerminou } = await import('./impressao');
    expect(comoTerminou(true, '')).toBe('impresso');
    expect(comoTerminou(false, 'cancelled')).toBe('cancelado');
    expect(comoTerminou(false, 'Invalid printer settings')).toBe('sem-impressora');
    expect(comoTerminou(false, 'Invalid deviceName provided')).toBe('sem-impressora');
    expect(comoTerminou(false, 'failed')).toBe('erro');
  });
});
