import type { ReactNode } from 'react';

export interface ColunaDaTabela {
  chave: string;
  titulo: string;
  /** Alinha à direita (valores e quantidades). */
  numerica?: boolean;
}

/** As colunas dos botões da linha são reconhecidas pela chave; a tela pode fixá-las à direita pelo CSS. */
const CHAVES_DE_ACOES: readonly string[] = ['acoes', '_abrir'];

/** Colunas de código, telefone e documento: o texto não quebra no meio ("EJ-" numa linha e "002" na outra). */
const CHAVES_DE_CODIGO: readonly string[] = [
  'codigo',
  'nota',
  'numero',
  'telefone',
  'whatsapp',
  'cnpj',
  'documento',
];

function classeDaColuna(c: ColunaDaTabela): string | undefined {
  if (CHAVES_DE_ACOES.includes(c.chave)) return 'cs-acoes';
  return c.numerica ? 'cs-numero' : undefined;
}

function classeDaCelulaDaColuna(c: ColunaDaTabela): string | undefined {
  if (CHAVES_DE_CODIGO.includes(c.chave)) return 'cs-codigo';
  return classeDaColuna(c);
}

export interface TabelaProps {
  /** Descreve o que a tabela mostra; também ajuda leitores de tela. */
  legenda: string;
  colunas: readonly ColunaDaTabela[];
  linhas: readonly Record<string, ReactNode>[];
  /** Texto quando não há linhas, ex.: "Nenhuma peça nesta maleta." */
  textoVazio?: string;
  /** A tela já mostra um título igual logo acima: a legenda fica só para o leitor de tela (não aparece repetida). */
  legendaSoParaLeitor?: boolean;
}

/** Tabela de leitura rápida: texto escuro, linhas altas, sem enfeite. */
export function Tabela({
  legenda,
  colunas,
  linhas,
  textoVazio = 'Nada para mostrar.',
  legendaSoParaLeitor = false,
}: TabelaProps) {
  return (
    <table className="cs-tabela">
      <caption className={legendaSoParaLeitor ? 'cs-so-para-leitor' : undefined}>{legenda}</caption>
      <thead>
        <tr>
          {colunas.map((c) => (
            <th key={c.chave} scope="col" className={classeDaColuna(c)}>
              {c.titulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.length === 0 ? (
          <tr>
            <td colSpan={colunas.length}>{textoVazio}</td>
          </tr>
        ) : (
          linhas.map((linha, i) => (
            <tr key={i}>
              {colunas.map((c) => (
                <td key={c.chave} className={classeDaCelulaDaColuna(c)}>
                  {linha[c.chave]}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}
