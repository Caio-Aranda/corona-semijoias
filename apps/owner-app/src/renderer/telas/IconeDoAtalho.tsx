import { Icone, type NomeDoIcone } from '@corona/ui';

/** O desenho de cada atalho do início: os mesmos ícones do menu (um conjunto só, em @corona/ui). */
const DESENHO_DO_ATALHO: Readonly<Record<string, NomeDoIcone>> = {
  painel: 'grafico',
  montar: 'maleta',
  receber: 'receber',
  acerto: 'conferido',
  cadastrar: 'adicionar',
  relatorios: 'documento',
};

/** Ícone de linha, dourado escuro, só para enfeitar o atalho (o nome do atalho já diz tudo). */
export function IconeDoAtalho({ nome }: { nome: string }) {
  return <Icone nome={DESENHO_DO_ATALHO[nome] ?? 'documento'} tamanho={28} />;
}
