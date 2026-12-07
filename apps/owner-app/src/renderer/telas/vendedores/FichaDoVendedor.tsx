import { Aviso, Botao, JanelaDeConfirmacao } from '@corona/ui';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { JanelaDaSenha } from '../../componentes/JanelaDaSenha';
import { SenhaTemporaria } from '../../componentes/SenhaTemporaria';
import { chamar, chamarTodasAsPaginas, useBusca, type ErroDaTela } from '../../nucleo/chamadas';
import { useGuardaDeSaida } from '../../nucleo/guarda-de-saida';
import { TEXTOS } from '../../textos';
import { AbaDaFicha } from './AbaDaFicha';
import { AcessoNaFicha } from './AcessoNaFicha';
import { AbaDocumentos } from './AbaDocumentos';
import { AbaReferencias } from './AbaReferencias';
import { ABAS_DA_FICHA, CAMPOS_DO_CADASTRO, type ChaveDaAba } from './campos';
import {
  lerAcessoDaFicha,
  lerAcessoNovo,
  lerLista,
  lerVendedor,
  texto,
  type AcessoNovo,
  type Registro,
  type Vendedor,
} from './dados';
import { FormularioDeCampos, type OpcaoDaLista } from './FormularioDeCampos';
import { MaletasEmAberto } from './MaletasEmAberto';
import { PreviaDoAcesso } from './PreviaDoAcesso';

const T = TEXTOS.vendedores;

/** Marca o inativo no nome ("Centro (inativa)"); o formulário só mostra o inativo que já estava escolhido. */
const comMarcaDeInativo = (rotulo: string, r: Registro, marca: string): string =>
  r.ativo === false ? `${rotulo} ${marca}` : rotulo;

export interface FichaDoVendedorProps {
  ponte: PonteDoCorona;
  /** `null`: vendedor novo (só a aba Cadastro, até salvar). */
  vendedorId: string | null;
  /** Volta para a lista; `mudou` diz se a lista precisa ser buscada de novo. */
  aoVoltar: (mudou: boolean) => void;
  /** O vendedor novo foi gravado (e a senha, se houve, já foi anotada): volta para a lista. */
  aoCadastrar: (nome: string) => void;
  /** "Abrir" numa maleta em aberto: vai para a ficha da maleta (issue 406). Sem ele, o botão não aparece. */
  aoAbrirMaleta?: (maletaId: string) => void;
}

