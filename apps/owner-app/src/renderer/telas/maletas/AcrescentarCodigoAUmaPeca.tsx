import { Aviso, Botao, Campo } from '@corona/ui';
import { useState, type FormEvent } from 'react';
import type { PonteDoCorona } from '../../../shared/ponte';
import { AvisoDeErro } from '../../componentes/AvisoDeErro';
import { ImagemDoProduto } from '../../componentes/ImagemDoProduto';
import { chamar, type ErroDaTela } from '../../nucleo/chamadas';
import {
  avaliarCodigo,
  codigosComOLido,
  normalizarCodigo,
  tipoDoCodigoLido,
  type CodigoParaGravar,
} from '../../nucleo/codigos';
import { TEXTOS_DE_MALETAS } from '../../textos-maletas';
import {
  codigoPrincipal,
  lerPaginaDeProdutos,
  lerProduto,
  type CodigoDoProduto,
  type Produto,
} from '../produtos/dados';

const T = TEXTOS_DE_MALETAS.leitor.acrescentar;
export const ID_DO_CAMPO_DE_BUSCA_DA_PECA = 'acrescentar-codigo-busca';

export interface AcrescentarCodigoAUmaPecaProps {
  ponte: PonteDoCorona;
  /** O código que o leitor leu e que não é de nenhuma peça. */
  codigo: string;
  /** O código foi gravado: a tela segue como se tivesse lido a peça. */
  aoAcrescentado: (produto: Produto) => Promise<void>;
  aoCancelar: () => void;
}

const paraGravar = (c: CodigoDoProduto): CodigoParaGravar => ({
  id: c.id,
  codigo: c.codigo,
  tipo: c.tipo,
  ...(c.tipo === 'FORNECEDOR' && c.fornecedorId ? { fornecedorId: c.fornecedorId } : {}),
  principal: c.principal,
  ativo: c.ativo,
});

/**
 * "Acrescentar este código a uma peça": a dona procura a peça, confirma, e o código lido vira mais
 * um código dela (pela rota que já existe de códigos do produto). O servidor confere se o código
 * é de outra peça e se o dígito do código de barras confere.
 */
export function AcrescentarCodigoAUmaPeca({
  ponte,
  codigo,
  aoAcrescentado,
  aoCancelar,
}: AcrescentarCodigoAUmaPecaProps) {
  const lido = normalizarCodigo(codigo);
  const [busca, setBusca] = useState('');
  const [procurando, setProcurando] = useState(false);
  const [achados, setAchados] = useState<Produto[] | null>(null);
  const [escolhida, setEscolhida] = useState<Produto | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<ErroDaTela | null>(null);

  async function procurar(e?: FormEvent) {
    e?.preventDefault();
    const texto = busca.trim();
    if (texto === '' || procurando) return;
    setProcurando(true);
    setErro(null);
    setEscolhida(null);
    const r = await chamar(ponte, 'produtos.listar', {
      busca: texto,
      ativo: true,
      pagina: 0,
      tamanho: 8,
    });
    setProcurando(false);
    if (!r.ok) {
      setAchados(null);
      setErro(r.erro);
      return;
    }
    setAchados(lerPaginaDeProdutos(r.dados).itens);
  }

  async function acrescentar() {
    if (!escolhida || salvando) return;
    setSalvando(true);
    setErro(null);
    try {
      // A lista de códigos é trocada inteira: parte da peça como está agora, não da que a busca mostrou.
      const atual = await chamar(ponte, 'produtos.ver', { id: escolhida.id });
      if (!atual.ok) return setErro(atual.erro);
      const peca = lerProduto(atual.dados) ?? escolhida;
      const aviso = avaliarCodigo(lido, tipoDoCodigoLido(lido));
      if (aviso?.nivel === 'erro') {
        return setErro({ tipo: 'outro', mensagem: aviso.mensagem, campos: {} });
      }
      const lista = codigosComOLido(peca.codigos.map(paraGravar), lido);
      let final = peca;
      if (lista.length !== peca.codigos.length) {
        const r = await chamar(ponte, 'produtos.codigos.gravar', {
          id: peca.id,
          version: peca.version,
          codigos: lista,
        });
        if (!r.ok) return setErro(r.erro);
        final = lerProduto(r.dados) ?? peca;
      }
      await aoAcrescentado(final);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section
      className="gestao-grupo gestao-acrescentar-codigo"
      aria-labelledby="titulo-acrescentar-codigo"
    >
      <h3 id="titulo-acrescentar-codigo" className="gestao-subtitulo">
        {T.titulo(lido)}
      </h3>
      {escolhida ? (
        <div>
          <div className="gestao-opcao-de-peca">
            <ImagemDoProduto
              ponte={ponte}
              hash={escolhida.fotoPrincipal?.hash}
              tamanho="miniatura"
              nome={escolhida.nome}
            />
            <span>
              {escolhida.nome} ({codigoPrincipal(escolhida)})
            </span>
          </div>
          <Aviso tipo="informacao">{T.confirmar(lido, escolhida.nome)}</Aviso>
          {erro ? <AvisoDeErro erro={erro} aoAtualizar={() => void acrescentar()} /> : null}
          {salvando ? <p role="status">{T.salvando}</p> : null}
          <div className="gestao-acoes-da-linha">
            <Botao onClick={() => setEscolhida(null)} disabled={salvando}>
              {T.voltar}
            </Botao>
            <Botao variante="primario" onClick={() => void acrescentar()} disabled={salvando}>
              {T.sim}
            </Botao>
          </div>
        </div>
      ) : (
        <div>
          <form className="gestao-filtros" onSubmit={(e) => void procurar(e)}>
            <Campo
              id={ID_DO_CAMPO_DE_BUSCA_DA_PECA}
              rotulo={T.campo}
              ajuda={T.ajuda}
              value={busca}
              autoComplete="off"
              spellCheck={false}
              autoFocus
              onChange={(e) => setBusca(e.target.value)}
            />
            <Botao type="submit" variante="primario" disabled={procurando}>
              {T.procurar}
            </Botao>
          </form>
          {procurando ? <p role="status">{T.procurando}</p> : null}
          {erro ? <AvisoDeErro erro={erro} aoTentarDeNovo={() => void procurar()} /> : null}
          {achados && achados.length === 0 ? <Aviso tipo="atencao">{T.nenhuma}</Aviso> : null}
          {achados && achados.length > 0 ? (
            <ul className="gestao-lista-de-opcoes">
              {achados.map((p) => (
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
                  <Botao aria-label={`${T.escolher} ${p.nome}`} onClick={() => setEscolhida(p)}>
                    {T.escolher}
                  </Botao>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="gestao-acoes-da-linha">
            <Botao onClick={aoCancelar}>{T.cancelar}</Botao>
          </div>
        </div>
      )}
    </section>
  );
}
