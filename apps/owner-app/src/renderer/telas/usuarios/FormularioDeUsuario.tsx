import {
  Aviso,
  Botao,
  Campo,
  GradeDeCampos,
  JanelaDeConfirmacao,
  RodapeDeAcoes,
  ErroDeCampo,
} from '@corona/ui';
import { useState, type FormEvent } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { chamar, useBusca, type ErroDaTela } from '../../nucleo/chamadas';
import { TEXTOS } from '../../textos';
import { lerSenhaCriada, lerUsuario, lerVendedores, type SenhaCriada, type Usuario } from './dados';

export interface FormularioDeUsuarioProps {
  ponte: PonteDoCorona;
  /** Sem usuário: cadastro novo. Com usuário: edição (o Usuário/login não muda). */
  usuario: Usuario | null;
  /** Salvou. Para cadastro novo traz a senha temporária, que só existe agora. */
  aoSalvar: (nome: string, senha: SenhaCriada | null) => void;
  aoCancelar: () => void;
  /** Outra pessoa alterou: volta para a lista já atualizada. */
  aoAtualizar: () => void;
}

const T = TEXTOS.usuarios.formulario;
const TL = TEXTOS.usuarios.trocarLogin;

/** Cadastro e edição de usuário. O primeiro campo já está com o cursor; Enter salva. */
export function FormularioDeUsuario({
  ponte,
  usuario,
  aoSalvar,
  aoCancelar,
  aoAtualizar,
}: FormularioDeUsuarioProps) {
  const novo = usuario === null;
  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [login, setLogin] = useState('');
  const [perfil, setPerfil] = useState(usuario?.perfil || 'VENDEDOR');
  const [vendedorId, setVendedorId] = useState(usuario?.vendedorId ?? '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  const [locais, setLocais] = useState<Record<string, string>>({});
  // O usuário (login) e a versão podem mudar pelo botão "Alterar o usuário", sem sair da tela.
  const [loginAtual, setLoginAtual] = useState(usuario?.login ?? '');
  const [versao, setVersao] = useState(usuario?.version ?? 0);
  const [trocando, setTrocando] = useState(false);
  const [loginNovo, setLoginNovo] = useState('');
  const [erroDaTroca, setErroDaTroca] = useState<ErroDaTela | null>(null);
  const [trocaEmCurso, setTrocaEmCurso] = useState(false);
  const [avisoDaTroca, setAvisoDaTroca] = useState<string | null>(null);

  const vendedores = useBusca(() => chamar(ponte, 'vendedores.escolha'), 'vendedores');
  const lista = vendedores.dados ? lerVendedores(vendedores.dados) : [];
  const atualForaDaLista =
    vendedorId !== '' && vendedores.dados !== null && !lista.some((v) => v.id === vendedorId);

  // O servidor recusa o usuário repetido ou fora do formato com um código próprio, sem campo.
  const erroDoUsuario =
    erro?.codigo === 'LOGIN_JA_USADO' || erro?.codigo === 'LOGIN_FORA_DO_FORMATO';
  const doServidor: Record<string, string> = {
    ...(erro?.campos ?? {}),
    ...(erroDoUsuario && erro ? { login: erro.mensagem } : {}),
  };
  const mensagem = (campo: string): string | undefined => locais[campo] ?? doServidor[campo];

  function limparCampo(campo: string) {
    setLocais((l) => ({ ...l, [campo]: '' }));
    setErro((e) => (e ? { ...e, campos: { ...e.campos, [campo]: '' } } : e));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (salvando) return;
    const faltas: Record<string, string> = {};
    if (!nome.trim()) faltas.nome = TEXTOS.formulario.obrigatorio;
    if (novo && !login.trim()) faltas.login = TEXTOS.formulario.obrigatorio;
    if (perfil === 'VENDEDOR' && !vendedorId) faltas.vendedorId = T.escolhaOVendedor;
    setLocais(faltas);
    if (Object.values(faltas).some(Boolean)) return;

    setSalvando(true);
    setErro(null);
    const ligado = perfil === 'VENDEDOR' ? { vendedorId } : {};
    const r = novo
      ? await chamar(ponte, 'usuarios.criar', {
          nome: nome.trim(),
          login: login.trim(),
          perfil,
          ...ligado,
        })
      : await chamar(ponte, 'usuarios.editar', {
          id: usuario.id,
          nome: nome.trim(),
          perfil,
          version: versao,
          ...ligado,
        });
    setSalvando(false);
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    aoSalvar(nome.trim(), novo ? lerSenhaCriada(r.dados, nome.trim()) : null);
  }

  async function trocarLogin() {
    if (!usuario || trocaEmCurso) return;
    if (!loginNovo.trim()) {
      setErroDaTroca({
        tipo: 'campos',
        mensagem: TL.obrigatorio,
        campos: { login: TL.obrigatorio },
      });
      return;
    }
    setTrocaEmCurso(true);
    setErroDaTroca(null);
    const r = await chamar(ponte, 'usuarios.trocarLogin', {
      id: usuario.id,
      login: loginNovo.trim(),
      version: versao,
    });
    if (!r.ok) {
      setTrocaEmCurso(false);
      setErroDaTroca(r.erro);
      return;
    }
    const trocado = lerUsuario(r.dados);
    const novoLogin = trocado?.login ?? loginNovo.trim().toLowerCase();
    if (trocado) setVersao(trocado.version);
    setLoginAtual(novoLogin);
    // Se foi o próprio login da dona, o aviso diz que da próxima vez ela entra com o novo.
    const eu = await chamar<{ id?: unknown }>(ponte, 'eu');
    const propria = eu.ok && eu.dados.id === usuario.id;
    setTrocaEmCurso(false);
    setTrocando(false);
    setLoginNovo('');
    setAvisoDaTroca(propria ? TL.feitoProprio(novoLogin) : TL.feito(novoLogin));
  }

  const erroDoLoginNovo =
    erroDaTroca?.codigo === 'LOGIN_JA_USADO' || erroDaTroca?.codigo === 'LOGIN_FORA_DO_FORMATO'
      ? erroDaTroca.mensagem
      : (erroDaTroca?.campos.login ?? undefined);

  const semVendedor = perfil === 'VENDEDOR' && vendedores.dados !== null && lista.length === 0;
  // Mensagens de campos que esta tela não mostra (o servidor pode recusar outros): aparecem no topo.
  const camposDaTela = ['nome', 'login', 'perfil', 'vendedorId'];
  const soltas = Object.entries(doServidor).filter(([c, m]) => m && !camposDaTela.includes(c));

  return (
    <form className="gestao-formulario" onSubmit={(e) => void enviar(e)} noValidate>
      <div className="gestao-tela__topo">
        <h1 className="gestao-titulo">{novo ? T.tituloNovo : T.tituloEditar}</h1>
        <Botao onClick={aoCancelar}>{TEXTOS.formulario.voltarALista}</Botao>
      </div>
      {erro && erro.tipo !== 'campos' && !erroDoUsuario ? (
        <AvisoDeErro erro={erro} aoAtualizar={aoAtualizar} />
      ) : null}
      {erro?.tipo === 'campos' && soltas.length > 0 ? (
        <Aviso tipo="erro">{soltas.map(([, m]) => m).join(' ')}</Aviso>
      ) : null}
      <GradeDeCampos>
        <Campo
          largura="metade"
          rotulo={T.nome}
          value={nome}
          autoFocus
          autoComplete="off"
          maxLength={120}
          onChange={(e) => {
            setNome(e.target.value);
            limparCampo('nome');
          }}
          {...(mensagem('nome') ? { erro: mensagem('nome') } : {})}
        />
        <Campo
          largura="metade"
          rotulo={T.usuario}
          value={novo ? login : loginAtual}
          readOnly={!novo}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => {
            setLogin(e.target.value);
            limparCampo('login');
          }}
          {...(novo ? { ajuda: T.usuarioAjuda } : {})}
          {...(mensagem('login') ? { erro: mensagem('login') } : {})}
        />
        {!novo ? (
          <div>
            <Botao
              onClick={() => {
                setLoginNovo('');
                setErroDaTroca(null);
                setTrocando(true);
              }}
            >
              {TL.botao}
            </Botao>
          </div>
        ) : null}
        {avisoDaTroca ? <Aviso tipo="sucesso">{avisoDaTroca}</Aviso> : null}
        <fieldset
          id="campo-acesso"
          role="radiogroup"
          className={`gestao-escolha cs-celula cs-celula--metade${mensagem('perfil') ? ' cs-campo--erro' : ''}`}
        >
          <legend>{T.acesso}</legend>
          <div className="gestao-escolha__opcoes">
            {(['ADMIN', 'VENDEDOR'] as const).map((p) => (
              <label key={p} className="gestao-escolha__opcao">
                <input
                  type="radio"
                  name="tipo-de-acesso"
                  value={p}
                  checked={perfil === p}
                  onChange={() => {
                    setPerfil(p);
                    limparCampo('perfil');
                  }}
                />
                {TEXTOS.usuarios.acesso[p]}
              </label>
            ))}
          </div>
          {mensagem('perfil') ? <ErroDeCampo>{mensagem('perfil')}</ErroDeCampo> : null}
        </fieldset>
        {perfil === 'VENDEDOR' ? (
          <div
            className={`cs-campo cs-celula cs-celula--metade${mensagem('vendedorId') ? ' cs-campo--erro' : ''}`}
          >
            <label htmlFor="campo-vendedor">{T.vendedor}</label>
            <select
              id="campo-vendedor"
              value={vendedorId}
              disabled={vendedores.dados === null}
              onChange={(e) => {
                setVendedorId(e.target.value);
                limparCampo('vendedorId');
              }}
            >
              <option value="">{T.escolherVendedor}</option>
              {atualForaDaLista ? <option value={vendedorId}>{T.vendedorAtual}</option> : null}
              {lista.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
            </select>
            {semVendedor ? <span className="cs-campo__ajuda">{T.semVendedores}</span> : null}
            {mensagem('vendedorId') ? <ErroDeCampo>{mensagem('vendedorId')}</ErroDeCampo> : null}
          </div>
        ) : null}
      </GradeDeCampos>
      {vendedores.erro ? (
        <AvisoDeErro erro={vendedores.erro} aoTentarDeNovo={vendedores.recarregar} />
      ) : null}
      {trocando && usuario ? (
        <JanelaDeConfirmacao
          titulo={TL.titulo(usuario.nome)}
          rotuloConfirmar={TL.confirmar}
          rotuloCancelar={TEXTOS.formulario.cancelar}
          ocupado={trocaEmCurso}
          aoCancelar={() => setTrocando(false)}
          aoConfirmar={() => void trocarLogin()}
        >
          {erroDaTroca && !erroDoLoginNovo ? (
            <AvisoDeErro erro={erroDaTroca} aoAtualizar={aoAtualizar} />
          ) : null}
          <Campo
            rotulo={TL.campo}
            value={loginNovo}
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            ajuda={TL.ajuda}
            onChange={(e) => {
              setLoginNovo(e.target.value);
              setErroDaTroca(null);
            }}
            {...(erroDoLoginNovo ? { erro: erroDoLoginNovo } : {})}
          />
        </JanelaDeConfirmacao>
      ) : null}
      <RodapeDeAcoes
        presa
        cancelar={<Botao onClick={aoCancelar}>{TEXTOS.formulario.cancelar}</Botao>}
        principal={
          <Botao type="submit" variante="primario" disabled={salvando}>
            {salvando ? TEXTOS.formulario.salvando : T.salvar}
          </Botao>
        }
      />
    </form>
  );
}
