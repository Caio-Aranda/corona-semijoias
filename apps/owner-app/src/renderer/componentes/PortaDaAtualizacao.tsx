import { Botao, CabecalhoDeMarca } from '@corona/ui';
import { useEffect, useState, type ReactNode } from 'react';
import type { AvisoDeAtualizacao, PonteDoCorona } from '../../shared/ponte';
import { TEXTOS } from '../textos';
import { TEXTOS_SOLTOS as SOLTOS } from '../textos-soltos';

/** Se o processo principal não disser nada, a tela não segura a entrada além disto. */
const LIMITE_PROCURANDO_MS = 15_000;

/**
 * Atualizar antes de entrar: ao abrir, o programa pergunta ao servidor se há versão nova. Achou, a pessoa só
 * entra depois de atualizar: a tela mostra o andamento do download e, quando termina, um único botão
 * "Atualizar" (fecha, instala e abre sozinho). A seta de fechar fecha o programa inteiro. Sem internet, sem
 * resposta ou com o download parado, o processo principal libera e a pessoa entra normalmente.
 */
export function PortaDaAtualizacao({
  ponte,
  children,
}: {
  ponte: PonteDoCorona;
  children: ReactNode;
}) {
  const [aviso, setAviso] = useState<AvisoDeAtualizacao>({ estado: 'nenhuma' });
  const [cansouDeEsperar, setCansouDeEsperar] = useState(false);
  const [instalando, setInstalando] = useState(false);

  useEffect(() => ponte.aoMudarAAtualizacao(setAviso), [ponte]);

  const procurando = aviso.estado === 'procurando';
  useEffect(() => {
    if (!procurando) return;
    const id = setTimeout(() => setCansouDeEsperar(true), LIMITE_PROCURANDO_MS);
    return () => clearTimeout(id);
  }, [procurando]);

  const T = TEXTOS.atualizacao;
  const obrigatoria =
    (aviso.estado === 'baixando' || aviso.estado === 'pronta') && aviso.obrigatoria === true;

  if (procurando && !cansouDeEsperar) {
    return (
      <div className="gestao-pagina">
        <CabecalhoDeMarca nomeDoApp={SOLTOS.entrada.nomeDoApp} />
        <main className="gestao-conteudo" aria-busy="true">
          <p className="gestao-porta-da-atualizacao__procurando">{T.procurando}</p>
        </main>
      </div>
    );
  }
  if (!obrigatoria) return <>{children}</>;

  return (
    <div className="gestao-pagina">
      <CabecalhoDeMarca
        nomeDoApp={SOLTOS.entrada.nomeDoApp}
        acoes={
          <Botao
            className="gestao-porta-da-atualizacao__fechar"
            aria-label={T.fechar}
            title={T.fechar}
            onClick={() => void ponte.fecharPrograma?.().catch(() => undefined)}
          >
            <span aria-hidden="true">✕</span>
          </Botao>
        }
      />
      <main className="gestao-conteudo">
        <div className="gestao-cartao gestao-porta-da-atualizacao">
          <h1 className="gestao-porta-da-atualizacao__titulo">{T.tituloObrigatoria}</h1>
          <p>{T.textoObrigatoria}</p>
          {aviso.estado === 'baixando' ? (
            <>
              <div
                className="gestao-porta-da-atualizacao__barra"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={aviso.percentual}
                aria-label={T.baixando(aviso.percentual)}
              >
                <span style={{ width: `${aviso.percentual}%` }} />
              </div>
              <p>{T.baixando(aviso.percentual)}</p>
              <p className="gestao-porta-da-atualizacao__aviso">{T.naoFechar}</p>
            </>
          ) : (
            <>
              <p>{T.prontaObrigatoria}</p>
              <Botao
                variante="primario"
                grande
                disabled={instalando}
                onClick={() => {
                  setInstalando(true);
                  void ponte.instalarAtualizacao().catch(() => setInstalando(false));
                }}
              >
                {T.atualizar}
              </Botao>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
