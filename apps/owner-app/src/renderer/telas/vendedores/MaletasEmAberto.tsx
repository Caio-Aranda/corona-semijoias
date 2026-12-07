import { Botao, Tabela } from '@corona/ui';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { chamarTodasAsPaginas, useBusca } from '../../nucleo/chamadas';
import { TEXTOS_DE_IMPRESSAO } from '../../textos-impressao';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { BotaoImprimirNota } from '../maletas/BotaoImprimirNota';
import { Dinheiro } from '../maletas/Dinheiro';
import { lerPaginaDeMaletas, type Maleta } from '../maletas/dados';

const A = TEXTOS_DE_IMPRESSAO.abertas;
const T = TEXTOS_DE_MALETAS;
const L = T.gerir.lista;

/** Enviada e ainda sem acerto: é a maleta que está com o representante e tem nota para imprimir. */
const SITUACOES_EM_ABERTO: readonly string[] = ['ENVIADA', 'CONFERIDA', 'EM_ACERTO'];

export function maletasEmAberto(maletas: readonly Maleta[]): Maleta[] {
  return maletas.filter((m) => SITUACOES_EM_ABERTO.includes(m.status) && m.enviadaEm !== '');
}

/** Ficha do representante → "Maletas em aberto": cada maleta enviada e não acertada, com Abrir e Imprimir nota (issue 406). */
export function MaletasEmAberto({
  ponte,
  vendedorId,
  vendedorNome,
  aoAbrirMaleta,
}: {
  ponte: PonteDoCorona;
  vendedorId: string;
  vendedorNome: string;
  aoAbrirMaleta?: (maletaId: string) => void;
}) {
  const busca = useBusca(
    () => chamarTodasAsPaginas(ponte, 'maletas.listar', { vendedorId }),
    `maletas-em-aberto-${vendedorId}`,
  );
  const maletas = busca.dados ? maletasEmAberto(lerPaginaDeMaletas(busca.dados)) : [];
  return (
    <section className="gestao-grupo" aria-labelledby="titulo-maletas-em-aberto">
      <h2 id="titulo-maletas-em-aberto" className="gestao-subtitulo">
        {A.titulo}
      </h2>
      {busca.erro ? <AvisoDeErro erro={busca.erro} aoTentarDeNovo={busca.recarregar} /> : null}
      {busca.carregando && !busca.dados ? <p role="status">{A.carregando}</p> : null}
      {busca.dados ? (
        <Tabela
          legenda={A.legenda}
          textoVazio={A.vazia}
          colunas={[
            { chave: 'codigo', titulo: L.colunas.codigo },
            { chave: 'semana', titulo: L.colunas.semana },
            { chave: 'tipo', titulo: L.colunas.tipo },
            { chave: 'pecas', titulo: L.colunas.pecas, numerica: true },
            { chave: 'valor', titulo: L.colunas.valor, numerica: true },
            { chave: 'acoes', titulo: L.colunas.acoes },
          ]}
          linhas={maletas.map((m) => ({
            codigo: m.codigo,
            semana: String(m.semanaNumero),
            tipo: T.nova.tipos[m.tipo] ?? m.tipo,
            pecas: m.totalPecas,
            valor: <Dinheiro valor={m.totalValor} />,
            acoes: (
              <div className="gestao-acoes-da-tabela">
                {aoAbrirMaleta ? (
                  <Botao aria-label={A.abrirDe(m.codigo)} onClick={() => aoAbrirMaleta(m.id)}>
                    {L.abrir}
                  </Botao>
                ) : null}
                <BotaoImprimirNota
                  ponte={ponte}
                  maletaId={m.id}
                  vendedorNome={vendedorNome}
                  guardarEmPdf={false}
                />
              </div>
            ),
          }))}
        />
      ) : null}
    </section>
  );
}
