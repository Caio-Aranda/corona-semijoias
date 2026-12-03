import { hojeEmBrasilia } from './datas';

/** Os botões de período dos informes (revisão 3, seção 3.1 H): só preenchem o "De" e o "Até". */
export type AtalhoDePeriodo = 'todo' | 'hoje' | 'semana' | 'mes' | 'datas';

export interface Datas {
  de: string;
  ate: string;
}

/** "2026-12-02" menos `dias` dias, no mesmo formato. */
function antes(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

/** As datas de cada botão, contando o dia de hoje em Brasília. A semana vai de segunda até hoje. */
export function datasDoAtalho(
  atalho: Exclude<AtalhoDePeriodo, 'datas'>,
  hoje: string = hojeEmBrasilia(),
): Datas {
  switch (atalho) {
    case 'hoje':
      return { de: hoje, ate: hoje };
    case 'semana': {
      const diasDesdeSegunda = (new Date(`${hoje}T12:00:00Z`).getUTCDay() + 6) % 7;
      return { de: antes(hoje, diasDesdeSegunda), ate: hoje };
    }
    case 'mes':
      return { de: `${hoje.slice(0, 8)}01`, ate: hoje };
    case 'todo':
      return { de: '', ate: '' };
  }
}

/** Qual botão está marcado para estas datas. `temTodo`: o informe aceita ficar sem período. */
export function atalhoDasDatas(
  de: string,
  ate: string,
  hoje: string = hojeEmBrasilia(),
  temTodo = true,
): AtalhoDePeriodo {
  if (!de && !ate) return temTodo ? 'todo' : 'datas';
  for (const atalho of ['mes', 'semana', 'hoje'] as const) {
    const d = datasDoAtalho(atalho, hoje);
    if (d.de === de && d.ate === ate) return atalho;
  }
  return 'datas';
}
