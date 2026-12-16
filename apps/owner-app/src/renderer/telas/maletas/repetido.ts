/** Antes de cadastrar pela janela de passar a maleta: a pessoa já está cadastrada? */
import type { Vendedor } from '../vendedores/dados';

export interface Repetido {
  motivo: 'cedula' | 'nome';
  vendedor: Vendedor;
}

/** Só letras e números: "1.234.567" e "1234567" são a mesma cédula. */
const chaveDoDocumento = (v: unknown): string =>
  typeof v === 'string' ? v.toUpperCase().replace(/[^0-9A-Z]/g, '') : '';

/** Sem acento, sem diferença de maiúsculas e sem espaços sobrando. */
export const chaveDoNome = (nome: string): string =>
  nome
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export function acharRepetido(
  vendedores: readonly Vendedor[],
  corpo: Record<string, unknown>,
): Repetido | null {
  const cedula = chaveDoDocumento(corpo.rgIe);
  if (cedula) {
    const igual = vendedores.find(
      (v) => chaveDoDocumento(v.rgIe) === cedula || chaveDoDocumento(v.cpfCnpj) === cedula,
    );
    if (igual) return { motivo: 'cedula', vendedor: igual };
  }
  const nome = chaveDoNome(typeof corpo.nome === 'string' ? corpo.nome : '');
  const xara = vendedores.find((v) => chaveDoNome(v.nome) === nome);
  return xara ? { motivo: 'nome', vendedor: xara } : null;
}
