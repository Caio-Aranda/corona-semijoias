import { useCallback, useEffect, useState } from 'react';
import type { NomeDoIcone } from '@corona/ui';
import { TEXTOS } from '../textos';
import { ehRelatorioDoAcertoAntigo } from './areas-de-relatorios';
import { TEXTOS_DE_ACERTOS } from '../textos-acertos';
import { TEXTOS_DE_COMPRAS } from '../textos-compras';
import { TEXTOS_DE_CONSIGNADO } from '../textos-consignado';
import { TEXTOS_DE_DEVOLUCOES } from '../textos-devolucoes';
import { TEXTOS_DE_ESTOQUE } from '../textos-estoque';
import { TEXTOS_DE_FINANCEIRO } from '../textos-financeiro';
import { TEXTOS_DE_MALETAS } from '../textos-maletas';
import { TEXTOS_DE_SINCRONIZACAO } from '../textos-sincronizacao';
import { TEXTOS_DE_AREAS_DE_RELATORIOS } from '../textos-areas-de-relatorios';
import { CHAVES_DAS_AREAS, rotaDaArea, rotuloDaArea } from './areas-de-relatorios';
import { TEXTOS_DO_PAINEL } from '../textos-painel';

/** As telas do menu. A chave aparece na barra de endereço (#/pessoas/usuarios), nunca na tela. */
export const ROTAS = [
  'inicio',
  'cadastros/produtos',
  'cadastros/fornecedores',
  'cadastros/categorias',
  'cadastros/pracas',
  'cadastros/semanas',
  'cadastros/restricoes',
  'estoque/posicao',
  'estoque/entradas-e-saidas',
  'estoque/acabando',
  'estoque/contagem',
  'estoque/receber-compra',
  'estoque/compras',
  'maletas/lista',
  'maletas/montar',
  'maletas/fechamento',
  'consignado/notas',
  'consignado/semanas',
  'consignado/clientes',
  'consignado/avisos',
  'consignado/comissao',
  'pessoas/vendedores',
  'pessoas/clientes',
  'pessoas/usuarios',
  'computadores/lista',
  'computadores/envios',
  'computadores/vendas',
  'computadores/clientes',
  'devolucoes/autorizar',
  'devolucoes/revisar',
  'devolucoes/lista',
  'devolucoes/trocas',
  'devolucoes/creditos',
  'devolucoes/garantia',
  'relatorios/vendedores',
  'relatorios/clientes',
  'relatorios/fornecedores',
  'relatorios/produtos',
  'relatorios/sem-foto',
  'relatorios/sem-codigo-de-barras',
  'relatorios/codigos-em-conflito',
  'relatorios/aniversariantes',
  'relatorios/alteracoes-de-produtos',
  'relatorios/resultado-das-importacoes',
  'relatorios/estoque-posicao',
  'relatorios/estoque-movimentos',
  'relatorios/estoque-minimo',
  'relatorios/estoque-parados',
  'relatorios/estoque-contagens',
  'relatorios/estoque-conferencia',
  'relatorios/compras-por-compra',
  'relatorios/compras-por-fornecedor',
  'relatorios/compras-custos',
  'relatorios/maleta-remessas',
  'relatorios/maleta-saldo',
  'relatorios/maleta-mercadoria',
  'relatorios/maleta-em-aberto',
  'relatorios/maleta-reposicoes',
  'relatorios/devolucao-por-motivo',
  'relatorios/devolucao-por-vendedor',
  'relatorios/devolucao-defeitos',
  'relatorios/devolucao-trocas',
  'relatorios/devolucao-creditos',
  'relatorios/devolucao-reembolsos',
  'relatorios/devolucao-autorizacoes',
  'relatorios/devolucao-conferencia',
  'relatorios/financeiro-acertos',
  'relatorios/financeiro-pendencias',
  'relatorios/financeiro-esperado-contado',
  'relatorios/financeiro-comissoes',
  'relatorios/financeiro-a-receber',
  'relatorios/financeiro-a-pagar',
  'relatorios/financeiro-inadimplencia',
  'relatorios/financeiro-caixa',
  'relatorios/financeiro-recebimentos',
  'relatorios/financeiro-resultado',
  'relatorios/financeiro-resultado-registros',
  'relatorios/financeiro-lucro-produto',
  'relatorios/financeiro-lucro-vendedor',
  'relatorios/vendas-lista',
  'relatorios/vendas-canceladas',
  'relatorios/vendas-por-vendedor',
  'relatorios/vendas-por-praca',
  'relatorios/vendas-por-cliente',
  'relatorios/vendas-por-produto',
  'relatorios/vendas-por-categoria',
  'relatorios/vendas-por-periodo',
  'relatorios/vendas-ranking-vendedores',
  'relatorios/vendas-ranking-pecas',
  'relatorios/vendas-ticket-medio',
  'relatorios/vendas-curva-abc',
  'relatorios/controle-auditoria',
  'relatorios/controle-computadores',
  'relatorios/controle-acessos',
  'acertos/lista',
  'acertos/pendencias',
  'acertos/comissao',
  'financeiro/caixa',
  'financeiro/categorias',
  'financeiro/contas-a-pagar',
  'financeiro/contas-a-receber',
  'financeiro/recebimentos',
  'financeiro/cotacao',
  'conciliacoes/dinheiro',
  'conciliacoes/conferencia-diaria',
  'painel/semana',
  'areas/cadastros',
  'areas/estoque',
  'areas/compras',
  'areas/maletas',
  'areas/devolucoes',
  'areas/vendas',
  'areas/financeiro',
  'areas/controle',
  'areas/conferencias',
] as const;
export type Rota = (typeof ROTAS)[number];

