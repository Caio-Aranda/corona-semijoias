/**
 * Textos da pergunta que o processo principal faz ao fechar o programa no meio do download de uma atualização
 * (issue 367). Nascem aqui, e não no servidor nem na tela, porque a janela já pode estar fechando.
 * O idioma é o do computador (o mesmo que a pessoa escolheu na tela); espanhol com tratamiento de "usted".
 */
export interface TextosDoFechamento {
  mensagem: string;
  esperar: string;
  fecharAssimMesmo: string;
}

const PT: TextosDoFechamento = {
  mensagem: 'Há uma atualização sendo baixada. Esperar terminar?',
  esperar: 'Esperar',
  fecharAssimMesmo: 'Fechar assim mesmo',
};

const ES: TextosDoFechamento = {
  mensagem: 'Se está descargando una actualización. ¿Esperar a que termine?',
  esperar: 'Esperar',
  fecharAssimMesmo: 'Cerrar igual',
};

export function textosDoFechamento(idioma: 'es' | 'pt'): TextosDoFechamento {
  return idioma === 'pt' ? PT : ES;
}
