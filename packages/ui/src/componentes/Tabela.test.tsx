import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Tabela } from './Tabela';

describe('Tabela', () => {
  it.each(['codigo', 'telefone', 'whatsapp', 'cnpj', 'documento'])(
    'o valor da coluna "%s" não quebra no meio',
    (chave) => {
      render(
        <Tabela
          legenda="Lista"
          colunas={[{ chave, titulo: 'Coluna' }]}
          linhas={[{ [chave]: '(67) 99999-0000' }]}
        />,
      );
      expect(screen.getByRole('cell')).toHaveClass('cs-codigo');
    },
  );
});
