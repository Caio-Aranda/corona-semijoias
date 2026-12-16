import { Aviso, Botao, Campo, ErroDeCampo, JanelaDeConfirmacao } from '@corona/ui';
import { useEffect, useRef, useState } from 'react';
import { MAXIMO_DO_MOTIVO_DE_PASSAR } from '../../../shared/maletas';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { JanelaDaSenha } from '../../componentes/JanelaDaSenha';
import { chamar, useBusca, type ErroDaTela } from '../../nucleo/chamadas';
import { centavosDeTexto } from '../../nucleo/moedas';
import { TEXTOS } from '../../textos';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import type { AcessoNovo } from '../vendedores/dados';
import { BotaoImprimirNota } from './BotaoImprimirNota';
import { CadastroNaPassagem, type Cadastrada, type FotoDaCedula } from './CadastroNaPassagem';
import { Dinheiro } from './Dinheiro';
import { lerMaleta, lerSaldoDaMaleta, lerVendedoresParaEscolher, type Maleta } from './dados';
import { chaveDoNome, type Repetido } from './repetido';

const T = TEXTOS_DE_MALETAS;
const P = T.passar;

export interface PassarMaletaProps {
  ponte: PonteDoCorona;
  maleta: Maleta;
  /** A maleta nova, já enviada ao outro representante; chamado quando a janela do resultado fecha. */
  aoFeito: (nova: Maleta) => void;
  aoCancelar: () => void;
}

/**
 * Janela que passa a maleta enviada e sem movimento para outro representante, sem ler as peças de novo.
 * Quem ainda não tem cadastro é registrado aqui mesmo. São dois passos (cadastro e passagem): se o segundo
 * falhar, a pessoa continua cadastrada e é só confirmar de novo.
 */
