import { textosVivos } from './idioma/idioma';

/**
 * Imprimir a nota da maleta direto na impressora, guardar em PDF e as maletas em aberto na ficha do
 * representante (issue 406). Os textos da nota em si continuam em `textos-maletas.ts`.
 */
export const TEXTOS_DE_IMPRESSAO = textosVivos(
  'impressao',
  {
    imprimir: 'Imprimir nota',
    imprimirDe: (vendedor: string) => `Imprimir nota: ${vendedor}`,
    abrindo: 'Abrindo a impressão...',
    guardarPdf: 'Guardar em PDF',
    guardarPdfDe: (vendedor: string) => `Guardar em PDF a nota de ${vendedor}`,
    impresso: 'A nota foi para a impressora.',
    semImpressora:
      'Este computador não tem impressora instalada. Instale a impressora no Windows ou use o botão "Guardar em PDF".',
    erro: 'Não foi possível abrir a impressão agora. Tente de novo ou use o botão "Guardar em PDF".',
    abertas: {
      titulo: 'Maletas em aberto',
      legenda: 'Maletas enviadas a este representante e ainda não acertadas',
      vazia:
        'Este representante não tem maleta em aberto. As maletas enviadas aparecem aqui até o acerto.',
      carregando: 'Buscando as maletas...',
      abrirDe: (codigo: string) => `Abrir a maleta ${codigo}`,
    },
  },
  {
    imprimir: 'Imprimir nota',
    imprimirDe: (vendedor: string) => `Imprimir nota: ${vendedor}`,
    abrindo: 'Abriendo la impresión...',
    guardarPdf: 'Guardar en PDF',
    guardarPdfDe: (vendedor: string) => `Guardar en PDF la nota de ${vendedor}`,
    impresso: 'La nota fue a la impresora.',
    semImpressora:
      'Esta computadora no tiene impresora instalada. Instale la impresora en Windows o use el botón "Guardar en PDF".',
    erro: 'No se pudo abrir la impresión ahora. Intente de nuevo o use el botón "Guardar en PDF".',
    abertas: {
      titulo: 'Maletas abiertas',
      legenda: 'Maletas enviadas a este representante y todavía sin acerto',
      vazia:
        'Este representante no tiene maleta abierta. Las maletas enviadas aparecen aquí hasta el acerto.',
      carregando: 'Buscando las maletas...',
      abrirDe: (codigo: string) => `Abrir la maleta ${codigo}`,
    },
  },
);
