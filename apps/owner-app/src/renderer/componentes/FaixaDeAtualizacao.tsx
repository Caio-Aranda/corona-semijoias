import { Aviso, Botao } from '@corona/ui';
import { useEffect, useState } from 'react';
import type { AvisoDeAtualizacao, PonteDoCorona } from '../../shared/ponte';
import { TEXTOS } from '../textos';

/**
 * Faixa no alto da janela com o andamento da atualização automática (ADR-0009; issue 367):
 * - baixando: percentual e o pedido de não fechar o programa até terminar;
 * - pronta: o botão "Atualizar agora" fecha, instala e abre o programa sozinho de novo;
 * - erro: frase simples (o motivo técnico fica no registro do computador).
 */
export function FaixaDeAtualizacao({ ponte }: { ponte: PonteDoCorona }) {
  const [aviso, setAviso] = useState<AvisoDeAtualizacao>({ estado: 'nenhuma' });
  const [instalando, setInstalando] = useState(false);

  useEffect(() => ponte.aoMudarAAtualizacao(setAviso), [ponte]);

  // "Procurando" e a versão obrigatória têm a tela inteira (PortaDaAtualizacao); a faixa não repete o aviso.
  if (aviso.estado === 'nenhuma' || aviso.estado === 'procurando') return null;
  if ((aviso.estado === 'baixando' || aviso.estado === 'pronta') && aviso.obrigatoria) return null;
  const T = TEXTOS.atualizacao;
  return (
    <div className="gestao-faixa-de-atualizacao">
      {aviso.estado === 'baixando' && (
        <Aviso>
          <span className="gestao-faixa-de-atualizacao__linha">{T.baixando(aviso.percentual)}</span>{' '}
          <span className="gestao-faixa-de-atualizacao__linha">{T.naoFechar}</span>
        </Aviso>
      )}
      {aviso.estado === 'pronta' && (
        <Aviso>
          <span className="gestao-faixa-de-atualizacao__linha">{T.pronta}</span>{' '}
          <Botao
            variante="primario"
            disabled={instalando}
            onClick={() => {
              setInstalando(true);
              void ponte.instalarAtualizacao().catch(() => setInstalando(false));
            }}
          >
            {T.atualizarAgora}
          </Botao>
        </Aviso>
      )}
      {aviso.estado === 'erro' && <Aviso tipo="atencao">{T.erro}</Aviso>}
    </div>
  );
}