/**
 * O menu, na ordem de uso da dona (issue #394): Início e Painel da semana, Maletas, Cadastros e Relatórios, depois o resto
 * pela frequência provável. Os itens de cada grupo ficam na ordem de sempre; os grupos ficam sempre abertos.
 */
export const MENU = [
  {
    itens: [
      { chave: 'inicio', rotulo: TEXTOS.menu.inicio },
      { chave: 'painel/semana', rotulo: TEXTOS_DO_PAINEL.menu },
    ],
  },
  {
    titulo: TEXTOS_DE_MALETAS.menu.grupo,
    itens: [
      { chave: 'maletas/lista', rotulo: TEXTOS_DE_MALETAS.menu.lista },
      { chave: 'maletas/montar', rotulo: TEXTOS_DE_MALETAS.menu.montar },
      { chave: 'maletas/fechamento', rotulo: TEXTOS_DE_CONSIGNADO.menu.fechamento },
    ],
  },
  {
    titulo: TEXTOS.menu.cadastros,
    itens: [
      { chave: 'cadastros/produtos', rotulo: TEXTOS.menu.produtos },
      { chave: 'cadastros/fornecedores', rotulo: TEXTOS.menu.fornecedores },
      { chave: 'cadastros/categorias', rotulo: TEXTOS.menu.categorias },
      { chave: 'cadastros/pracas', rotulo: TEXTOS.menu.pracas },
      { chave: 'cadastros/semanas', rotulo: TEXTOS.menu.semanas },
      { chave: 'cadastros/restricoes', rotulo: TEXTOS.menu.restricoes },
    ],
  },
  {
    titulo: TEXTOS_DE_AREAS_DE_RELATORIOS.grupoDoMenu,
    itens: CHAVES_DAS_AREAS.map((chave) => ({
      chave: rotaDaArea(chave),
      rotulo: rotuloDaArea(chave),
    })),
  },
  {
    titulo: TEXTOS_DE_CONSIGNADO.menu.grupo,
    itens: [
      { chave: 'consignado/notas', rotulo: TEXTOS_DE_CONSIGNADO.menu.notas },
      { chave: 'consignado/semanas', rotulo: TEXTOS_DE_CONSIGNADO.menu.semanas },
      { chave: 'consignado/clientes', rotulo: TEXTOS_DE_CONSIGNADO.menu.clientes },
      { chave: 'consignado/avisos', rotulo: TEXTOS_DE_CONSIGNADO.menu.avisos },
      { chave: 'consignado/comissao', rotulo: TEXTOS_DE_CONSIGNADO.menu.comissao },
    ],
  },
  {
    titulo: TEXTOS.menu.pessoas,
    itens: [
      { chave: 'pessoas/vendedores', rotulo: TEXTOS.menu.vendedores },
      { chave: 'pessoas/clientes', rotulo: TEXTOS.menu.clientes },
      { chave: 'pessoas/usuarios', rotulo: TEXTOS.menu.usuarios },
    ],
  },
  {
    titulo: TEXTOS_DE_COMPRAS.menu.grupo,
    itens: [
      { chave: 'estoque/posicao', rotulo: TEXTOS_DE_ESTOQUE.menu.estoque },
      { chave: 'estoque/entradas-e-saidas', rotulo: TEXTOS_DE_ESTOQUE.menu.entradasESaidas },
      { chave: 'estoque/acabando', rotulo: TEXTOS_DE_ESTOQUE.menu.acabando },
      { chave: 'estoque/contagem', rotulo: TEXTOS_DE_ESTOQUE.menu.contagem },
      { chave: 'estoque/receber-compra', rotulo: TEXTOS_DE_COMPRAS.menu.receber },
      { chave: 'estoque/compras', rotulo: TEXTOS_DE_COMPRAS.menu.compras },
    ],
  },
  {
    titulo: TEXTOS_DE_FINANCEIRO.menu.grupo,
    itens: [
      { chave: 'financeiro/caixa', rotulo: TEXTOS_DE_FINANCEIRO.menu.caixa },
      { chave: 'financeiro/categorias', rotulo: TEXTOS_DE_FINANCEIRO.menu.categorias },
      { chave: 'financeiro/contas-a-pagar', rotulo: TEXTOS_DE_FINANCEIRO.menu.contasAPagar },
      { chave: 'financeiro/contas-a-receber', rotulo: TEXTOS_DE_FINANCEIRO.menu.contasAReceber },
      { chave: 'financeiro/recebimentos', rotulo: TEXTOS_DE_FINANCEIRO.menu.recebimentos },
      { chave: 'financeiro/cotacao', rotulo: TEXTOS_DE_FINANCEIRO.menu.cotacao },
    ],
  },
  {
    titulo: TEXTOS_DE_SINCRONIZACAO.menu.grupo,
    itens: [
      { chave: 'computadores/lista', rotulo: TEXTOS_DE_SINCRONIZACAO.menu.computadores },
      { chave: 'computadores/envios', rotulo: TEXTOS_DE_SINCRONIZACAO.menu.envios },
      { chave: 'computadores/vendas', rotulo: TEXTOS_DE_SINCRONIZACAO.menu.vendas },
      { chave: 'computadores/clientes', rotulo: TEXTOS_DE_SINCRONIZACAO.menu.clientes },
    ],
  },
  {
    titulo: TEXTOS_DE_ACERTOS.menu.grupo,
    itens: [
      { chave: 'acertos/lista', rotulo: TEXTOS_DE_ACERTOS.menu.acertos },
      { chave: 'acertos/pendencias', rotulo: TEXTOS_DE_ACERTOS.menu.pendencias },
      { chave: 'acertos/comissao', rotulo: TEXTOS_DE_ACERTOS.menu.comissao },
    ],
  },
  {
    titulo: TEXTOS_DE_DEVOLUCOES.menu.grupo,
    itens: [
      { chave: 'devolucoes/autorizar', rotulo: TEXTOS_DE_DEVOLUCOES.menu.autorizar },
      { chave: 'devolucoes/revisar', rotulo: TEXTOS_DE_DEVOLUCOES.menu.revisar },
      { chave: 'devolucoes/lista', rotulo: TEXTOS_DE_DEVOLUCOES.menu.devolucoes },
      { chave: 'devolucoes/trocas', rotulo: TEXTOS_DE_DEVOLUCOES.menu.trocas },
      { chave: 'devolucoes/creditos', rotulo: TEXTOS_DE_DEVOLUCOES.menu.creditos },
      { chave: 'devolucoes/garantia', rotulo: TEXTOS_DE_DEVOLUCOES.menu.garantia },
    ],
  },
];

