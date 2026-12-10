import { ordenarPorCodigo } from '@corona/shared/ordem';
import { Aviso, Botao, Tabela } from '@corona/ui';
import { useRef, useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { ImagemDoProduto } from '../../componentes/ImagemDoProduto';
import { chamar, useBusca } from '../../nucleo/chamadas';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { dataNaTela } from '../cadastros/definicoes';
import { BotaoImprimirNota } from './BotaoImprimirNota';
import { Dinheiro } from './Dinheiro';
import { PassarMaleta } from './PassarMaleta';
import { TrocarSemanaDaMaleta } from './TrocarSemanaDaMaleta';
import { PedirMotivo } from './PedirMotivo';
import {
  lerConferenciaDaMaleta,
  lerMaleta,
  lerSaldoDaMaleta,
  type Maleta,
  type MovimentoDaMaleta,
  type SaldoDaMaleta,
} from './dados';

const T = TEXTOS_DE_MALETAS;
const F = T.ficha;

export interface GestaoDaMaletaProps {
  ponte: PonteDoCorona;
  id: string;
  aoVoltar: () => void;
  aoRepor: (maleta: Maleta) => void;
  aoDevolver: (maleta: Maleta, saldo: SaldoDaMaleta) => void;
}

/** Ficha da maleta enviada: peça a peça, movimentos em ordem e as ações (repor, devolver, cancelar). */
export function GestaoDaMaleta({ ponte, id, aoVoltar, aoRepor, aoDevolver }: GestaoDaMaletaProps) {
  const [versao, setVersao] = useState(0);
  const busca = useBusca(async () => {
    const [cabecalho, saldo] = await Promise.all([
      chamar(ponte, 'maletas.ver', { id }),
      chamar(ponte, 'maletas.saldo', { id }),
    ]);
    if (!cabecalho.ok) return cabecalho;
    if (!saldo.ok) return saldo;
    const maleta = lerMaleta(cabecalho.dados);
    const lido = lerSaldoDaMaleta(saldo.dados);
    // A conferência só existe depois que o vendedor conferiu; falhar aqui não impede de abrir a ficha.
    const conferiu =
      maleta !== null && !['RASCUNHO', 'ENVIADA', 'CANCELADA'].includes(maleta.status);
    const pedida = conferiu ? await chamar(ponte, 'maletas.conferencia', { id }) : null;
    const conferencia = pedida?.ok ? lerConferenciaDaMaleta(pedida.dados) : null;
    if (!maleta || !lido) {
      return {
        ok: false as const,
        erro: { tipo: 'outro' as const, mensagem: T.naoAbriu, campos: {} },
      };
    }
    return { ok: true as const, dados: { maleta, saldo: lido, conferencia } };
  }, `gestao-${id}-${versao}`);
  const [cancelando, setCancelando] = useState(false);
  const [desfazendo, setDesfazendo] = useState<MovimentoDaMaleta | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [passando, setPassando] = useState(false);
  const [passada, setPassada] = useState<Maleta | null>(null);
  const [trocandoSemana, setTrocandoSemana] = useState(false);
  const [semanaTrocada, setSemanaTrocada] = useState<Maleta | null>(null);
  // O mesmo id vale para o mesmo movimento e motivo (reenvio seguro); motivo novo = id novo.
  const estorno = useRef({ chave: '', id: '' });
  const recarregar = () => setVersao((v) => v + 1);

  if (busca.erro) {
    return (
      <div>
        <AvisoDeErro erro={busca.erro} aoTentarDeNovo={busca.recarregar} />
        <Botao onClick={aoVoltar}>{T.gerir.voltarAMaletas}</Botao>
      </div>
    );
  }
  if (!busca.dados) return <p role="status">{T.carregando}</p>;
  const { maleta, saldo, conferencia } = busca.dados;
  // Com o vendedor: enviada ou já conferida por ele (Fase 4). Só a enviada ainda pode ser cancelada.
  const comOVendedor = maleta.status === 'ENVIADA' || maleta.status === 'CONFERIDA';
  const enviada = maleta.status === 'ENVIADA';
  const cancelada = maleta.status === 'CANCELADA';
  // Só maleta enviada em que nada aconteceu (nem movimento desfeito) pode ir para outro representante.
  const podePassar = enviada && saldo.movimentos.length === 0;
  const E = T.enviada;
  const nomeDoProduto = (produtoId: string) =>
    saldo.linhas.find((l) => l.produtoId === produtoId)?.nome ?? '';

  function oQueFoi(m: MovimentoDaMaleta): string {
    if (m.tipo === 'ESTORNO_VENDA') return F.movimentos.vendaDesfeita;
    if (m.tipo === 'VENDA') return F.movimentos.vendida;
    if (m.estornaId) return F.movimentos.desfeita;
    if (m.tipo === 'DEVOLUCAO_DONA') return F.movimentos.devolvida;
    return F.movimentos.outro;
  }

  return (
    <div>
      {aviso ? <Aviso tipo="sucesso">{aviso}</Aviso> : null}
      {passada ? (
        <>
          <Aviso tipo="sucesso">{T.passar.feito(passada.vendedorNome, passada.codigo)}</Aviso>
          <div className="gestao-acoes-da-linha">
            <BotaoImprimirNota
              ponte={ponte}
              maletaId={passada.id}
              vendedorNome={passada.vendedorNome}
            />
          </div>
        </>
      ) : null}
      {semanaTrocada ? (
        <>
          <Aviso tipo="sucesso">
            {T.trocarSemana.feito(
              T.nova.nomeDaSemana(String(semanaTrocada.semanaNumero)).toLowerCase(),
              semanaTrocada.codigo,
            )}
          </Aviso>
          <div className="gestao-acoes-da-linha">
            <BotaoImprimirNota
              ponte={ponte}
              maletaId={semanaTrocada.id}
              vendedorNome={semanaTrocada.vendedorNome}
            />
          </div>
        </>
      ) : null}
      {maleta.vemDaMaleta ? (
        <p className="gestao-texto">{T.passar.veioDa(maleta.vemDaMaleta)}</p>
      ) : null}
      {maleta.passadaPara ? (
        <p className="gestao-texto">
          {maleta.passadaPara.semanaTrocada
            ? T.trocarSemana.trocadaPara(maleta.passadaPara.codigo)
            : T.passar.passadaPara(maleta.passadaPara.vendedorNome, maleta.passadaPara.codigo)}
        </p>
      ) : null}
      {cancelada ? (
        <Aviso tipo="atencao">
          {F.canceladaAviso}
          {saldo.motivoDoCancelamento
            ? ` ${F.motivoDoCancelamento(saldo.motivoDoCancelamento)}`
            : ''}
        </Aviso>
      ) : null}
      {comOVendedor && saldo.pecasEmAberto === 0 ? (
        <Aviso tipo="atencao">{F.semPecasComOVendedor}</Aviso>
      ) : null}
      <section className="gestao-grupo" aria-labelledby="titulo-gestao-maleta">
        <h2 id="titulo-gestao-maleta" className="gestao-subtitulo">
          {cancelada ? E.tituloDaFichaCancelada : E.tituloDaFicha}
        </h2>
        <dl className="gestao-resumo">
          <div>
            <dt>{E.ficha.codigo}</dt>
            <dd>{maleta.codigo}</dd>
          </div>
          <div>
            <dt>{E.ficha.vendedor}</dt>
            <dd>{maleta.vendedorNome}</dd>
          </div>
          <div>
            <dt>{E.ficha.semana}</dt>
            <dd>{maleta.semanaNumero}</dd>
          </div>
          <div>
            <dt>{E.ficha.praca}</dt>
            <dd>{maleta.pracaNome}</dd>
          </div>
          <div>
            <dt>{E.ficha.tipo}</dt>
            <dd>{T.nova.tipos[maleta.tipo] ?? maleta.tipo}</dd>
          </div>
          <div>
            <dt>{E.ficha.situacao}</dt>
            <dd>{E.ficha.situacoes[maleta.status] ?? maleta.status}</dd>
          </div>
          {maleta.enviadaEm ? (
            <div>
              <dt>{E.ficha.enviadaEm}</dt>
              <dd>{dataNaTela(maleta.enviadaEm.slice(0, 10))}</dd>
            </div>
          ) : null}
        </dl>
        <Tabela
          legenda={F.pecasLegenda}
          textoVazio={F.semPecas}
          colunas={[
            { chave: 'foto', titulo: F.colunas.foto },
            { chave: 'nome', titulo: F.colunas.nome },
            { chave: 'codigo', titulo: F.colunas.codigo },
            { chave: 'enviada', titulo: F.colunas.enviada, numerica: true },
            { chave: 'devolvida', titulo: F.colunas.devolvida, numerica: true },
            { chave: 'saldo', titulo: F.colunas.saldo, numerica: true },
            { chave: 'preco', titulo: F.colunas.preco, numerica: true },
            { chave: 'valor', titulo: F.colunas.valor, numerica: true },
          ]}
          linhas={ordenarPorCodigo(saldo.linhas, (l) => l.codigo).map((l) => ({
            foto: (
              <ImagemDoProduto ponte={ponte} hash={l.fotoHash} tamanho="miniatura" nome={l.nome} />
            ),
            nome: l.nome,
            codigo: l.codigo,
            enviada: l.enviada,
            devolvida: l.devolvida,
            saldo: l.saldo,
            preco: <Dinheiro valor={l.precoUnitario} />,
            valor: <Dinheiro valor={l.valorEmAberto} />,
          }))}
        />
        <p className="gestao-total-da-compra">
          {F.totais(saldo.pecasEmAberto)} · {F.valorEmAberto}:{' '}
          <Dinheiro valor={saldo.valorEmAberto} />
        </p>
        <h3 className="gestao-subtitulo">{F.movimentos.titulo}</h3>
        <Tabela
          legenda={F.movimentos.legenda}
          textoVazio={F.movimentos.vazio}
          colunas={[
            { chave: 'quando', titulo: F.movimentos.colunas.quando },
            { chave: 'peca', titulo: F.movimentos.colunas.peca },
            { chave: 'quantidade', titulo: F.movimentos.colunas.quantidade, numerica: true },
            { chave: 'oQueFoi', titulo: F.movimentos.colunas.oQueFoi },
            { chave: 'acoes', titulo: F.movimentos.colunas.acoes },
          ]}
          // A API manda do mais antigo para o mais novo; na tela o mais novo fica no topo.
          linhas={[...saldo.movimentos].reverse().map((m) => {
            const peca = m.produtoNome || nomeDoProduto(m.produtoId);
            const podeDesfazer = comOVendedor && m.tipo === 'DEVOLUCAO_DONA' && !m.estornaId;
            return {
              quando: m.em ? dataNaTela(m.em.slice(0, 10)) : '',
              peca,
              quantidade: Math.abs(m.quantidade),
              oQueFoi: oQueFoi(m),
              acoes: m.desfeito ? (
                F.movimentos.jaDesfeita
              ) : podeDesfazer ? (
                <Botao aria-label={F.desfazerDe(peca)} onClick={() => setDesfazendo(m)}>
                  {F.desfazer}
                </Botao>
              ) : (
                ''
              ),
            };
          })}
        />
        {conferencia ? (
          <>
            <h3 className="gestao-subtitulo">{F.conferencia.titulo}</h3>
            <Aviso tipo={conferencia.divergencias === 0 ? 'sucesso' : 'atencao'}>
              {F.conferencia.feitaEm(dataNaTela(conferencia.conferidaEm.slice(0, 10)))}{' '}
              {conferencia.divergencias === 0
                ? F.conferencia.tudoCerto
                : F.conferencia.comDiferenca(conferencia.divergencias)}
            </Aviso>
            <Tabela
              legenda={F.conferencia.legenda}
              colunas={[
                { chave: 'peca', titulo: F.conferencia.colunas.peca },
                {
                  chave: 'esperado',
                  titulo: F.conferencia.colunas.esperado,
                  numerica: true,
                },
                { chave: 'contado', titulo: F.conferencia.colunas.contado, numerica: true },
                {
                  chave: 'diferenca',
                  titulo: F.conferencia.colunas.diferenca,
                  numerica: true,
                },
              ]}
              linhas={conferencia.itens.map((l) => ({
                peca: l.produtoNome,
                esperado: l.esperado,
                contado: l.contado,
                diferenca: l.diferenca,
              }))}
            />
          </>
        ) : null}
        <div className="gestao-acoes-da-linha">
          {comOVendedor ? (
            <>
              <Botao variante="primario" onClick={() => aoDevolver(maleta, saldo)}>
                {F.devolver}
              </Botao>
              <Botao onClick={() => aoRepor(maleta)}>{F.repor}</Botao>
              {podePassar ? (
                <Botao onClick={() => setPassando(true)}>{T.passar.botao}</Botao>
              ) : null}
              {podePassar ? (
                <Botao onClick={() => setTrocandoSemana(true)}>{T.trocarSemana.botao}</Botao>
              ) : null}
              {enviada ? <Botao onClick={() => setCancelando(true)}>{F.cancelar}</Botao> : null}
            </>
          ) : null}
          {maleta.status !== 'RASCUNHO' && maleta.enviadaEm ? (
            <BotaoImprimirNota
              ponte={ponte}
              maletaId={maleta.id}
              vendedorNome={maleta.vendedorNome}
            />
          ) : null}
          <Botao onClick={aoVoltar}>{T.gerir.voltarAMaletas}</Botao>
        </div>
      </section>
      {trocandoSemana ? (
        <TrocarSemanaDaMaleta
          ponte={ponte}
          maleta={maleta}
          aoFeito={(nova) => {
            setTrocandoSemana(false);
            setAviso(null);
            setPassada(null);
            setSemanaTrocada(nova);
            recarregar();
          }}
          aoCancelar={() => setTrocandoSemana(false)}
        />
      ) : null}
      {passando ? (
        <PassarMaleta
          ponte={ponte}
          maleta={maleta}
          aoFeito={(nova) => {
            setPassando(false);
            setAviso(null);
            setPassada(nova);
            recarregar();
          }}
          aoCancelar={() => setPassando(false)}
        />
      ) : null}
      {cancelando ? (
        <PedirMotivo
          titulo={T.cancelar.titulo}
          texto={<p className="gestao-texto">{T.cancelar.textoEnviada}</p>}
          rotuloDoMotivo={T.cancelar.motivo}
          avisoDoMotivo={T.cancelar.motivoAviso}
          rotuloConfirmar={T.cancelar.confirmar}
          rotuloCancelar={T.cancelar.voltar}
          dicaNoErro={T.cancelar.sugestao}
          executar={(motivo) => chamar(ponte, 'maletas.cancelar', { id, motivo })}
          aoFeito={() => {
            setCancelando(false);
            setAviso(T.cancelar.feito);
            recarregar();
          }}
          aoCancelar={() => setCancelando(false)}
        />
      ) : null}
      {desfazendo ? (
        <PedirMotivo
          titulo={T.desfazer.titulo}
          texto={
            <p className="gestao-texto">
              {T.desfazer.texto(
                desfazendo.produtoNome || nomeDoProduto(desfazendo.produtoId),
                Math.abs(desfazendo.quantidade),
              )}
            </p>
          }
          rotuloDoMotivo={T.desfazer.motivo}
          avisoDoMotivo={T.desfazer.motivoAviso}
          rotuloConfirmar={T.desfazer.confirmar}
          rotuloCancelar={T.desfazer.voltar}
          executar={(motivo) => {
            // Mesmo movimento e mesmo motivo = mesmo pedido; qualquer mudança = pedido novo.
            const chave = `${desfazendo.id}|${motivo}`;
            if (estorno.current.chave !== chave) {
              estorno.current = { chave, id: crypto.randomUUID() };
            }
            return chamar(ponte, 'maletas.desfazerDevolucao', {
              id,
              devolucaoId: desfazendo.id,
              estornoId: estorno.current.id,
              motivo,
            });
          }}
          aoFeito={() => {
            setDesfazendo(null);
            setAviso(T.desfazer.feito);
            recarregar();
          }}
          aoCancelar={() => setDesfazendo(null)}
        />
      ) : null}
    </div>
  );
}
