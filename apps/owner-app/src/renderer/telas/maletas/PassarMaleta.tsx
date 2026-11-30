import { Campo, JanelaDeConfirmacao } from '@corona/ui';
import { useRef, useState } from 'react';
import { MAXIMO_DO_MOTIVO_DE_PASSAR } from '../../../shared/maletas';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { chamar, useBusca, type ErroDaTela } from '../../nucleo/chamadas';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { lerMaleta, lerVendedoresParaEscolher, type Maleta } from './dados';

const T = TEXTOS_DE_MALETAS;
const P = T.passar;

export interface PassarMaletaProps {
  ponte: PonteDoCorona;
  maleta: Maleta;
  /** A maleta nova, já enviada ao outro representante. */
  aoFeito: (nova: Maleta) => void;
  aoCancelar: () => void;
}

/** Janela que passa a maleta enviada e sem movimento para outro representante, sem ler as peças de novo. */
export function PassarMaleta({ ponte, maleta, aoFeito, aoCancelar }: PassarMaletaProps) {
  const vendedores = useBusca(() => chamar(ponte, 'vendedores.escolha'), 'passar-vendedores');
  const outros = lerVendedoresParaEscolher(vendedores.dados).filter(
    (v) => v.id !== maleta.vendedorId,
  );
  const [vendedorId, setVendedorId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tentou, setTentou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  const trava = useRef(false);
  // O mesmo pedido (representante e motivo) reaproveita o id da maleta nova: reenviar não passa duas vezes.
  const pedido = useRef({ chave: '', id: '' });
  const escolhido = outros.find((v) => v.id === vendedorId);
  const aviso = tentou && !vendedorId;

  async function confirmar() {
    if (trava.current) return;
    if (!escolhido) {
      setTentou(true);
      return;
    }
    const aparado = motivo.trim();
    const chave = `${vendedorId}|${aparado}`;
    if (pedido.current.chave !== chave) pedido.current = { chave, id: crypto.randomUUID() };
    trava.current = true;
    setOcupado(true);
    setErro(null);
    const r = await chamar(ponte, 'maletas.passar', {
      id: maleta.id,
      novaRemessaId: pedido.current.id,
      vendedorId,
      ...(aparado ? { motivo: aparado } : {}),
    });
    trava.current = false;
    setOcupado(false);
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    const nova = lerMaleta(r.dados);
    if (!nova) {
      setErro({ tipo: 'outro', mensagem: T.naoAbriu, campos: {} });
      return;
    }
    aoFeito(nova);
  }

  return (
    <JanelaDeConfirmacao
      titulo={P.titulo}
      rotuloConfirmar={P.confirmar}
      rotuloCancelar={P.voltar}
      ocupado={ocupado}
      aoCancelar={aoCancelar}
      aoConfirmar={() => void confirmar()}
    >
      <>
        {vendedores.erro ? (
          <AvisoDeErro erro={vendedores.erro} aoTentarDeNovo={vendedores.recarregar} />
        ) : null}
        <div className={`cs-campo${aviso ? ' cs-campo--erro' : ''}`}>
          <label htmlFor="passar-vendedor">{P.vendedor}</label>
          <select
            id="passar-vendedor"
            value={vendedorId}
            onChange={(e) => {
              setVendedorId(e.target.value);
              setErro(null);
            }}
          >
            <option value="">{T.nova.escolhaVendedor}</option>
            {outros.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nome}
              </option>
            ))}
          </select>
          {aviso ? (
            <span role="alert" className="cs-campo__erro">
              {T.nova.vendedorAviso}
            </span>
          ) : null}
        </div>
        <Campo
          rotulo={P.motivo}
          value={motivo}
          maxLength={MAXIMO_DO_MOTIVO_DE_PASSAR}
          autoComplete="off"
          onChange={(e) => setMotivo(e.target.value)}
        />
        {escolhido ? (
          <p className="gestao-texto">
            {P.texto(maleta.codigo, escolhido.nome, maleta.totalPecas)}
          </p>
        ) : null}
        {erro ? <AvisoDeErro erro={erro} /> : null}
        {erro ? <p className="gestao-texto">{P.nadaMudou}</p> : null}
      </>
    </JanelaDeConfirmacao>
  );
}