/** O desenho pequeno de cada item do menu (só enfeite: o nome do item já diz tudo). */
export const ICONE_DO_MENU: Readonly<Record<string, NomeDoIcone>> = {
  inicio: 'casa',
  'painel/semana': 'grafico',
  'maletas/lista': 'maleta',
  'maletas/montar': 'montar',
  'maletas/fechamento': 'cadeado',
  'cadastros/produtos': 'etiqueta',
  'cadastros/fornecedores': 'caminhao',
  'cadastros/categorias': 'pasta',
  'cadastros/pracas': 'local',
  'cadastros/semanas': 'calendario',
  'cadastros/restricoes': 'proibido',
  'areas/cadastros': 'adicionar',
  'areas/estoque': 'estoque',
  'areas/compras': 'carrinho',
  'areas/maletas': 'maleta',
  'areas/devolucoes': 'devolver',
  'areas/vendas': 'grafico',
  'areas/financeiro': 'dinheiro',
  'areas/controle': 'lista',
  'areas/conferencias': 'conferido',
  'consignado/notas': 'documento',
  'consignado/semanas': 'calendario',
  'consignado/clientes': 'pessoas',
  'consignado/avisos': 'sino',
  'consignado/comissao': 'porcento',
  'pessoas/vendedores': 'pessoas',
  'pessoas/clientes': 'pessoas',
  'pessoas/usuarios': 'pessoa',
  'estoque/posicao': 'estoque',
  'estoque/entradas-e-saidas': 'entradasESaidas',
  'estoque/acabando': 'alerta',
  'estoque/contagem': 'contagem',
  'estoque/receber-compra': 'receber',
  'estoque/compras': 'carrinho',
  'financeiro/caixa': 'dinheiro',
  'financeiro/categorias': 'pasta',
  'financeiro/contas-a-pagar': 'pagar',
  'financeiro/contas-a-receber': 'aReceber',
  'financeiro/recebimentos': 'conferido',
  'financeiro/cotacao': 'cambio',
  'computadores/lista': 'computador',
  'computadores/envios': 'enviar',
  'computadores/vendas': 'proibido',
  'computadores/clientes': 'pessoas',
  'acertos/lista': 'conferido',
  'acertos/pendencias': 'alerta',
  'acertos/comissao': 'porcento',
  'devolucoes/autorizar': 'conferido',
  'devolucoes/revisar': 'lupa',
  'devolucoes/lista': 'devolver',
  'devolucoes/trocas': 'cambio',
  'devolucoes/creditos': 'cartao',
  'devolucoes/garantia': 'escudo',
};