/** Ficha do vendedor: o cadastro e as abas, cada uma gravada sozinha. */
export function FichaDoVendedor({
  ponte,
  vendedorId,
  aoVoltar,
  aoCadastrar,
  aoAbrirMaleta,
}: FichaDoVendedorProps) {
  const lido = useBusca(
    () =>
      vendedorId
        ? chamar(ponte, 'vendedores.ver', { id: vendedorId })
        : Promise.resolve({ ok: true as const, dados: null }),
    `ficha|${vendedorId ?? 'novo'}`,
  );
  const [atual, setAtual] = useState<Vendedor | null>(null);
  const [aba, setAba] = useState<ChaveDaAba>('cadastro');
  const [visitadas, setVisitadas] = useState<ReadonlySet<ChaveDaAba>>(new Set(['cadastro']));
  const [sujas, setSujas] = useState<ReadonlySet<string>>(new Set());
  const sujasRef = useRef<ReadonlySet<string>>(sujas);
  const [saindo, setSaindo] = useState(false);
  // Maleta pedida com alterações por salvar: a mesma pergunta de "Voltar" decide se sai.
  const [maletaPedida, setMaletaPedida] = useState<string | null>(null);
  const [mudouAlgo, setMudouAlgo] = useState(false);
  const [mudandoSituacao, setMudandoSituacao] = useState(false);
  const [executando, setExecutando] = useState(false);
  const [feito, setFeito] = useState<string | null>(null);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  const [acessoNovo, setAcessoNovo] = useState<(AcessoNovo & { nome: string }) | null>(null);
  const [valoresDoCadastro, setValoresDoCadastro] = useState<Record<string, string>>({});
  // Cadastro novo com acesso criado: a lista só volta depois de a janela da senha ser fechada.
  const [voltarDepoisDaSenha, setVoltarDepoisDaSenha] = useState<string | null>(null);
  const loginDoAcesso = useRef('');

  const vendedor: Vendedor | null = atual ?? (lido.dados ? lerVendedor(lido.dados) : null);
  const novo = vendedorId === null && vendedor === null;

  const pracas = useBusca(
    () => chamarTodasAsPaginas(ponte, 'pracas.listar', { situacao: 'TODOS' }),
    'pracas',
  );
  const restricoes = useBusca(
    () => chamarTodasAsPaginas(ponte, 'restricoes.listar', { situacao: 'TODOS' }),
    'restricoes',
  );
  const listas = useMemo<Record<string, readonly OpcaoDaLista[] | null>>(() => {
    const itens = (bruto: unknown): Registro[] =>
      typeof bruto === 'object' && bruto !== null && 'itens' in bruto ? lerLista(bruto.itens) : [];
    return {
      pracas: pracas.dados
        ? itens(pracas.dados).flatMap((p) =>
            p.id
              ? [
                  {
                    valor: p.id,
                    rotulo: comMarcaDeInativo(
                      texto(p, 'nome'),
                      p,
                      TEXTOS.cadastros.pracas.marcaInativo,
                    ),
                    ativo: p.ativo !== false,
                  },
                ]
              : [],
          )
        : null,
      restricoes: restricoes.dados
        ? itens(restricoes.dados).flatMap((r) =>
            r.id
              ? [
                  {
                    valor: r.id,
                    rotulo: comMarcaDeInativo(
                      `${texto(r, 'codigo')} - ${texto(r, 'descricao')}`,
                      r,
                      TEXTOS.cadastros.restricoes.marcaInativo,
                    ),
                    ativo: r.ativo !== false,
                  },
                ]
              : [],
          )
        : null,
    };
  }, [pracas.dados, restricoes.dados]);

  // O acesso ao Corona Vendas lido de novo a cada vez que o cadastro é salvo (ele pode ter nascido agora).
  const acessoLido = useBusca(
    () =>
      vendedor
        ? chamar(ponte, 'vendedores.acesso', { id: vendedor.id })
        : Promise.resolve({ ok: true as const, dados: null }),
    `acesso|${vendedor?.id ?? 'nenhum'}|${vendedor?.version ?? 0}`,
  );
  const acesso = acessoLido.dados ? lerAcessoDaFicha(acessoLido.dados) : null;
  // A prévia do acesso só aparece enquanto ele não existe (e o cadastro está ativo).
  const mostraPrevia =
    (vendedor === null || (acesso !== null && !acesso.existe)) && vendedor?.ativo !== false;

  const marcar = useCallback((qual: string, sujo: boolean) => {
    const anterior = sujasRef.current;
    if (anterior.has(qual) === sujo) return;
    const proximo = new Set(anterior);
    if (sujo) proximo.add(qual);
    else proximo.delete(qual);
    sujasRef.current = proximo;
    setSujas(proximo);
  }, []);
  const marcadores = useMemo(
    () =>
      Object.fromEntries(
        ABAS_DA_FICHA.map((a) => [a, (sujo: boolean) => marcar(a, sujo)]),
      ) as Record<ChaveDaAba, (sujo: boolean) => void>,
    [marcar],
  );
  const haAlteracoes = useCallback(() => sujasRef.current.size > 0, []);
  useGuardaDeSaida(haAlteracoes);

  function irParaOsCampos(campo: string) {
    irParaAba('cadastro');
    // O campo está na aba Cadastro, que acabou de ficar visível.
    setTimeout(() => document.getElementById(`cad-${campo}`)?.focus(), 0);
  }

  function irParaAba(nova: ChaveDaAba) {
    setAba(nova);
    setVisitadas((v) => new Set(v).add(nova));
  }

  function voltar() {
    if (sujas.size > 0) setSaindo(true);
    else aoVoltar(mudouAlgo);
  }

  function abrirMaleta(id: string) {
    if (!aoAbrirMaleta) return;
    if (sujas.size > 0) {
      setMaletaPedida(id);
      setSaindo(true);
    } else aoAbrirMaleta(id);
  }

  async function mudarSituacao() {
    if (!vendedor || executando) return;
    setExecutando(true);
    const r = await chamar(ponte, vendedor.ativo ? 'vendedores.inativar' : 'vendedores.reativar', {
      id: vendedor.id,
    });
    setExecutando(false);
    setMudandoSituacao(false);
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    const novoEstado = lerVendedor(r.dados);
    if (novoEstado) setAtual(novoEstado);
    setErro(null);
    setMudouAlgo(true);
    setFeito(vendedor.ativo ? T.feito.desativado(vendedor.nome) : T.feito.reativado(vendedor.nome));
  }

  if (vendedorId && vendedor === null) {
    return (
      <div className="gestao-tela">
        <Botao onClick={() => aoVoltar(false)}>{T.ficha.voltar}</Botao>
        {lido.erro ? (
          <AvisoDeErro erro={lido.erro} aoTentarDeNovo={lido.recarregar} />
        ) : (
          <p className="gestao-texto" aria-busy="true">
            {T.ficha.carregando}
          </p>
        )}
      </div>
    );
  }

  const senhaDoAcesso = acessoNovo
    ? {
        ponte,
        nome: acessoNovo.nome,
        senha: acessoNovo.senha,
        usuario: acessoNovo.login,
        ...(acessoNovo.validaAte ? { validaAte: acessoNovo.validaAte } : {}),
        mensagemParaWhatsApp: TEXTOS.usuarios.senha.mensagem(
          acessoNovo.nome.trim().split(/\s+/)[0] ?? '',
          acessoNovo.login,
          acessoNovo.senha,
        ),
        aoFechar: () => {
          setAcessoNovo(null);
          if (voltarDepoisDaSenha !== null) aoCadastrar(voltarDepoisDaSenha);
        },
      }
    : null;

  const cadastroSujo = sujas.has('cadastro');
  const registroDoCadastro: Registro = vendedor ?? { version: 0 };

  function painel(qual: ChaveDaAba) {
    if (!visitadas.has(qual)) return null;
    if (qual === 'cadastro') {
      return (
        <FormularioDeCampos
          key={vendedor?.version ?? 'novo'}
          idBase="cad"
          campos={CAMPOS_DO_CADASTRO}
          registro={registroDoCadastro}
          listas={listas}
          salvar={(corpo, version) => {
            const comLogin = loginDoAcesso.current
              ? { ...corpo, loginDoAcesso: loginDoAcesso.current }
              : corpo;
            return vendedor
              ? chamar(ponte, 'vendedores.editar', { ...comLogin, id: vendedor.id, version })
              : chamar(ponte, 'vendedores.criar', comLogin);
          }}
          aoMudarValores={setValoresDoCadastro}
          antesDoRodape={
            mostraPrevia ? (
              <PreviaDoAcesso
                ponte={ponte}
                valores={valoresDoCadastro}
                aoMudarLogin={(login) => {
                  loginDoAcesso.current = login;
                }}
                aoIrParaOsCampos={irParaOsCampos}
              />
            ) : null
          }
          aoSalvo={(resposta) => {
            const salvo = lerVendedor(resposta);
            if (salvo) setAtual(salvo);
            const nascido = lerAcessoNovo(resposta);
            if (!vendedor && salvo) {
              if (!nascido) return aoCadastrar(salvo.nome);
              setVoltarDepoisDaSenha(salvo.nome);
            }
            setAcessoNovo(nascido ? { ...nascido, nome: salvo?.nome ?? '' } : null);
            setMudouAlgo(true);
            setErro(null);
            setFeito(
              vendedor ? T.feito.editado(salvo?.nome ?? '') : T.feito.criado(salvo?.nome ?? ''),
            );
          }}
          aoAtualizar={() => {
            setAtual(null);
            lido.recarregar();
          }}
          aoMudarSujo={marcadores.cadastro}
          autoFocus={novo}
          rodapeExtra={
            vendedor ? (
              <>
                <Botao disabled={cadastroSujo} onClick={() => setMudandoSituacao(true)}>
                  {vendedor.ativo ? T.confirmar.desativar : T.confirmar.reativar}
                </Botao>
                {cadastroSujo ? <span className="gestao-texto">{T.ficha.salveAntes}</span> : null}
              </>
            ) : null
          }
        />
      );
    }
    if (!vendedor) return null;
    if (qual === 'referencias') {
      return (
        <AbaReferencias ponte={ponte} vendedorId={vendedor.id} aoMudarSujo={marcadores[qual]} />
      );
    }
    if (qual === 'documentos') return <AbaDocumentos ponte={ponte} vendedorId={vendedor.id} />;
    return (
      <AbaDaFicha
        ponte={ponte}
        vendedorId={vendedor.id}
        aba={qual}
        aoMudarSujo={marcadores[qual]}
      />
    );
  }

  return (
    <div className="gestao-tela">
      <div className="gestao-tela__topo">
        <h1 className="gestao-titulo">{vendedor ? vendedor.nome : T.ficha.tituloNovo}</h1>
        <Botao onClick={voltar}>{T.ficha.voltar}</Botao>
      </div>
      {vendedor ? (
        <p className="gestao-texto">
          {T.ficha.codigo(vendedor.codigo)} ·{' '}
          <strong>{vendedor.ativo ? T.situacao.ativo : T.situacao.desativado}</strong>
        </p>
      ) : (
        <p className="gestao-texto">{T.ficha.primeiroSalve}</p>
      )}
      {senhaDoAcesso ? (
        voltarDepoisDaSenha !== null ? (
          <JanelaDaSenha {...senhaDoAcesso} />
        ) : (
          <SenhaTemporaria {...senhaDoAcesso} />
        )
      ) : null}
      {vendedor ? (
        <AcessoNaFicha
          ponte={ponte}
          nome={vendedor.nome}
          salvo={vendedor}
          cadastroSujo={cadastroSujo}
          acesso={acesso}
          erroDeLeitura={acessoLido.erro !== null}
          aoRecarregar={acessoLido.recarregar}
          aoNovaSenha={(nova) => setAcessoNovo({ ...nova, nome: vendedor.nome })}
          aoIrParaOsCampos={irParaOsCampos}
        />
      ) : null}
      {vendedor && vendedorId ? (
        <MaletasEmAberto
          ponte={ponte}
          vendedorId={vendedorId}
          vendedorNome={vendedor.nome}
          {...(aoAbrirMaleta ? { aoAbrirMaleta: abrirMaleta } : {})}
        />
      ) : null}

      {feito ? <Aviso tipo="sucesso">{feito}</Aviso> : null}
      {erro ? <AvisoDeErro erro={erro} aoAtualizar={() => lido.recarregar()} /> : null}
      {pracas.erro || restricoes.erro ? (
        <AvisoDeErro
          erro={(pracas.erro ?? restricoes.erro)!}
          aoTentarDeNovo={() => {
            pracas.recarregar();
            restricoes.recarregar();
          }}
        />
      ) : null}

      <div role="tablist" aria-label={T.ficha.abas} className="gestao-abas">
        {ABAS_DA_FICHA.map((qual) => {
          const bloqueada = qual !== 'cadastro' && !vendedor;
          return (
            <button
              key={qual}
              type="button"
              role="tab"
              id={`aba-${qual}`}
              aria-selected={aba === qual}
              aria-controls={`painel-${qual}`}
              disabled={bloqueada}
              className={`gestao-aba-botao${aba === qual ? ' gestao-aba-botao--atual' : ''}`}
              onClick={() => irParaAba(qual)}
            >
              {T.abas[qual]}
              {sujas.has(qual) ? ' •' : ''}
            </button>
          );
        })}
      </div>
      {ABAS_DA_FICHA.map((qual) => (
        <div
          key={qual}
          role="tabpanel"
          id={`painel-${qual}`}
          aria-labelledby={`aba-${qual}`}
          hidden={aba !== qual}
        >
          {painel(qual)}
        </div>
      ))}

      {mudandoSituacao && vendedor ? (
        <JanelaDeConfirmacao
          titulo={
            vendedor.ativo
              ? T.confirmar.desativarTitulo(vendedor.nome)
              : T.confirmar.reativarTitulo(vendedor.nome)
          }
          rotuloConfirmar={vendedor.ativo ? T.confirmar.desativar : T.confirmar.reativar}
          rotuloCancelar={T.confirmar.voltar}
          perigosa={vendedor.ativo}
          ocupado={executando}
          aoCancelar={() => setMudandoSituacao(false)}
          aoConfirmar={() => void mudarSituacao()}
        >
          {vendedor.ativo
            ? T.confirmar.desativarTexto(vendedor.nome)
            : T.confirmar.reativarTexto(vendedor.nome)}
        </JanelaDeConfirmacao>
      ) : null}
      {saindo ? (
        <JanelaDeConfirmacao
          titulo={T.sair.titulo}
          rotuloConfirmar={T.sair.sair}
          rotuloCancelar={T.sair.continuar}
          perigosa
          aoCancelar={() => {
            setSaindo(false);
            setMaletaPedida(null);
          }}
          aoConfirmar={() =>
            maletaPedida && aoAbrirMaleta ? aoAbrirMaleta(maletaPedida) : aoVoltar(mudouAlgo)
          }
        >
          {T.sair.texto}
        </JanelaDeConfirmacao>
      ) : null}
    </div>
  );
}
