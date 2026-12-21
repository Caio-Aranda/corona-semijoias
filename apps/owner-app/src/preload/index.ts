import { contextBridge, ipcRenderer } from 'electron';
import {
  CANAIS,
  type AvisoDeAtualizacao,
  type AvisoDeSessao,
  type PonteDoCorona,
} from '../shared/ponte';

/**
 * A ponte: pequena e fixa. A tela só recebe resultados; nenhum token passa por aqui.
 * O ouvinte da tela nunca recebe o objeto do evento do Electron, só o aviso já limpo.
 */
const ponte: PonteDoCorona = {
  entrar: (dados) => ipcRenderer.invoke(CANAIS.entrar, dados),
  trocarSenha: (dados) => ipcRenderer.invoke(CANAIS.trocarSenha, dados),
  sair: () => ipcRenderer.invoke(CANAIS.sair),
  estouLogado: () => ipcRenderer.invoke(CANAIS.estouLogado),
  chamarApi: (pedido) => ipcRenderer.invoke(CANAIS.chamarApi, pedido),
  aoMudarASessao: (ouvinte) => {
    const escuta = (_evento: unknown, aviso: AvisoDeSessao): void => {
      ouvinte({
        estado: aviso.estado,
        ...(aviso.mensagem ? { mensagem: aviso.mensagem } : {}),
      });
    };
    ipcRenderer.on(CANAIS.sessaoMudou, escuta);
    return () => {
      ipcRenderer.removeListener(CANAIS.sessaoMudou, escuta);
    };
  },
  lerIdioma: () => String(ipcRenderer.sendSync(CANAIS.idiomaLer)),
  guardarIdioma: (idioma) => {
    ipcRenderer.send(CANAIS.idiomaGuardar, idioma);
  },
  copiarTexto: (texto) => ipcRenderer.invoke(CANAIS.copiarTexto, texto),
  imprimirFolha: (html) => ipcRenderer.invoke(CANAIS.imprimirFolha, html),
  aoMudarAAtualizacao: (ouvinte) => {
    // Só entrega o aviso já limpo (estado e versão), nunca o objeto do evento do Electron.
    const entregar = (aviso: AvisoDeAtualizacao): void => {
      switch (aviso.estado) {
        case 'pronta':
          ouvinte(
            aviso.obrigatoria === true
              ? { estado: 'pronta', versao: String(aviso.versao), obrigatoria: true }
              : { estado: 'pronta', versao: String(aviso.versao) },
          );
          break;
        case 'baixando': {
          const n = Number(aviso.percentual);
          const percentual = Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 0;
          ouvinte(
            aviso.obrigatoria === true
              ? { estado: 'baixando', percentual, obrigatoria: true }
              : { estado: 'baixando', percentual },
          );
          break;
        }
        case 'procurando':
          ouvinte({ estado: 'procurando' });
          break;
        case 'erro':
          ouvinte({ estado: 'erro' });
          break;
        default:
          ouvinte({ estado: 'nenhuma' });
      }
    };
    const escuta = (_evento: unknown, aviso: AvisoDeAtualizacao): void => {
      entregar(aviso);
    };
    ipcRenderer.on(CANAIS.atualizacaoMudou, escuta);
    // Quem abriu a tela depois de a versão baixar também precisa saber.
    void (ipcRenderer.invoke(CANAIS.atualizacaoEstado) as Promise<AvisoDeAtualizacao>)
      .then(entregar)
      .catch(() => undefined);
    return () => {
      ipcRenderer.removeListener(CANAIS.atualizacaoMudou, escuta);
    };
  },
  instalarAtualizacao: async () => {
    await ipcRenderer.invoke(CANAIS.atualizacaoInstalar);
  },
  fecharPrograma: async () => {
    await ipcRenderer.invoke(CANAIS.fecharPrograma);
  },
};

contextBridge.exposeInMainWorld('corona', ponte);