/** As rotas do acerto antigo da §7.4 (ADR-0016, item 15): ficam escondidas enquanto o servidor não mandar mostrar. */
export function ehRotaDoAcertoAntigo(rota: Rota): boolean {
  return rota.startsWith('acertos/') || ehRelatorioDoAcertoAntigo(rota);
}

/**
 * O menu sem o fluxo antigo, quando ele está escondido (nada é apagado: só deixa de aparecer, e as rotas continuam). Mesma
 * configuração do acerto antigo: some também o grupo "Devoluções e créditos" e "Vendas de computador bloqueado", que eram da
 * venda ao consumidor que saiu do aplicativo do representante.
 */
export function menuDoGestao(acertoVisivel: boolean): typeof MENU {
  if (acertoVisivel) return MENU;
  return MENU.filter(
    (grupo) =>
      !('titulo' in grupo && grupo.titulo === TEXTOS_DE_ACERTOS.menu.grupo) &&
      !('titulo' in grupo && grupo.titulo === TEXTOS_DE_DEVOLUCOES.menu.grupo),
  ).map((grupo) => ({
    ...grupo,
    itens: grupo.itens.filter((i) => i.chave !== 'computadores/vendas'),
  }));
}

/** Nome do item na tela, para "Em breve" e títulos. */
export function rotuloDaRota(rota: Rota): string {
  for (const grupo of MENU) {
    const item = grupo.itens.find((i) => i.chave === rota);
    if (item) return item.rotulo;
  }
  return TEXTOS.menu.inicio;
}

/** Lê a rota do endereço; o que não existe cai no início. */
export function lerRota(hash: string): Rota {
  const chave = hash.replace(/^#\/?/, '');
  return (ROTAS as readonly string[]).includes(chave) ? (chave as Rota) : 'inicio';
}

/** Rota atual pelo endereço da janela (#/...). Voltar e avançar do teclado funcionam. */
export function useRota(): [Rota, (rota: Rota) => void] {
  const [rota, setRota] = useState<Rota>(() => lerRota(window.location.hash));
  useEffect(() => {
    const aoMudar = () => setRota(lerRota(window.location.hash));
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);
  const irPara = useCallback((nova: Rota) => {
    window.location.hash = `/${nova}`;
    setRota(nova);
  }, []);
  return [rota, irPara];
}
