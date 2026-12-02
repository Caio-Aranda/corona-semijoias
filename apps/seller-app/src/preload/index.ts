import { contextBridge, ipcRenderer } from 'electron';
import {
  CANAIS,
  type AvisoDeAtualizacao,
  type AvisoDeSessao,
  limparEstadoDaSincronizacao,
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
  liberarComputador: () => ipcRenderer.invoke(CANAIS.liberarComputador),
  estouLogado: () => ipcRenderer.invoke(CANAIS.estouLogado),
  chamarApi: (pedido) => ipcRenderer.invoke(CANAIS.chamarApi, pedido),
  lerIdioma: () => ipcRenderer.invoke(CANAIS.idiomaLer),
  gravarIdioma: (idioma) => ipcRenderer.invoke(CANAIS.idiomaGravar, idioma),
  imprimirRelatorio: () => ipcRenderer.invoke(CANAIS.relatorioImprimir),
  salvarRelatorioEmPdf: (dados) => ipcRenderer.invoke(CANAIS.relatorioSalvarPdf, dados),
  prepararRelatorioNoWhatsapp: (dados) => ipcRenderer.invoke(CANAIS.relatorioWhatsapp, dados),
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
  aoMudarAAtualizacao: (ouvinte) => {
    // Só entrega o aviso já limpo (estado e versão), nunca o objeto do evento do Electron.
    const entregar = (aviso: AvisoDeAtualizacao): void => {
      switch (aviso.estado) {
        case 'pronta':
          ouvinte({ estado: 'pronta', versao: String(aviso.versao) });
          break;
        case 'baixando': {
          const n = Number(aviso.percentual);
          ouvinte({
            estado: 'baixando',
            percentual: Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 0,
          });
          break;
        }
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
  aoMudarASincronizacao: (ouvinte) => {
    // Só contadores, sim/não e datas chegam à tela; o resto do que vier é descartado.
    const entregar = (estado: unknown): void => {
      ouvinte(limparEstadoDaSincronizacao(estado));
    };
    const escuta = (_evento: unknown, estado: unknown): void => {
      entregar(estado);
    };
    ipcRenderer.on(CANAIS.sincronizacaoMudou, escuta);
    void (ipcRenderer.invoke(CANAIS.sincronizacaoEstado) as Promise<unknown>)
      .then(entregar)
      .catch(() => undefined);
    return () => {
      ipcRenderer.removeListener(CANAIS.sincronizacaoMudou, escuta);
    };
  },
};

contextBridge.exposeInMainWorld('corona', ponte);
