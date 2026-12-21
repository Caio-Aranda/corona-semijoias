import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import {
  CANAIS,
  LIMITE_DA_FOLHA,
  LIMITE_DO_TEXTO_COPIADO,
  type ResultadoDaImpressao,
} from '../shared/ponte';
import { validarChamada, validarEntrada, validarNovaSenha } from '../shared/validacao';
import type { ServicoDeAtualizacao } from '@corona/conexao-segura';
import type { ServicoDeSessao } from './servico-de-sessao';

/**
 * Liga os canais da ponte ao serviço. Cada canal confere quem chamou (só a janela do próprio
 * aplicativo) e o formato do que chegou; o que não bate com o formato é recusado, sem detalhes.
 */
export function registrarPonte(
  servico: ServicoDeSessao,
  remetenteConfiavel: (e: IpcMainInvokeEvent) => boolean,
): void {
  const protegido =
    <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    (e: IpcMainInvokeEvent, ...args: A): Promise<R> => {
      if (!remetenteConfiavel(e)) return Promise.reject(new Error('Chamada recusada.'));
      return fn(...args);
    };

  ipcMain.handle(
    CANAIS.entrar,
    protegido(async (dados: unknown) => {
      const v = validarEntrada(dados);
      if (!v) return { tipo: 'erro-inesperado' as const };
      return servico.entrar(v.usuario, v.senha);
    }),
  );
  ipcMain.handle(
    CANAIS.trocarSenha,
    protegido(async (dados: unknown) => {
      const v = validarNovaSenha(dados);
      if (!v) return { tipo: 'erro-inesperado' as const };
      return servico.trocarSenha(v.senhaNova);
    }),
  );
  ipcMain.handle(
    CANAIS.sair,
    protegido(async () => {
      await servico.sair();
    }),
  );
  ipcMain.handle(
    CANAIS.estouLogado,
    protegido(() => servico.estouLogado()),
  );
  ipcMain.handle(
    CANAIS.chamarApi,
    protegido(async (pedido: unknown) => {
      const v = validarChamada(pedido);
      if (!v) return { ok: false as const, motivo: 'erro' as const };
      return servico.chamarApi(v.operacao, v.parametros);
    }),
  );
}

/**
 * Canais da atualização automática: o estado (só leitura) e "Atualizar agora". A tela não manda dado nenhum ao
 * atualizador; o pedido de instalar não leva argumento, e o serviço só obedece com a versão já baixada.
 */
export function registrarAtualizacao(
  servico: ServicoDeAtualizacao,
  remetenteConfiavel: (e: IpcMainInvokeEvent) => boolean,
  fecharPrograma: () => void = () => undefined,
): void {
  // A seta da tela de atualização: fecha tudo (com download em andamento, a guarda do download pergunta antes).
  ipcMain.handle(CANAIS.fecharPrograma, (e: IpcMainInvokeEvent) => {
    if (!remetenteConfiavel(e)) return Promise.reject(new Error('Chamada recusada.'));
    fecharPrograma();
    return Promise.resolve();
  });
  ipcMain.handle(CANAIS.atualizacaoEstado, (e: IpcMainInvokeEvent) => {
    if (!remetenteConfiavel(e)) return Promise.reject(new Error('Chamada recusada.'));
    return Promise.resolve(servico.estado());
  });
  ipcMain.handle(CANAIS.atualizacaoInstalar, (e: IpcMainInvokeEvent) => {
    if (!remetenteConfiavel(e)) return Promise.reject(new Error('Chamada recusada.'));
    return servico.instalarAgora();
  });
}

/**
 * Canal de copiar: só escreve na área de transferência (nunca lê), só texto e com tamanho limitado.
 * É o caminho da tela, porque a permissão do Chromium continua negada.
 */
export function registrarCopia(
  escrever: (texto: string) => Promise<void>,
  remetenteConfiavel: (e: IpcMainInvokeEvent) => boolean,
): void {
  ipcMain.handle(CANAIS.copiarTexto, async (e: IpcMainInvokeEvent, texto: unknown) => {
    if (!remetenteConfiavel(e)) throw new Error('Chamada recusada.');
    if (typeof texto !== 'string' || texto === '' || texto.length > LIMITE_DO_TEXTO_COPIADO) {
      return false;
    }
    try {
      await escrever(texto);
      return true;
    } catch {
      return false;
    }
  });
}

/**
 * Canal da impressão (issue 406): a tela manda a folha pronta (HTML); o processo principal abre a
 * janela de impressão do Windows. O que não for uma folha HTML de tamanho razoável é recusado.
 */
export function registrarImpressao(
  imprimir: (html: string) => Promise<ResultadoDaImpressao>,
  remetenteConfiavel: (e: IpcMainInvokeEvent) => boolean,
): void {
  ipcMain.handle(
    CANAIS.imprimirFolha,
    async (e: IpcMainInvokeEvent, html: unknown): Promise<ResultadoDaImpressao> => {
      if (!remetenteConfiavel(e)) throw new Error('Chamada recusada.');
      if (
        typeof html !== 'string' ||
        html.length > LIMITE_DA_FOLHA ||
        !html.startsWith('<!DOCTYPE html>')
      ) {
        return 'erro';
      }
      try {
        return await imprimir(html);
      } catch {
        return 'erro';
      }
    },
  );
}
