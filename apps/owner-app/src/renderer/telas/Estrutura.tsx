import { Botao, CabecalhoDeMarca, Icone, JanelaDeConfirmacao, MenuLateral } from '@corona/ui';
import { useEffect, useMemo, useState } from 'react';
import type { PonteDoCorona } from '../../shared/ponte';
import { RodapeDaCotacao } from '../nucleo/cotacao';
import { temAlteracoesNaoSalvas } from '../nucleo/guarda-de-saida';
import {
  ICONE_DO_MENU,
  ehRotaDoAcertoAntigo,
  menuDoGestao,
  rotuloDaRota,
  useRota,
  type Rota,
} from '../nucleo/rotas';
import { useTelasDoGestao } from '../nucleo/telas-do-gestao';
import { MenuDaConta } from '../componentes/MenuDaConta';
import { TEXTOS } from '../textos';
import { areaDaPagina, areaDaRota, rotuloDaArea, rotaDaArea } from '../nucleo/areas-de-relatorios';
import { TEXTOS_DE_AREAS_DE_RELATORIOS as AREAS } from '../textos-areas-de-relatorios';
import { TelaDeAreaDeRelatorios } from './TelaDeAreaDeRelatorios';
import { TelaEmBreve } from './TelaEmBreve';
import { TelaInicial } from './TelaInicial';
import { TelaDeCadastro } from './cadastros/TelaDeCadastro';
import { ListaDeCompras } from './compras/ListaDeCompras';
import { TelaReceberCompra } from './compras/TelaReceberCompra';
import { ListaDeLancamentos } from './estoque/ListaDeLancamentos';
import { ListaDoEstoque } from './estoque/ListaDoEstoque';
import { TelaContagem } from './estoque/TelaContagem';
import { TelaAcertos } from './acertos/TelaAcertos';
import { TelaPainelSemanal } from './painel/TelaPainelSemanal';
import type { RegistrosParaAbrir } from '../nucleo/painel-semanal';
import { TelaComissao } from './acertos/TelaComissao';
import { TelaPendencias } from './acertos/TelaPendencias';
import { TelaClientesAlterados } from './sincronizacao/TelaClientesAlterados';
import { TelaComputadores } from './sincronizacao/TelaComputadores';
import { TelaEnviosComProblema } from './sincronizacao/TelaEnviosComProblema';
import { TelaVendasBloqueadas } from './sincronizacao/TelaVendasBloqueadas';
import { TelaDevolucoes } from './devolucoes/TelaDevolucoes';
import { TelaCreditos } from './devolucoes/TelaCreditos';
import { TelaGarantia } from './devolucoes/TelaGarantia';
import { TelaPedidosDeAutorizacao } from './devolucoes/TelaPedidosDeAutorizacao';
import { TelaTrocas } from './devolucoes/TelaTrocas';
import { TelaCaixa } from './financeiro/TelaCaixa';
import { TelaContasAPagar } from './financeiro/TelaContasAPagar';
import { TelaContasAReceber } from './financeiro/TelaContasAReceber';
import { TelaRecebimentos } from './financeiro/TelaRecebimentos';
import { TelaCotacao } from './financeiro/TelaCotacao';
import { TelaCategoriasDoCaixa } from './financeiro/TelaCategoriasDoCaixa';
import { TelaConferenciaDiaria } from './conciliacoes/TelaConferenciaDiaria';
import { TelaConferenciaDoDinheiro } from './conciliacoes/TelaConferenciaDoDinheiro';
import { TelaConferencia } from './devolucoes/TelaConferencia';
import { TelaMaletas } from './maletas/TelaMaletas';
import { TelaAvisosDoConsignado } from './consignado/TelaAvisosDoConsignado';
import { TelaComissaoDoConsignado } from './consignado/TelaComissaoDoConsignado';
import { TelaClientesDoConsignado } from './consignado/TelaClientesDoConsignado';
import { TelaFechamentoDaMaleta } from './consignado/TelaFechamentoDaMaleta';
import {
  TelaNotasDoConsignado,
  type FiltroInicialDasNotas,
} from './consignado/TelaNotasDoConsignado';
import { TelaSemanasDosRepresentantes } from './consignado/TelaSemanasDosRepresentantes';
import { TelaMontarMaleta } from './maletas/TelaMontarMaleta';
import { TelaProdutos } from './produtos/TelaProdutos';
import { TelaDeRelatorio } from './relatorios/TelaDeRelatorio';
import { RELATORIOS } from '../nucleo/relatorios';
import { NOMES_DOS_RELATORIOS, type NomeDoRelatorio } from '../../shared/relatorios';
import { TelaUsuarios } from './usuarios/TelaUsuarios';
import { TelaVendedores } from './vendedores/TelaVendedores';
import { TEXTOS_SOLTOS as SOLTOS } from '../textos-soltos';