export function PassarMaleta({ ponte, maleta, aoFeito, aoCancelar }: PassarMaletaProps) {
  const vendedores = useBusca(() => chamar(ponte, 'vendedores.escolha'), 'passar-vendedores');
  const saldo = useBusca(
    () => chamar(ponte, 'maletas.saldo', { id: maleta.id }),
    `passar-saldo-${maleta.id}`,
  );
  const [vista, setVista] = useState<'passar' | 'cadastro' | 'repetido'>('passar');
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [repetido, setRepetido] = useState<Repetido | null>(null);
  const [nomeLiberado, setNomeLiberado] = useState('');
  // "É outra pessoa": salva de novo assim que o formulário já sabe do nome liberado.
  const [salvarDeNovo, setSalvarDeNovo] = useState(false);
  // A pessoa registrada ou reaproveitada aqui, que a lista lida ao abrir pode não ter.
  const [extra, setExtra] = useState<{ id: string; nome: string } | null>(null);
  const [criada, setCriada] = useState<string | null>(null);
  const [acesso, setAcesso] = useState<(AcessoNovo & { nome: string }) | null>(null);
  const [foto, setFoto] = useState<{ vendedorId: string; arquivo: FotoDaCedula } | null>(null);
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [vendedorId, setVendedorId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [tentou, setTentou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  const [nova, setNova] = useState<Maleta | null>(null);
  const trava = useRef(false);
  const janela = useRef<HTMLDivElement>(null);
  // O mesmo pedido (representante e motivo) reaproveita o id da maleta nova: reenviar não passa duas vezes.
  const pedido = useRef({ chave: '', id: '' });

  const outros = lerVendedoresParaEscolher(vendedores.dados).filter(
    (v) => v.id !== maleta.vendedorId,
  );
  if (extra && !outros.some((v) => v.id === extra.id)) outros.push({ ...extra, pracaId: '' });
  const escolhido = outros.find((v) => v.id === vendedorId);
  const aviso = tentou && !vendedorId;
  const hoje = lerSaldoDaMaleta(saldo.dados)?.valorComPrecosDeHoje ?? null;
  const mudouOPreco = hoje !== null && centavosDeTexto(hoje) !== centavosDeTexto(maleta.totalValor);

  // Ao voltar do cadastro, o foco vai para "Voltar": um Enter sem querer não passa a maleta.
  useEffect(() => {
    if (vista === 'passar' && criada && !acesso) {
      janela.current?.querySelector<HTMLButtonElement>('.cs-rodape-acoes button')?.focus();
    }
  }, [vista, criada, acesso]);

  const salvarCadastro = () => janela.current?.querySelector('form')?.requestSubmit();
  useEffect(() => {
    if (!salvarDeNovo) return;
    setSalvarDeNovo(false);
    salvarCadastro();
  }, [salvarDeNovo]);

  async function guardarFoto(vendedor: string, arquivo: FotoDaCedula) {
    setGuardandoFoto(true);
    const r = await chamar(ponte, 'vendedores.documentos.enviar', {
      id: vendedor,
      descricao: P.descricaoDaFoto,
      arquivo,
    });
    setGuardandoFoto(false);
    setFoto(r.ok ? null : { vendedorId: vendedor, arquivo });
  }

  function escolher(id: string, nome: string) {
    setExtra({ id, nome });
    setVendedorId(id);
    setErro(null);
    setVista('passar');
  }

  function cadastrou({ vendedor, acesso: novoAcesso, foto: arquivo }: Cadastrada) {
    setCriada(vendedor.nome);
    if (novoAcesso) setAcesso({ ...novoAcesso, nome: vendedor.nome });
    escolher(vendedor.id, vendedor.nome);
    if (arquivo) void guardarFoto(vendedor.id, arquivo);
  }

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
    const feita = lerMaleta(r.dados);
    if (!feita) {
      setErro({ tipo: 'outro', mensagem: T.naoAbriu, campos: {} });
      return;
    }
    setNova(feita);
  }

  const senha = acesso ? (
    <JanelaDaSenha
      ponte={ponte}
      nome={acesso.nome}
      senha={acesso.senha}
      usuario={acesso.login}
      {...(acesso.validaAte ? { validaAte: acesso.validaAte } : {})}
      mensagemParaWhatsApp={TEXTOS.usuarios.senha.mensagem(
        acesso.nome.trim().split(/\s+/)[0] ?? '',
        acesso.login,
        acesso.senha,
      )}
      aoFechar={() => setAcesso(null)}
    />
  ) : null;

  // O mesmo aviso antes e depois de passar: uma foto que não foi guardada não pode sumir calada.
  const avisoDaFoto = (
    <>
      {guardandoFoto ? <p role="status">{P.fotoGuardando}</p> : null}
      {foto ? (
        <>
          <Aviso tipo="atencao">{P.fotoFalhou}</Aviso>
          <Botao
            disabled={guardandoFoto}
            onClick={() => void guardarFoto(foto.vendedorId, foto.arquivo)}
          >
            {P.fotoDeNovo}
          </Botao>
        </>
      ) : null}
    </>
  );

  if (nova) {
    // Com a foto ainda indo, a janela não fecha: a falha chegaria sem ninguém para ver.
    const fecharPronto = () => {
      if (!guardandoFoto) aoFeito(nova);
    };
    return (
      <div
        className="cs-janela__fundo"
        onKeyDown={(e) => {
          if (e.key === 'Escape') fecharPronto();
        }}
      >
        <div
          className="cs-janela gestao-passar"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-passar-pronto"
        >
          <h2 id="titulo-passar-pronto" className="cs-janela__titulo">
            {P.prontoTitulo}
          </h2>
          <div className="cs-janela__texto">
            <Aviso tipo="sucesso">{P.novaE(nova.codigo, nova.vendedorNome)}</Aviso>
            <Aviso tipo="atencao">{P.folhaAntiga(maleta.codigo)}</Aviso>
            {avisoDaFoto}
            <div className="gestao-acoes-da-linha">
              <BotaoImprimirNota
                ponte={ponte}
                maletaId={nova.id}
                vendedorNome={nova.vendedorNome}
              />
            </div>
          </div>
          <div className="gestao-acoes-da-linha">
            <Botao variante="primario" autoFocus disabled={guardandoFoto} onClick={fecharPronto}>
              {P.fechar}
            </Botao>
          </div>
        </div>
      </div>
    );
  }

  const repetidoInativo = repetido?.vendedor.ativo === false;
  const repetidoAtual = repetido?.vendedor.id === maleta.vendedorId;
  const podeUsar = repetido !== null && !repetidoInativo && !repetidoAtual;

  return (
    <div
      ref={janela}
      // O segundo clique de um clique duplo não vale: o botão do cadastro vira o de passar a maleta.
      onClickCapture={(e) => {
        if (e.detail > 1) e.stopPropagation();
      }}
    >
      <JanelaDeConfirmacao
        titulo={
          vista === 'cadastro' ? P.novaTitulo : vista === 'repetido' ? P.repetidoTitulo : P.titulo
        }
        rotuloConfirmar={
          vista === 'cadastro'
            ? P.salvar
            : vista === 'repetido'
              ? podeUsar
                ? P.usar
                : P.voltarAoCadastro
              : P.confirmar
        }
        rotuloCancelar={P.voltar}
        ocupado={ocupado || salvando}
        aoCancelar={() => {
          if (vista === 'passar') aoCancelar();
          else setVista(vista === 'repetido' ? 'cadastro' : 'passar');
        }}
        aoConfirmar={() => {
          if (vista === 'cadastro') {
            salvarCadastro();
          } else if (vista === 'repetido') {
            if (repetido && podeUsar) escolher(repetido.vendedor.id, repetido.vendedor.nome);
            else setVista('cadastro');
          } else {
            void confirmar();
          }
        }}
      >
        <div className="gestao-passar">
          <div hidden={vista !== 'passar'}>
            {vendedores.erro ? (
              <AvisoDeErro erro={vendedores.erro} aoTentarDeNovo={vendedores.recarregar} />
            ) : null}
            {criada ? <Aviso tipo="sucesso">{P.salvo(criada)}</Aviso> : null}
            {avisoDaFoto}
            <div className="gestao-passar__escolha">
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
                {aviso ? <ErroDeCampo>{T.nova.vendedorAviso}</ErroDeCampo> : null}
              </div>
              {criada ? null : (
                <Botao
                  onClick={() => {
                    setCadastroAberto(true);
                    setErro(null);
                    setVista('cadastro');
                  }}
                >
                  {P.registrar}
                </Botao>
              )}
            </div>
            {escolhido ? (
              <>
                <section aria-label={P.resumo.titulo}>
                  <dl className="gestao-resumo">
                    <div>
                      <dt>{P.resumo.maleta}</dt>
                      <dd>{maleta.codigo}</dd>
                    </div>
                    <div>
                      <dt>{P.resumo.pecas}</dt>
                      <dd>{maleta.totalPecas}</dd>
                    </div>
                    <div>
                      <dt>{P.resumo.de}</dt>
                      <dd>{maleta.vendedorNome}</dd>
                    </div>
                    <div>
                      <dt>{P.resumo.para}</dt>
                      <dd>{escolhido.nome}</dd>
                    </div>
                    <div>
                      <dt>{P.resumo.valorEnviada}</dt>
                      <dd>
                        <Dinheiro valor={maleta.totalValor} />
                      </dd>
                    </div>
                    {mudouOPreco ? (
                      <div>
                        <dt>{P.resumo.valorHoje}</dt>
                        <dd>
                          <Dinheiro valor={hoje} />
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                </section>
                {mudouOPreco ? <p className="gestao-texto">{P.resumo.precosMudaram}</p> : null}
                <p className="gestao-texto">
                  {P.texto(maleta.codigo, escolhido.nome, maleta.totalPecas)}
                </p>
              </>
            ) : null}
            <Campo
              rotulo={P.motivo}
              value={motivo}
              maxLength={MAXIMO_DO_MOTIVO_DE_PASSAR}
              autoComplete="off"
              onChange={(e) => setMotivo(e.target.value)}
            />
            {saldo.erro ? (
              <AvisoDeErro erro={saldo.erro} aoTentarDeNovo={saldo.recarregar} />
            ) : null}
            {erro ? <AvisoDeErro erro={erro} /> : null}
            {erro ? <p className="gestao-texto">{P.nadaMudou}</p> : null}
            {erro && criada ? <p className="gestao-texto">{P.cadastroFicou(criada)}</p> : null}
          </div>
          {cadastroAberto ? (
            <div hidden={vista !== 'cadastro'}>
              <CadastroNaPassagem
                ponte={ponte}
                nomeLiberado={nomeLiberado}
                aoSalvando={setSalvando}
                aoRepetido={(r) => {
                  setRepetido(r);
                  setVista('repetido');
                }}
                aoCadastrar={cadastrou}
              />
            </div>
          ) : null}
          {vista === 'repetido' && repetido ? (
            <>
              <Aviso tipo="atencao">
                {repetido.motivo === 'cedula'
                  ? P.repetidoCedula(repetido.vendedor.nome, repetido.vendedor.codigo)
                  : P.repetidoNome(repetido.vendedor.nome, repetido.vendedor.codigo)}
              </Aviso>
              {repetidoInativo ? <p className="gestao-texto">{P.repetidoInativo}</p> : null}
              {repetidoAtual ? <p className="gestao-texto">{P.repetidoAtual}</p> : null}
              {repetido.motivo === 'nome' ? (
                <Botao
                  onClick={() => {
                    setNomeLiberado(chaveDoNome(repetido.vendedor.nome));
                    setVista('cadastro');
                    setSalvarDeNovo(true);
                  }}
                >
                  {P.outraPessoa}
                </Botao>
              ) : null}
            </>
          ) : null}
        </div>
      </JanelaDeConfirmacao>
      {senha}
    </div>
  );
}
