import { describe, expect, it } from 'vitest';
import { ERROS_ES, mensagemDoErro } from './erros-es';

/**
 * Recusas do servidor a um envio do vendedor que chegam com o programa em espanhol. O servidor só tem o texto em
 * português: sem frase própria aqui, a pessoa leria português na tela "Envios com problema".
 * Cada código abaixo é lançado pelos serviços que recebem o pedido, o acerto, o recibo, a venda e a troca do vendedor.
 */
const RECUSAS_DO_ENVIO_DO_VENDEDOR = [
  // Pedido ou recibo de um cliente que a dona apagou antes de o envio chegar.
  'CADASTRO_NAO_ENCONTRADO',
  // Pedido, acerto ou recibo de uma semana que o servidor não conhece.
  'SEMANA_NAO_ENCONTRADA',
  // Venda ou troca de uma maleta que o servidor não conhece.
  'REMESSA_NAO_ENCONTRADA',
];

describe('recusas do envio do vendedor em espanhol', () => {
  it.each(RECUSAS_DO_ENVIO_DO_VENDEDOR)('%s tem frase própria em espanhol', (codigo) => {
    const portugues = 'Não encontramos isto. Atualize a tela e tente de novo.';
    const texto = mensagemDoErro('es', codigo, portugues, 'x');
    expect(texto).not.toBe(portugues);
    expect(ERROS_ES[codigo]).toBe(texto);
  });
});