export interface EstruturaProps {
  ponte: PonteDoCorona;
  nome: string | null;
  /** Tipo de conta (ADMIN...), para o menu da conta. */
  perfil?: string | null;
  aoSair: () => void | Promise<void>;
}

function Conteudo({
  rota,
  ponte,
  nome,
  maletaParaAbrir,
  aoAbrirMaleta,
  acertoParaAbrir,
  aoAbrirAcerto,
  registrosParaAbrir,
  aoAbrirRegistros,
  notasParaAbrir,
  aoVerNotas,
  aoAbrirNota,
}: {
  rota: Rota;
  ponte: PonteDoCorona;
  nome: string | null;
  maletaParaAbrir: string | null;
  aoAbrirMaleta: (id: string) => void;
  acertoParaAbrir: string | null;
  aoAbrirAcerto: (id: string) => void;
  registrosParaAbrir: RegistrosParaAbrir | null;
  aoAbrirRegistros: (pedido: RegistrosParaAbrir) => void;
  notasParaAbrir: { filtro: FiltroInicialDasNotas | null; nota: string | null };
  aoVerNotas: (vendedorId: string, semanaId: string) => void;
  aoAbrirNota: (notaId: string) => void;
}) {
  switch (rota) {
    case 'inicio':
      return <TelaInicial ponte={ponte} nome={nome} />;
    case 'cadastros/produtos':
      return <TelaProdutos ponte={ponte} />;
    case 'estoque/posicao':
      return <ListaDoEstoque ponte={ponte} modo="posicao" />;
    case 'estoque/acabando':
      return <ListaDoEstoque ponte={ponte} modo="acabando" />;
    case 'estoque/entradas-e-saidas':
      return <ListaDeLancamentos ponte={ponte} />;
    case 'estoque/contagem':
      return <TelaContagem ponte={ponte} />;
    case 'estoque/receber-compra':
      return (
        <TelaReceberCompra
          ponte={ponte}
          aoVerLista={() => {
            window.location.hash = '/estoque/compras';
          }}
        />
      );
    case 'estoque/compras':
      return (
        <ListaDeCompras
          ponte={ponte}
          aoReceber={() => {
            window.location.hash = '/estoque/receber-compra';
          }}
        />
      );
    case 'maletas/lista':
      return <TelaMaletas ponte={ponte} abrirId={maletaParaAbrir} />;
    case 'maletas/montar':
      return <TelaMontarMaleta ponte={ponte} />;
    case 'maletas/fechamento':
      return <TelaFechamentoDaMaleta ponte={ponte} usuario={nome} />;
    case 'consignado/notas':
      return (
        <TelaNotasDoConsignado
          ponte={ponte}
          filtroInicial={notasParaAbrir.filtro}
          notaInicial={notasParaAbrir.nota}
        />
      );
    case 'consignado/semanas':
      return <TelaSemanasDosRepresentantes ponte={ponte} aoVerNotas={aoVerNotas} />;
    case 'consignado/clientes':
      return <TelaClientesDoConsignado ponte={ponte} aoAbrirNota={aoAbrirNota} />;
    case 'consignado/avisos':
      return <TelaAvisosDoConsignado ponte={ponte} />;
    case 'consignado/comissao':
      return <TelaComissaoDoConsignado ponte={ponte} />;
    case 'painel/semana':
      return (
        <TelaPainelSemanal
          ponte={ponte}
          usuario={nome}
          aoAbrirMaleta={aoAbrirMaleta}
          aoAbrirAcerto={aoAbrirAcerto}
          aoAbrirRegistros={aoAbrirRegistros}
        />
      );
    case 'acertos/lista':
      return <TelaAcertos ponte={ponte} abrirId={acertoParaAbrir} />;
    case 'acertos/pendencias':
      return <TelaPendencias ponte={ponte} />;
    case 'acertos/comissao':
      return <TelaComissao ponte={ponte} />;
    case 'financeiro/caixa':
      return <TelaCaixa ponte={ponte} />;
    case 'financeiro/categorias':
      return <TelaCategoriasDoCaixa ponte={ponte} />;
    case 'financeiro/contas-a-pagar':
      return <TelaContasAPagar ponte={ponte} />;
    case 'financeiro/contas-a-receber':
      return <TelaContasAReceber ponte={ponte} />;
    case 'financeiro/recebimentos':
      return <TelaRecebimentos ponte={ponte} />;
    case 'financeiro/cotacao':
      return <TelaCotacao ponte={ponte} />;
    case 'pessoas/vendedores':
      return <TelaVendedores ponte={ponte} aoAbrirMaleta={aoAbrirMaleta} />;
    case 'computadores/lista':
      return <TelaComputadores ponte={ponte} />;
    case 'computadores/envios':
      return <TelaEnviosComProblema ponte={ponte} />;
    case 'computadores/vendas':
      return <TelaVendasBloqueadas ponte={ponte} />;
    case 'computadores/clientes':
      return <TelaClientesAlterados ponte={ponte} />;
    case 'devolucoes/autorizar':
      return <TelaPedidosDeAutorizacao ponte={ponte} />;
    case 'devolucoes/revisar':
      return <TelaDevolucoes ponte={ponte} modo="revisar" />;
    case 'devolucoes/lista':
      return <TelaDevolucoes ponte={ponte} modo="todas" />;
    case 'devolucoes/trocas':
      return <TelaTrocas ponte={ponte} />;
    case 'devolucoes/creditos':
      return <TelaCreditos ponte={ponte} />;
    case 'devolucoes/garantia':
      return <TelaGarantia ponte={ponte} />;
    case 'relatorios/devolucao-conferencia':
      return <TelaConferencia ponte={ponte} />;
    case 'conciliacoes/dinheiro':
      return <TelaConferenciaDoDinheiro ponte={ponte} />;
    case 'conciliacoes/conferencia-diaria':
      return <TelaConferenciaDiaria ponte={ponte} />;
    case 'pessoas/usuarios':
      return <TelaUsuarios ponte={ponte} />;
    case 'cadastros/fornecedores':
      return <TelaDeCadastro ponte={ponte} cadastro="fornecedores" />;
    case 'cadastros/categorias':
      return <TelaDeCadastro ponte={ponte} cadastro="categorias" />;
    case 'cadastros/pracas':
      return <TelaDeCadastro ponte={ponte} cadastro="pracas" />;
    case 'cadastros/semanas':
      return <TelaDeCadastro ponte={ponte} cadastro="semanas" />;
    case 'cadastros/restricoes':
      return <TelaDeCadastro ponte={ponte} cadastro="restricoes" />;
    case 'pessoas/clientes':
      return <TelaDeCadastro ponte={ponte} cadastro="clientes" />;
    default: {
      const area = areaDaPagina(rota);
      if (area) {
        return (
          <TelaDeAreaDeRelatorios
            area={area}
            aoAbrir={(destino) => {
              window.location.hash = `/${destino}`;
            }}
          />
        );
      }
      if (rota.startsWith('relatorios/')) {
        const qual = rota.slice('relatorios/'.length) as NomeDoRelatorio;
        if (
          (NOMES_DOS_RELATORIOS as readonly string[]).includes(qual) &&
          !RELATORIOS[qual].soAbreDeUmaLinha
        ) {
          return (
            <TelaDeRelatorio
              ponte={ponte}
              relatorio={qual}
              usuario={nome}
              aoAbrirMaleta={aoAbrirMaleta}
              {...(registrosParaAbrir && registrosParaAbrir.relatorio === qual
                ? { filtrosIniciais: registrosParaAbrir.filtros }
                : {})}
            />
          );
        }
      }
      return <TelaEmBreve nome={rotuloDaRota(rota)} />;
    }
  }
}

