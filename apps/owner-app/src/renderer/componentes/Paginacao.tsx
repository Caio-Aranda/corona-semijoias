import { Paginacao as PaginacaoDaUi, type PaginacaoProps } from '@corona/ui';
import { TEXTOS } from '../textos';

/** As páginas das listas no idioma da tela. O componente de `@corona/ui` só sabe o português. */
export function Paginacao(props: PaginacaoProps) {
  return (
    <PaginacaoDaUi
      rotuloAnterior={TEXTOS.lista.anterior}
      rotuloProxima={TEXTOS.lista.proxima}
      rotuloDaPagina={TEXTOS.lista.pagina}
      {...props}
    />
  );
}
