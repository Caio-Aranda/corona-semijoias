import { Aviso, Botao, JanelaDeConfirmacao } from '@corona/ui';
import { useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { chamar, type ErroDaTela } from '../../nucleo/chamadas';
import { TEXTOS } from '../../textos';
import { lerSenhaCriada } from '../usuarios/dados';
import { oQueFalta, type AcessoDaFicha, type AcessoNovo, type Registro } from './dados';

const T = TEXTOS.vendedores.ficha.acesso;

export interface AcessoNaFichaProps {
  ponte: PonteDoCorona;
  nome: string;
  /** O cadastro como está salvo (para saber se o acesso pode nascer). */
  salvo: Registro;
  /** Há alterações no cadastro ainda não salvas. */
  cadastroSujo: boolean;
  /** O acesso lido do servidor (nulo enquanto busca). */
  acesso: AcessoDaFicha | null;
  /** A leitura do acesso falhou. */
  erroDeLeitura: boolean;
  aoRecarregar: () => void;
  /** Uma senha temporária nova foi criada: a ficha mostra a senha uma única vez. */
  aoNovaSenha: (acesso: AcessoNovo) => void;
  aoIrParaOsCampos: (campo: string) => void;
}

/** O quadro "Acesso ao Corona Vendas" da ficha: usuário, situação e a nova senha temporária. */
export function AcessoNaFicha({
  ponte,
  nome,
  salvo,
  cadastroSujo,
  acesso,
  erroDeLeitura,
  aoRecarregar,
  aoNovaSenha,
  aoIrParaOsCampos,
}: AcessoNaFichaProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [executando, setExecutando] = useState(false);
  const [erro, setErro] = useState<ErroDaTela | null>(null);

  async function criarSenha() {
    if (!acesso?.usuarioId || executando) return;
    setExecutando(true);
    const r = await chamar(ponte, 'usuarios.redefinirSenha', { id: acesso.usuarioId });
    setExecutando(false);
    setConfirmando(false);
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    setErro(null);
    const nova = lerSenhaCriada(r.dados, nome);
    if (nova) aoNovaSenha({ login: acesso.login, senha: nova.senha, validaAte: nova.validaAte });
    aoRecarregar();
  }

  const falta = oQueFalta(salvo);
  return (
    <section className="gestao-acesso-ao-vendas" aria-labelledby="titulo-acesso-ao-vendas">
      <h2 id="titulo-acesso-ao-vendas" className="gestao-subtitulo">
        {T.titulo}
      </h2>
      {erroDeLeitura ? (
        <p className="gestao-texto" role="alert">
          {T.erro}
        </p>
      ) : acesso === null ? (
        <p className="gestao-texto" aria-busy="true">
          {T.buscando}
        </p>
      ) : acesso.existe ? (
        <>
          <p className="gestao-texto">
            <strong>{T.usuario}:</strong> {acesso.login}
          </p>
          <p className="gestao-texto">
            <strong>{T.situacao}:</strong> {acesso.ativo ? T.ativo : T.inativo}.{' '}
            {acesso.senhaTemporaria ? T.senhaTemporaria(acesso.validaAte ?? '') : T.senhaPropria}
          </p>
          <Botao disabled={cadastroSujo} onClick={() => setConfirmando(true)}>
            {T.novaSenha}
          </Botao>
          {cadastroSujo ? <span className="gestao-texto"> {T.salveAntes}</span> : null}
        </>
      ) : falta.telefone || falta.documento ? (
        <Aviso tipo="atencao">
          <span>{T.falta}</span>{' '}
          <Botao onClick={() => aoIrParaOsCampos(falta.telefone ? 'telefone1' : 'rgIe')}>
            {T.irParaOsCampos}
          </Botao>
        </Aviso>
      ) : (
        <p className="gestao-texto">{T.sem}</p>
      )}
      {erro ? <AvisoDeErro erro={erro} aoAtualizar={aoRecarregar} /> : null}
      {confirmando ? (
        <JanelaDeConfirmacao
          titulo={T.novaSenhaTitulo(nome)}
          rotuloConfirmar={T.criarSenha}
          rotuloCancelar={T.voltar}
          perigosa
          ocupado={executando}
          aoCancelar={() => setConfirmando(false)}
          aoConfirmar={() => void criarSenha()}
        >
          {T.novaSenhaTexto(nome)}
        </JanelaDeConfirmacao>
      ) : null}
    </section>
  );
}
