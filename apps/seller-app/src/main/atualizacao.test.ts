import { PARTICAO_DO_ATUALIZADOR } from '@corona/conexao-segura';
import { NET_SESSION_NAME } from 'electron-updater/out/electronHttpExecutor';
import { expect, it } from 'vitest';
import { textosDoFechamento } from './textos-atualizacao';

it('a partição do certificado fixado é a mesma que o electron-updater usa para baixar', () => {
  expect(PARTICAO_DO_ATUALIZADOR).toBe(NET_SESSION_NAME);
});

it('a pergunta de fechar no meio do download, nos dois idiomas, com os botões combinados', () => {
  expect(textosDoFechamento('pt')).toEqual({
    mensagem: 'Há uma atualização sendo baixada. Esperar terminar?',
    esperar: 'Esperar',
    fecharAssimMesmo: 'Fechar assim mesmo',
  });
  expect(textosDoFechamento('es')).toEqual({
    mensagem: 'Se está descargando una actualización. ¿Esperar a que termine?',
    esperar: 'Esperar',
    fecharAssimMesmo: 'Cerrar igual',
  });
});

it('sem idioma escolhido vale o padrão do Corona Vendas (espanhol, de "usted")', () => {
  expect(textosDoFechamento(null)).toEqual(textosDoFechamento('es'));
  const es = Object.values(textosDoFechamento('es')).join(' ');
  expect(es).not.toMatch(/\b(vos|tenés|querés|esperá|cerrá|podés)\b/i);
});
