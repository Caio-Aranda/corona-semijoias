import { EstadoDaLista as EstadoDaListaDaUi, type EstadoDaListaProps } from '@corona/ui';
import { TEXTOS } from '../textos';

/**
 * Os estados de toda lista (carregando, erro, conteúdo) com o botão de nova tentativa no idioma da tela. O componente de `@corona/ui`
 * só sabe o português; aqui o rótulo vem do idioma escolhido (revisão 3, achado 1.7).
 */
export function EstadoDaLista({
  rotuloTentarDeNovo = TEXTOS.lista.tentarDeNovo,
  ...resto
}: EstadoDaListaProps) {
  return <EstadoDaListaDaUi rotuloTentarDeNovo={rotuloTentarDeNovo} {...resto} />;
}