/** Cabeçalho, menu lateral, a tela escolhida e a linha da cotação do dia no rodapé. */
export function Estrutura({ ponte, nome, perfil, aoSair }: EstruturaProps) {
  const [rotaPedida, irPara] = useRota();
  const { acertoDoVendedorVisivel } = useTelasDoGestao();
  // O acerto antigo da §7.4 está escondido: quem chega nele pelo endereço cai no início.
  const rota: Rota =
    !acertoDoVendedorVisivel && ehRotaDoAcertoAntigo(rotaPedida) ? 'inicio' : rotaPedida;
  const menu = useMemo(
    () =>
      menuDoGestao(acertoDoVendedorVisivel).map((grupo) => ({
        ...grupo,
        itens: grupo.itens.map((item) => {
          const icone = ICONE_DO_MENU[item.chave];
          return icone ? { ...item, icone: <Icone nome={icone} tamanho={20} /> } : item;
        }),
      })),
    [acertoDoVendedorVisivel],
  );
  // Notas do consignado pedidas pelas semanas ou pela ficha do cliente: valem só para a tela aberta.
  const [notasParaAbrir, setNotasParaAbrir] = useState<{
    filtro: FiltroInicialDasNotas | null;
    nota: string | null;
  }>({ filtro: null, nota: null });
  // Menu escolhido com alterações por salvar: pergunta antes de sair da tela.
  const [destino, setDestino] = useState<Rota | null>(null);
  // Maleta pedida por um relatório: a tela Maletas abre a ficha dela; ao sair da tela, esquece.
  const [maletaParaAbrir, setMaletaParaAbrir] = useState<string | null>(null);
  useEffect(() => {
    if (rota !== 'maletas/lista') setMaletaParaAbrir(null);
  }, [rota]);
  // Acerto e registros pedidos pelo painel da semana: valem só para a tela aberta, ao sair esquece.
  const [acertoParaAbrir, setAcertoParaAbrir] = useState<string | null>(null);
  const [registrosParaAbrir, setRegistrosParaAbrir] = useState<RegistrosParaAbrir | null>(null);
  useEffect(() => {
    if (rota !== 'acertos/lista') setAcertoParaAbrir(null);
    if (rota !== 'consignado/notas') setNotasParaAbrir({ filtro: null, nota: null });
    if (!rota.startsWith('relatorios/')) setRegistrosParaAbrir(null);
  }, [rota]);
  return (
    <div className="gestao-pagina">
      <CabecalhoDeMarca
        nomeDoApp={SOLTOS.entrada.nomeDoApp}
        acoes={<MenuDaConta nome={nome} perfil={perfil ?? null} aoSair={aoSair} />}
      />
      <div className="gestao-corpo">
        <MenuLateral
          grupos={menu}
          atual={areaDaRota(rota) ? rotaDaArea(areaDaRota(rota)!) : rota}
          rotulo={TEXTOS.menu.rotulo}
          aoEscolher={(chave) =>
            temAlteracoesNaoSalvas() ? setDestino(chave as Rota) : irPara(chave as Rota)
          }
        />
        <main className="gestao-conteudo">
          {/* A chave faz a tela começar do zero ao trocar de item: senhas e formulários não vazam. */}
          {areaDaRota(rota) ? (
            <div className="gestao-voltar-para-relatorios">
              <Botao onClick={() => irPara(rotaDaArea(areaDaRota(rota)!))}>
                {AREAS.voltar(rotuloDaArea(areaDaRota(rota)!))}
              </Botao>
            </div>
          ) : null}
          <Conteudo
            key={rota}
            rota={rota}
            ponte={ponte}
            nome={nome}
            maletaParaAbrir={maletaParaAbrir}
            aoAbrirMaleta={(id) => {
              setMaletaParaAbrir(id);
              irPara('maletas/lista');
            }}
            acertoParaAbrir={acertoParaAbrir}
            aoAbrirAcerto={(id) => {
              if (!acertoDoVendedorVisivel) return;
              setAcertoParaAbrir(id);
              irPara('acertos/lista');
            }}
            notasParaAbrir={notasParaAbrir}
            aoVerNotas={(vendedorId, semanaId) => {
              setNotasParaAbrir({ filtro: { vendedorId, semanaId }, nota: null });
              irPara('consignado/notas');
            }}
            aoAbrirNota={(notaId) => {
              setNotasParaAbrir({ filtro: null, nota: notaId });
              irPara('consignado/notas');
            }}
            registrosParaAbrir={registrosParaAbrir}
            aoAbrirRegistros={(pedido) => {
              setRegistrosParaAbrir(pedido);
              irPara(`relatorios/${pedido.relatorio}` as Rota);
            }}
          />
          <RodapeDaCotacao />
        </main>
      </div>
      {destino ? (
        <JanelaDeConfirmacao
          titulo={TEXTOS.vendedores.sair.titulo}
          rotuloConfirmar={TEXTOS.vendedores.sair.sair}
          rotuloCancelar={TEXTOS.vendedores.sair.continuar}
          perigosa
          aoCancelar={() => setDestino(null)}
          aoConfirmar={() => {
            irPara(destino);
            setDestino(null);
          }}
        >
          {TEXTOS.vendedores.sair.texto}
        </JanelaDeConfirmacao>
      ) : null}
    </div>
  );
}
