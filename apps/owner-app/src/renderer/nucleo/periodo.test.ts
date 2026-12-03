import { describe, expect, it } from 'vitest';
import { atalhoDasDatas, datasDoAtalho } from './periodo';

describe('atalhos de período dos informes', () => {
  // 02/12/2026 é uma quarta-feira.
  const hoje = '2026-12-02';

  it('hoje, esta semana (de segunda até hoje) e este mês (do dia 1 até hoje)', () => {
    expect(datasDoAtalho('hoje', hoje)).toEqual({ de: hoje, ate: hoje });
    expect(datasDoAtalho('semana', hoje)).toEqual({ de: '2026-11-30', ate: hoje });
    expect(datasDoAtalho('mes', hoje)).toEqual({ de: '2026-12-01', ate: hoje });
    expect(datasDoAtalho('todo', hoje)).toEqual({ de: '', ate: '' });
  });

  it('no domingo a semana começa na segunda anterior; na segunda é o próprio dia', () => {
    expect(datasDoAtalho('semana', '2026-12-06').de).toBe('2026-11-30');
    expect(datasDoAtalho('semana', '2026-11-30').de).toBe('2026-11-30');
  });

  it('reconhece o atalho pelas datas; o que não é atalho fica em "escolher datas"', () => {
    expect(atalhoDasDatas('', '', hoje, true)).toBe('todo');
    expect(atalhoDasDatas('', '', hoje, false)).toBe('datas');
    expect(atalhoDasDatas('2026-12-01', hoje, hoje, true)).toBe('mes');
    expect(atalhoDasDatas('2026-11-30', hoje, hoje, true)).toBe('semana');
    expect(atalhoDasDatas(hoje, hoje, hoje, true)).toBe('hoje');
    expect(atalhoDasDatas('2026-11-01', '2026-11-09', hoje, true)).toBe('datas');
    expect(atalhoDasDatas('2026-11-01', '', hoje, true)).toBe('datas');
  });
});
