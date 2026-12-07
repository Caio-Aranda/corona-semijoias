import { textosVivos } from './idioma/idioma';
import { ES_TEXTOS_DA_INICIAL } from './idioma/es/inicial';
/** Textos da tela inicial da dona: linguagem da loja, sem termo técnico. */
export const PT_TEXTOS_DA_INICIAL = {
  saudacao: (nome: string | null) => (nome ? `Olá, ${nome}.` : 'Olá.'),
  oQueFazer: 'O que você quer fazer?',
  atalhos: {
    painel: { nome: 'Painel da semana', ajuda: 'ver o que foi enviado, devolvido e vendido' },
    montar: { nome: 'Montar maleta', ajuda: 'separar as peças para o representante' },
    receber: { nome: 'Receber compra', ajuda: 'dar entrada nas peças que chegaram' },
    acerto: { nome: 'Fazer acerto', ajuda: 'fechar as contas com o representante' },
    cadastrar: { nome: 'Cadastrar produto', ajuda: 'incluir uma peça nova, com foto e código' },
    relatorios: { nome: 'Relatórios', ajuda: 'ver os números da loja' },
  },
  cotacao: {
    rotulo: 'Cotação do dia',
    dolar: '1 US$ =',
    guarani: 'R$ 1 =',
    semCotacao: 'Sem cotação do dia',
    mudar: 'Mudar a cotação',
  },
  resumo: {
    titulo: 'Resumo da semana',
    vendido: 'Vendido na semana',
    maletas: 'Maletas da semana',
    acertos: 'Acertos da semana',
    avisos: 'Avisos para ver',
    semSemana: 'Esta semana ainda não está cadastrada. Cadastre a semana para ver os números dela.',
  },
  tranquilo: 'Não há nada esperando por você agora.',
};

export const TEXTOS_DA_INICIAL = textosVivos('inicial', PT_TEXTOS_DA_INICIAL, ES_TEXTOS_DA_INICIAL);
