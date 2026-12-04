/**
 * Ícones de linha (24 x 24, traço arredondado), desenhados aqui mesmo: nada vem da internet e nenhuma biblioteca é
 * carregada. Só enfeitam: o texto ao lado (o nome do menu, o nome do atalho) já diz tudo, então o desenho fica escondido
 * dos leitores de tela. Os nomes são genéricos (casa, maleta, etiqueta...): quem escolhe qual vai em cada tela é o app.
 */
const CAMINHOS = {
  casa: ['M3 11l9-8 9 8', 'M5 10v10h14V10', 'M10 20v-6h4v6'],
  grafico: ['M4 20V10', 'M10 20V4', 'M16 20v-8', 'M22 20H2'],
  maleta: ['M3 8h18v12H3z', 'M8 8V5h8v3', 'M3 13h18'],
  montar: ['M3 8h18v12H3z', 'M8 8V5h8v3', 'M12 11v6', 'M9 14h6'],
  cadeado: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4', 'M12 15v2'],
  receber: ['M12 3v12', 'M7 10l5 5 5-5', 'M4 19h16'],
  conferido: ['M5 12l5 5 9-10', 'M3 4h18v16H3z'],
  adicionar: ['M12 5v14', 'M5 12h14', 'M3 3h18v18H3z'],
  documento: ['M6 3h9l4 4v14H6z', 'M9 12h7', 'M9 16h7'],
  etiqueta: ['M3 12V3h9l9 9-9 9z', 'M7.5 7.5h.01'],
  caminhao: [
    'M2 6h12v10H2z',
    'M14 10h4l3 3v3h-7',
    'M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    'M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  ],
  pasta: ['M3 6h6l2 2h10v11H3z'],
  local: ['M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z', 'M12 9.5h.01'],
  calendario: ['M4 5h16v16H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  proibido: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M5.6 5.6l12.8 12.8'],
  pessoas: [
    'M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
    'M2 21v-1a7 7 0 0 1 14 0v1',
    'M16 3.5a4 4 0 0 1 0 7',
    'M22 21v-1a6 6 0 0 0-4-5.6',
  ],
  pessoa: ['M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M4 21v-1a8 8 0 0 1 16 0v1'],
  estoque: ['M3 7l9-4 9 4v10l-9 4-9-4z', 'M3 7l9 4 9-4', 'M12 11v10'],
  entradasESaidas: ['M7 4v16', 'M3 8l4-4 4 4', 'M17 20V4', 'M13 16l4 4 4-4'],
  alerta: ['M12 3l10 18H2z', 'M12 10v5', 'M12 18h.01'],
  contagem: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
  carrinho: ['M2 4h3l2.5 11h11l2-8H6.2', 'M9 20h.01', 'M17 20h.01'],
  dinheiro: ['M2 6h20v12H2z', 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M6 12h.01', 'M18 12h.01'],
  pagar: ['M12 20V6', 'M6 12l6-6 6 6', 'M4 3h16'],
  aReceber: ['M12 4v14', 'M6 12l6 6 6-6', 'M4 21h16'],
  cambio: ['M4 8h14', 'M14 4l4 4-4 4', 'M20 16H6', 'M10 12l-4 4 4 4'],
  computador: ['M3 4h18v12H3z', 'M8 20h8', 'M12 16v4'],
  enviar: ['M3 11l18-8-7 18-2-8z', 'M12 13l9-10'],
  sino: ['M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z', 'M10 21h4'],
  porcento: [
    'M19 5L5 19',
    'M4 6.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    'M15 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  ],
  devolver: ['M9 14L4 9l5-5', 'M4 9h11a5 5 0 0 1 0 10h-3'],
  cartao: ['M2 6h20v12H2z', 'M2 10h20', 'M6 15h4'],
  escudo: ['M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6z'],
  lupa: ['M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0', 'M21 21l-5-5'],
  lista: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  abrirParaBaixo: ['M6 9l6 6 6-6'],
  marcado: ['M5 12l5 5 9-10'],
  sair: ['M15 4h4v16h-4', 'M10 17l5-5-5-5', 'M15 12H3'],
} as const satisfies Record<string, readonly string[]>;

export type NomeDoIcone = keyof typeof CAMINHOS;

export interface IconeProps {
  nome: NomeDoIcone;
  /** Lado em pixels. */
  tamanho?: number;
  /** Grossura do traço. */
  traco?: number;
}

/** Ícone de linha na cor do texto em volta (currentColor), escondido dos leitores de tela. */
export function Icone({ nome, tamanho = 20, traco = 1.8 }: IconeProps) {
  return (
    <svg
      className="cs-icone"
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth={traco}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {CAMINHOS[nome].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
