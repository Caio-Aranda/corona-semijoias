import { Aviso, Botao, Campo } from '@corona/ui';
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type Ref,
} from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { LeiturasQueNaoEntraram } from '../../componentes/LeiturasQueNaoEntraram';
import { ImagemDoProduto } from '../../componentes/ImagemDoProduto';
import { chamar, type ErroDaTela } from '../../nucleo/chamadas';
import { normalizarCodigo } from '../../nucleo/codigos';
import { useFilaDeLeituras, type FimDaLeitura } from '../../nucleo/fila-de-leituras';
import { TEXTOS } from '../../textos';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import { codigoPrincipal, lerPaginaDeProdutos, lerProduto, type Produto } from '../produtos/dados';
import { AcrescentarCodigoLido } from './AcrescentarCodigoLido';

const T = TEXTOS_DE_MALETAS.leitor;
export const ID_DO_CAMPO_DO_LEITOR_DA_MALETA = 'maleta-leitor';

export interface AcoesDoLeitor {
  lerDeNovo: (produto: Produto) => void;
}

export interface LeitorDaMaletaProps {
  ponte: PonteDoCorona;
  /** A peça achada: a tela decide se entra, mostra o resultado e devolve se entrou. */
  aoAchar: (produto: Produto) => Promise<boolean>;
  /**
   * Código que não existe: a tela mostra "Peça não encontrada" (não cadastra, ADR-0010 item 16). O leitor
   * oferece, ele mesmo, acrescentar o código a uma peça; quando isso dá certo, vem por aoAchar.
   */
  aoNaoAchar: (codigo: string) => void;
  desativado?: boolean;
  /** Há leitura sendo procurada ou na fila: a tela não deixa enviar nem concluir antes do fim. */
  aoMudarLendo?: (lendo: boolean) => void;
  /** Para a tela mandar ler de novo a peça que não tinha entrado (ex.: depois de ajustar o estoque). */
  acoes?: Ref<AcoesDoLeitor>;
  /** Outros textos para o mesmo leitor (ex.: a contagem do acerto). */
  rotulos?: { titulo: string; ajuda: string; adicionar: string };
}

/**
 * Campo do leitor da maleta. O leitor de código age como teclado e termina com Enter; digitar o
 * código ou o nome e apertar Enter funciona igual. O foco volta ao campo depois de cada leitura.
 */
