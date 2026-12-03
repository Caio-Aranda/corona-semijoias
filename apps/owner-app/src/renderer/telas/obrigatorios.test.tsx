// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PonteDoCorona } from '../../shared/ponte';
import { TEXTOS } from '../textos';
import { CabecalhoDaCompra } from './compras/CabecalhoDaCompra';
import { CadastroRapido } from './compras/CadastroRapido';
import { LancarNoCaixa } from './financeiro/LancarNoCaixa';
import { NovaMaleta } from './maletas/NovaMaleta';
import { FichaDoProduto } from './produtos/FichaDoProduto';
import { FormularioDeUsuario } from './usuarios/FormularioDeUsuario';
import {
  CAMPOS_DA_TELA_DA_REFERENCIA,
  CAMPOS_DA_TELA_DAS_ABAS,
  CAMPOS_DO_CADASTRO,
} from './vendedores/campos';
import { FormularioDeCampos } from './vendedores/FormularioDeCampos';

const ponte = {
  chamarApi: vi.fn(() => Promise.resolve({ ok: false as const, motivo: 'erro' as const })),
} as unknown as PonteDoCorona;
const nada = () => undefined;

afterEach(cleanup);

/** Os rótulos dos campos que a tela marca como obrigatórios (o CSS põe o " *" neles). */
function marcados(raiz: HTMLElement): string[] {
  return [...raiz.querySelectorAll('[aria-required="true"]')].map((campo) => {
    const rotulo = raiz.querySelector(`label[for="${campo.id}"]`);
    return rotulo?.textContent ?? campo.id;
  });
}

const aviso = () => screen.getByText(TEXTOS.formulario.comAsterisco);

describe('" *" nos campos obrigatórios fora dos cadastros comuns (issue #380)', () => {
  it('representante: nome e limite; marcar "Sem limite" tira o " *" do limite', () => {
    const { container, rerender } = render(
      <FormularioDeCampos
        idBase="v"
        campos={CAMPOS_DO_CADASTRO}
        registro={{ version: 0 }}
        salvar={() => Promise.resolve({ ok: true, dados: {} })}
        aoSalvo={nada}
        aoAtualizar={nada}
        aoMudarSujo={nada}
      />,
    );
    expect(marcados(container)).toHaveLength(2);
    aviso();
    rerender(
      <FormularioDeCampos
        key="sem-limite"
        idBase="v"
        campos={CAMPOS_DO_CADASTRO}
        registro={{ version: 0, semLimite: true }}
        salvar={() => Promise.resolve({ ok: true, dados: {} })}
        aoSalvo={nada}
        aoAtualizar={nada}
        aoMudarSujo={nada}
      />,
    );
    expect(marcados(container)).toHaveLength(1);
  });

  it('referência: o nome da pessoa; aba sem obrigatório não mostra o aviso', () => {
    const { container, rerender } = render(
      <FormularioDeCampos
        idBase="ref"
        campos={CAMPOS_DA_TELA_DA_REFERENCIA}
        registro={{ version: 0 }}
        salvar={() => Promise.resolve({ ok: true, dados: {} })}
        aoSalvo={nada}
        aoAtualizar={nada}
        aoMudarSujo={nada}
      />,
    );
    expect(marcados(container)).toHaveLength(1);
    rerender(
      <FormularioDeCampos
        key="endereco"
        idBase="end"
        campos={CAMPOS_DA_TELA_DAS_ABAS.endereco}
        registro={{ version: 0 }}
        salvar={() => Promise.resolve({ ok: true, dados: {} })}
        aoSalvo={nada}
        aoAtualizar={nada}
        aoMudarSujo={nada}
      />,
    );
    expect(marcados(container)).toHaveLength(0);
    expect(screen.queryByText(TEXTOS.formulario.comAsterisco)).toBeNull();
  });

  it('usuário novo: nome, usuário e, no acesso de representante, o representante', () => {
    const { container } = render(
      <FormularioDeUsuario
        ponte={ponte}
        usuario={null}
        aoSalvar={nada}
        aoCancelar={nada}
        aoAtualizar={nada}
      />,
    );
    expect(marcados(container)).toHaveLength(3);
    aviso();
  });

  it('produto novo: código, nome, categoria e os dois preços', () => {
    const { container } = render(
      <FichaDoProduto ponte={ponte} produtoId={null} aoVoltar={nada} aoAbrirOutro={nada} />,
    );
    expect(marcados(container)).toHaveLength(5);
    aviso();
  });

  it('cadastro rápido da compra: código, nome, categoria e os dois preços', () => {
    const { container } = render(
      <CadastroRapido
        ponte={ponte}
        codigo="X1"
        fornecedorId=""
        aoCadastrar={nada}
        aoCancelar={nada}
      />,
    );
    expect(marcados(container)).toHaveLength(5);
    aviso();
  });

  it('caixa: data, valor, forma, categoria e descrição', () => {
    const { container } = render(
      <LancarNoCaixa ponte={ponte} categoriasBrutas={[]} aoFeito={nada} aoCancelar={nada} />,
    );
    expect(marcados(container)).toHaveLength(5);
    aviso();
  });

  it('maleta nova: representante e semana', () => {
    const { container } = render(<NovaMaleta ponte={ponte} aoCriar={nada} />);
    expect(marcados(container)).toHaveLength(2);
    aviso();
  });

  it('cabeçalho da compra: fornecedor e data', () => {
    const { container } = render(
      <CabecalhoDaCompra
        ponte={ponte}
        valores={{ fornecedorId: '', data: '', numero: '', observacoes: '' }}
        aoMudar={nada}
        tentou={false}
      />,
    );
    expect(marcados(container)).toHaveLength(2);
    aviso();
  });
});
