import { Campo, JanelaDeConfirmacao, ErroDeCampo } from '@corona/ui';
import { useRef, useState } from 'react';
import { MAXIMO_DO_MOTIVO_DE_PASSAR } from '../../../shared/maletas';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { chamar, chamarTodasAsPaginas, useBusca, type ErroDaTela } from '../../nucleo/chamadas';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { lerMaleta, lerSemanasParaEscolher, type Maleta } from './dados';

const T = TEXTOS_DE_MALETAS;
const S = T.trocarSemana;

export interface TrocarSemanaDaMaletaProps {
  ponte: PonteDoCorona;
  maleta: Maleta;
  /** A maleta nova, já enviada ao mesmo representante, na semana escolhida. */
  aoFeito: (nova: Maleta) => void;
  aoCancelar: () => void;
}

/** Janela que troca a semana da maleta enviada e sem movimento, sem ler as peças de novo. */
export function TrocarSemanaDaMaleta({
  ponte,
  maleta,
  aoFeito,
  aoCancelar,
}: TrocarSemanaDaMaletaProps) {
  const semanas = useBusca(() => chamarTodasAsPaginas(ponte, 'semanas.listar'), 'trocar-semanas');
  const outras = (semanas.dados ? lerSemanasParaEscolher(semanas.dados) : []).filter(
    (s) => s.aberta && s.id !== maleta.semanaId,
  );
  const [semanaId, setSemanaId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tentou, setTentou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  const trava = useRef(false);
  // O mesmo pedido (semana e motivo) reaproveita o id da maleta nova: reenviar não troca duas vezes.
  const pedido = useRef({ chave: '', id: '' });
  const escolhida = outras.find((s) => s.id === semanaId);
  const aviso = tentou && !escolhida;
  const semOutra = semanas.dados !== null && outras.length === 0;

  async function confirmar() {
    if (trava.current) return;
    if (!escolhida) {
      setTentou(true);
      return;
    }
    const aparado = motivo.trim();
    const chave = `${semanaId}|${aparado}`;
    if (pedido.current.chave !== chave) pedido.current = { chave, id: crypto.randomUUID() };
    trava.current = true;
    setOcupado(true);
    setErro(null);
    const r = await chamar(ponte, 'maletas.trocarSemana', {
      id: maleta.id,
      novaRemessaId: pedido.current.id,
      semanaId,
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
      titulo={S.titulo}
      rotuloConfirmar={S.confirmar}
      rotuloCancelar={S.voltar}
      ocupado={ocupado}
      aoCancelar={aoCancelar}
      aoConfirmar={() => void confirmar()}
    >
      <>
        {semanas.erro ? (
          <AvisoDeErro erro={semanas.erro} aoTentarDeNovo={semanas.recarregar} />
        ) : null}
        {semOutra ? <p className="gestao-texto">{S.semOutraSemana}</p> : null}
        <div className={`cs-campo${aviso ? ' cs-campo--erro' : ''}`}>
          <label htmlFor="trocar-semana">{S.semana}</label>
          <select
            id="trocar-semana"
            value={semanaId}
            onChange={(e) => {
              setSemanaId(e.target.value);
              setErro(null);
            }}
          >
            <option value="">{S.escolhaSemana}</option>
            {outras.map((s) => (
              <option key={s.id} value={s.id}>
                {T.nova.nomeDaSemana(s.numero)}
              </option>
            ))}
          </select>
          {aviso ? <ErroDeCampo>{S.semanaAviso}</ErroDeCampo> : null}
        </div>
        <Campo
          rotulo={S.motivo}
          value={motivo}
          maxLength={MAXIMO_DO_MOTIVO_DE_PASSAR}
          autoComplete="off"
          onChange={(e) => setMotivo(e.target.value)}
        />
        {escolhida ? (
          <p className="gestao-texto">
            {S.texto(
              maleta.codigo,
              T.nova.nomeDaSemana(escolhida.numero).toLowerCase(),
              maleta.totalPecas,
            )}
          </p>
        ) : null}
        {erro ? <AvisoDeErro erro={erro} /> : null}
        {erro ? <p className="gestao-texto">{S.nadaMudou}</p> : null}
      </>
    </JanelaDeConfirmacao>
  );
}
