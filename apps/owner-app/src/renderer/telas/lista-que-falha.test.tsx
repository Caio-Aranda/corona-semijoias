// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import type { PonteDoCorona } from '../../shared/ponte';
import { TEXTOS } from '../textos';
import { ListaDeAcertos } from './acertos/ListaDeAcertos';
import { TelaPendencias } from './acertos/TelaPendencias';
import { TelaCreditos } from './devolucoes/TelaCreditos';
import { TelaDevolucoes } from './devolucoes/TelaDevolucoes';
import { TelaPedidosDeAutorizacao } from './devolucoes/TelaPedidosDeAutorizacao';
import { TelaTrocas } from './devolucoes/TelaTrocas';
import { TelaCategoriasDoCaixa } from './financeiro/TelaCategoriasDoCaixa';
import { ListaDeRascunhos } from './maletas/ListaDeRascunhos';
import { TelaClientesAlterados } from './sincronizacao/TelaClientesAlterados';
import { TelaComputadores } from './sincronizacao/TelaComputadores';
import { TelaEnviosComProblema } from './sincronizacao/TelaEnviosComProblema';
import { TelaVendasBloqueadas } from './sincronizacao/TelaVendasBloqueadas';

const ponte = {
  chamarApi: () => Promise.resolve({ ok: false as const, motivo: 'erro' as const }),
} as unknown as PonteDoCorona;

const telas: [string, ReactElement][] = [
  [
    'acertos',
    <ListaDeAcertos
      key="a"
      ponte={ponte}
      chave="0"
      aoAbrir={() => undefined}
      aoComecar={() => undefined}
    />,
  ],
  ['pendências', <TelaPendencias key="p" ponte={ponte} />],
  ['créditos', <TelaCreditos key="c" ponte={ponte} />],
  ['devoluções', <TelaDevolucoes key="d" ponte={ponte} modo="todas" />],
  ['autorizações', <TelaPedidosDeAutorizacao key="au" ponte={ponte} />],
  ['trocas', <TelaTrocas key="t" ponte={ponte} />],
  ['categorias do caixa', <TelaCategoriasDoCaixa key="cat" ponte={ponte} />],
  ['rascunhos', <ListaDeRascunhos key="r" ponte={ponte} chave="0" aoRetomar={() => undefined} />],
  ['clientes alterados', <TelaClientesAlterados key="ca" ponte={ponte} />],
  ['envios com problema', <TelaEnviosComProblema key="e" ponte={ponte} />],
  ['vendas bloqueadas', <TelaVendasBloqueadas key="v" ponte={ponte} />],
];

afterEach(cleanup);

describe('Lista que não carregou não diz que está vazia', () => {
  it.each(telas)('%s', async (_nome, tela) => {
    render(tela);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getAllByText(TEXTOS.lista.naoCarregou).length).toBeGreaterThan(0);
  });

  it('computadores', async () => {
    const soOsVendedores = {
      chamarApi: (p: { operacao: string }) =>
        Promise.resolve(
          p.operacao === 'vendedores.escolha'
            ? { ok: true, dados: { itens: [{ id: 'v1', nome: 'Joana', ativo: true }] } }
            : { ok: false, motivo: 'erro' },
        ),
    } as unknown as PonteDoCorona;
    render(<TelaComputadores ponte={soOsVendedores} />);
    await screen.findByRole('option', { name: 'Joana' });
    await userEvent.setup().selectOptions(screen.getByRole('combobox'), 'v1');
    expect(await screen.findByText(TEXTOS.lista.naoCarregou)).toBeTruthy();
  });
});
