import { Aviso, Botao, Campo } from '@corona/ui';
import { useEffect, useRef, useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { chamar } from '../../nucleo/chamadas';
import { TEXTOS } from '../../textos';
import { oQueFalta } from './dados';

const T = TEXTOS.vendedores;

export interface PreviaDoAcessoProps {
  ponte: PonteDoCorona;
  /** O que está digitado no cadastro agora (só olha nome, telefones e documentos). */
  valores: Record<string, string>;
  /** O login que vai no pedido de salvar; vazio quando o acesso não vai nascer (falta telefone ou documento). */
  aoMudarLogin: (login: string) => void;
  /** Leva o cursor ao primeiro campo que falta. */
  aoIrParaOsCampos: (campo: string) => void;
}

/**
 * Dentro do formulário do representante que ainda não tem acesso: ou mostra o usuário que será criado (a dona pode
 * mudar) ou avisa o que falta (telefone e documento) para o acesso ao Corona Vendas nascer junto com o cadastro.
 */
export function PreviaDoAcesso({
  ponte,
  valores,
  aoMudarLogin,
  aoIrParaOsCampos,
}: PreviaDoAcessoProps) {
  const falta = oQueFalta(valores);
  const completo = !falta.telefone && !falta.documento;
  const nome = (valores.nome ?? '').trim();
  const [login, setLogin] = useState('');
  const [editado, setEditado] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const editadoRef = useRef(false);
  editadoRef.current = editado;

  // O usuário sugerido acompanha o nome (com um pequeno atraso), até a dona escrever o dela.
  useEffect(() => {
    if (!completo || nome === '' || editadoRef.current) return;
    let atual = true;
    setBuscando(true);
    const relogio = setTimeout(() => {
      void chamar<{ login?: unknown }>(ponte, 'vendedores.loginSugerido', { nome }).then((r) => {
        if (!atual) return;
        setBuscando(false);
        if (r.ok && typeof r.dados.login === 'string') {
          setLogin(r.dados.login);
          setErro(null);
        } else if (!r.ok) {
          setErro(r.erro.mensagem);
        }
      });
    }, 400);
    return () => {
      atual = false;
      clearTimeout(relogio);
      setBuscando(false);
    };
  }, [ponte, completo, nome]);

  const aoMudar = useRef(aoMudarLogin);
  aoMudar.current = aoMudarLogin;
  const vaiCriar = completo && nome !== '';
  useEffect(() => {
    aoMudar.current(vaiCriar ? login : '');
  }, [vaiCriar, login]);

  if (!completo) {
    const campo = falta.telefone ? 'telefone1' : 'rgIe';
    return (
      <Aviso tipo="atencao">
        <span>{T.ficha.acesso.falta}</span>{' '}
        <Botao onClick={() => aoIrParaOsCampos(campo)}>{T.ficha.acesso.irParaOsCampos}</Botao>
      </Aviso>
    );
  }
  if (nome === '') return null;
  return (
    <div className="gestao-previa-do-acesso">
      <Campo
        rotulo={T.ficha.previa.usuario}
        value={login}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={60}
        ajuda={buscando ? T.ficha.previa.buscando : T.ficha.previa.ajuda}
        {...(erro ? { erro } : {})}
        onChange={(e) => {
          setEditado(true);
          setLogin(e.target.value);
        }}
      />
    </div>
  );
}