export function LeitorDaMaleta({
  ponte,
  aoAchar,
  aoNaoAchar,
  desativado,
  aoMudarLendo,
  acoes,
  rotulos,
}: LeitorDaMaletaProps) {
  const R = rotulos ?? T;
  const [texto, setTexto] = useState('');
  const {
    lendo: procurando,
    enfileirar,
    repetir,
    naoEntraram,
    limparNaoEntraram,
  } = useFilaDeLeituras();
  const [opcoes, setOpcoes] = useState<Produto[] | null>(null);
  const [erro, setErro] = useState<ErroDaTela | null>(null);
  /** O código lido que não é de nenhuma peça, enquanto a dona pode acrescentá-lo a uma. */
  const [semCadastro, setSemCadastro] = useState<string | null>(null);
  const [acrescentando, setAcrescentando] = useState(false);
  const [acrescentado, setAcrescentado] = useState<string | null>(null);

  // A fila chama a versão de agora destas funções, e não a de quando a peça foi lida.
  const achou = useRef(aoAchar);
  const naoAchou = useRef(aoNaoAchar);
  useLayoutEffect(() => {
    achou.current = aoAchar;
    naoAchou.current = aoNaoAchar;
  });

  useEffect(() => aoMudarLendo?.(procurando), [aoMudarLendo, procurando]);

  useEffect(() => {
    if (!procurando && !desativado && !opcoes && !acrescentando) {
      document.getElementById(ID_DO_CAMPO_DO_LEITOR_DA_MALETA)?.focus();
    }
  }, [procurando, desativado, opcoes, acrescentando]);

  async function por(produto: Produto): Promise<FimDaLeitura> {
    return (await achou.current(produto)) ? 'entrou' : 'nao-entrou';
  }

  function escolher(produto: Produto) {
    setOpcoes(null);
    void repetir(codigoPrincipal(produto), () => por(produto));
  }

  /** O código foi gravado na peça: segue como se o leitor tivesse lido a peça. */
  async function aoAcrescentar(produto: Produto, frase: string) {
    setSemCadastro(null);
    setAcrescentando(false);
    setAcrescentado(frase);
    await repetir(codigoPrincipal(produto), () => por(produto));
  }

  useImperativeHandle(acoes, () => ({
    lerDeNovo: (produto) => void repetir(codigoPrincipal(produto), () => por(produto)),
  }));

  function ler(e: FormEvent) {
    e.preventDefault();
    const lido = normalizarCodigo(texto);
    if (lido === '') return;
    // O campo fica livre na hora: a próxima peça pode ser lida enquanto esta é procurada.
    setTexto('');
    void enfileirar(lido, (temOutraEsperando) => procurar(lido, temOutraEsperando));
  }

  async function procurar(lido: string, temOutraEsperando: () => boolean): Promise<FimDaLeitura> {
    setErro(null);
    setOpcoes(null);
    setSemCadastro(null);
    setAcrescentando(false);
    setAcrescentado(null);
    const falhou = (e: ErroDaTela): FimDaLeitura => {
      setErro(e);
      return e.tipo === 'sem-conexao' ? 'parar' : 'nao-entrou';
    };
    const porCodigo = await chamar(ponte, 'produtos.porCodigo', { codigo: lido });
    if (porCodigo.ok) {
      const produto = lerProduto(porCodigo.dados);
      if (produto) return por(produto);
      return falhou({ tipo: 'outro', mensagem: TEXTOS.algoDeuErrado, campos: {} });
    }
    if (porCodigo.erro.status !== 404) return falhou(porCodigo.erro);
    // Não é um código conhecido: tenta como nome.
    const porNome = await chamar(ponte, 'produtos.listar', {
      busca: lido,
      ativo: true,
      pagina: 0,
      tamanho: 8,
    });
    if (!porNome.ok) return falhou(porNome.erro);
    const achados = lerPaginaDeProdutos(porNome.dados).itens;
    if (achados.length === 1 && achados[0]) return por(achados[0]);
    if (achados.length > 1) {
      // Com outra peça na fila não dá para escolher agora: o nome fica na lista das que não entraram.
      if (temOutraEsperando()) return 'nao-entrou';
      setOpcoes(achados);
      return 'nao-entrou';
    }
    naoAchou.current(lido);
    setSemCadastro(lido);
    return 'nao-entrou';
  }

  return (
    <section className="gestao-grupo" aria-labelledby="titulo-leitor-maleta">
      <h2 id="titulo-leitor-maleta" className="gestao-subtitulo">
        {R.titulo}
      </h2>
      <form className="gestao-filtros" onSubmit={ler}>
        <Campo
          id={ID_DO_CAMPO_DO_LEITOR_DA_MALETA}
          rotulo={T.campo}
          ajuda={R.ajuda}
          value={texto}
          autoComplete="off"
          spellCheck={false}
          autoFocus
          disabled={desativado}
          onChange={(e) => setTexto(e.target.value)}
        />
        <Botao type="submit" variante="primario" disabled={desativado}>
          {R.adicionar}
        </Botao>
      </form>
      {procurando ? <p role="status">{T.procurando}</p> : null}
      {erro ? <AvisoDeErro erro={erro} /> : null}
      <LeiturasQueNaoEntraram codigos={naoEntraram} aoLimpar={limparNaoEntraram} />
      {acrescentado ? <Aviso tipo="sucesso">{acrescentado}</Aviso> : null}
      {semCadastro ? (
        <AcrescentarCodigoLido
          ponte={ponte}
          codigo={semCadastro}
          {...(desativado === undefined ? {} : { desativado })}
          aoMudarAberto={setAcrescentando}
          aoAcrescentado={aoAcrescentar}
        />
      ) : null}
      {opcoes ? (
        <div>
          <Aviso tipo="informacao">{T.varios(opcoes.length)}</Aviso>
          <ul className="gestao-lista-de-opcoes">
            {opcoes.map((p) => (
              <li key={p.id} className="gestao-opcao-de-peca">
                <ImagemDoProduto
                  ponte={ponte}
                  hash={p.fotoPrincipal?.hash}
                  tamanho="miniatura"
                  nome={p.nome}
                />
                <span>
                  {p.nome} ({codigoPrincipal(p)})
                </span>
                <Botao aria-label={`${T.escolher} ${p.nome}`} onClick={() => escolher(p)}>
                  {T.escolher}
                </Botao>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
