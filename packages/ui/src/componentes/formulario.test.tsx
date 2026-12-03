import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { BarraDoFormulario } from './BarraDoFormulario';
import { BlocoDoFormulario } from './BlocoDoFormulario';
import { Campo } from './Campo';
import { DEPARTAMENTOS_E_ESTADOS } from './departamentos';
import { GradeDeCampos } from './GradeDeCampos';

const css = readFileSync(join(process.cwd(), 'src', 'componentes.css'), 'utf8');

describe('GradeDeCampos', () => {
  it('é uma grade que guarda os campos lado a lado', () => {
    render(
      <GradeDeCampos>
        <Campo rotulo="Teléfono" largura="metade" />
        <Campo rotulo="WhatsApp" largura="metade" />
      </GradeDeCampos>,
    );
    const grade = screen.getByLabelText('Teléfono').closest('.cs-grade');
    expect(grade).not.toBeNull();
    expect(grade).toContainElement(screen.getByLabelText('WhatsApp'));
  });

  it('o Campo recebe a classe da largura pedida', () => {
    render(
      <GradeDeCampos>
        <Campo rotulo="Nombre" largura="inteira" />
        <Campo rotulo="Número" largura="estreita" />
        <Campo rotulo="Fecha" largura="data" type="date" />
        <Campo rotulo="Valor" largura="valor" prefixo="R$" />
        <Campo rotulo="Livre" />
      </GradeDeCampos>,
    );
    const celula = (r: string) => screen.getByLabelText(r).closest('.cs-campo');
    expect(celula('Nombre')).toHaveClass('cs-celula--inteira');
    expect(celula('Número')).toHaveClass('cs-celula--estreita');
    expect(celula('Fecha')).toHaveClass('cs-celula--data');
    expect(celula('Valor')).toHaveClass('cs-celula--valor');
    expect(celula('Livre')).not.toHaveClass('cs-celula--inteira');
  });

  it('o "R$" fica dentro do campo, sem entrar no nome do campo', () => {
    render(<Campo rotulo="Precio" largura="valor" prefixo="R$" />);
    const entrada = screen.getByLabelText('Precio');
    expect(entrada.closest('.cs-campo__com-prefixo')).not.toBeNull();
    expect(screen.getByText('R$')).toHaveAttribute('aria-hidden', 'true');
  });

  it('a CSS tem a grade de 12 colunas e as larguras', () => {
    expect(css).toMatch(/\.cs-grade\s*{[^}]*repeat\(12,/);
    for (const l of ['inteira', 'larga', 'metade', 'terco', 'estreita', 'data', 'valor']) {
      expect(css).toContain(`.cs-grade > .cs-celula--${l}`);
    }
  });
});

describe('BlocoDoFormulario', () => {
  it('mostra o título pequeno e guarda os campos numa grade', () => {
    render(
      <BlocoDoFormulario titulo="Contacto">
        <Campo rotulo="Correo" largura="metade" />
      </BlocoDoFormulario>,
    );
    expect(screen.getByRole('group', { name: 'Contacto' })).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Contacto' }).querySelector('.cs-grade'),
    ).not.toBeNull();
  });
});

describe('BarraDoFormulario', () => {
  it('fica presa no pé da janela (sticky)', () => {
    render(
      <BarraDoFormulario>
        <button type="submit">Guardar</button>
      </BarraDoFormulario>,
    );
    expect(screen.getByRole('button', { name: 'Guardar' }).parentElement).toHaveClass(
      'cs-barra-do-formulario',
    );
    expect(css).toMatch(/\.cs-barra-do-formulario\s*{[^}]*position:\s*sticky;[^}]*bottom:\s*0/);
  });
});

describe('sugestões no campo de texto (issue #380)', () => {
  it('liga o campo à lista de departamentos e estados, sem deixar de ser texto livre', () => {
    const { container } = render(
      <Campo rotulo="Departamento" sugestoes={DEPARTAMENTOS_E_ESTADOS} onChange={() => {}} />,
    );
    const campo = screen.getByLabelText('Departamento');
    expect(campo.tagName).toBe('INPUT');
    const lista = container.querySelector(`datalist[id="${campo.getAttribute('list')}"]`);
    const valores = [...(lista?.querySelectorAll('option') ?? [])].map((o) => o.value);
    expect(valores).toHaveLength(45);
    expect(valores).toEqual(expect.arrayContaining(['Amambay', 'Alto Paraná', 'MS', 'SP']));
  });
});
