import {
  criarRegistroEmArquivo,
  GuardaDoDownload,
  instalarCertificadoFixado,
  PARTICAO_DO_ATUALIZADOR,
  ServicoDeAtualizacao,
} from '@corona/conexao-segura';
import {
  app,
  BrowserWindow,
  dialog,
  net,
  safeStorage,
  session,
  shell,
  type WebContents,
} from 'electron';
import electronUpdater from 'electron-updater';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  CANAIS,
  type AvisoDeAtualizacao,
  type AvisoDeSessao,
  type EstadoDaSincronizacao,
} from '../shared/ponte';
import {
  enderecoDaApi,
  exigirImpressoesFora,
  impressoesDoServidor,
  versaoDoApp,
} from './configuracao';
import {
  registrarAtualizacao,
  registrarIdioma,
  registrarPonte,
  registrarRelatorios,
  registrarSincronizacao,
} from './ipc';
import { montarCoronaVendas } from './montagem';
import {
  comoTerminou,
  nomeDaPastaDosRelatorios,
  SaidaDosRelatorios,
  type FimDaImpressao,
} from './saida-dos-relatorios';
import { lerIdiomaGuardado } from './idioma-guardado';
import { enderecoDoApp } from './seguranca';
import { textosDoFechamento } from './textos-atualizacao';
import { PreparoDaAtualizacao, prepararAntesDeInstalar } from './sync/preparo-da-atualizacao';
import type { Cofre, Relogio } from './tipos';

const NOME_DO_APP = 'Corona Vendas';
const enderecoDeDesenvolvimento = process.env['ELECTRON_RENDERER_URL'];
/** A única tela empacotada: a janela só carrega e só aceita chamadas deste arquivo (auditoria B1). */
const arquivoDoApp = join(__dirname, '../renderer/index.html');

app.setName(NOME_DO_APP);

let janela: BrowserWindow | null = null;
/** Segura o fechamento do programa enquanto uma atualização está sendo baixada (issue 367). */
let guardaDoDownload: GuardaDoDownload | null = null;

const cofre: Cofre = {
  disponivel: () => safeStorage.isAsyncEncryptionAvailable(),
  cifrar: async (texto) => new Uint8Array(await safeStorage.encryptStringAsync(texto)),
  // Ao renovar, o token é gravado de novo, então "shouldReEncrypt" já fica atendido.
  decifrar: async (dados) => (await safeStorage.decryptStringAsync(Buffer.from(dados))).result,
};

const relogio: Relogio = {
  agora: () => Date.now(),
  agendar(ms, fn) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
};

function avisarATela(aviso: AvisoDeSessao): void {
  if (janela && !janela.isDestroyed()) janela.webContents.send(CANAIS.sessaoMudou, aviso);
}

function avisarSincronizacao(estado: EstadoDaSincronizacao): void {
  if (janela && !janela.isDestroyed()) janela.webContents.send(CANAIS.sincronizacaoMudou, estado);
}

/** `net.isOnline()` é só uma dica (ADR-0013, item 19): quando passa a dizer "sim", o motor confere pela rota de saúde. */
function vigiarAInternet(aoVoltar: () => void): () => void {
  let antes = net.isOnline();
  const id = setInterval(() => {
    const agora = net.isOnline();
    if (agora && !antes) aoVoltar();
    antes = agora;
  }, 5_000);
  return () => clearInterval(id);
}

function avisarAtualizacao(aviso: AvisoDeAtualizacao): void {
  if (janela && !janela.isDestroyed()) janela.webContents.send(CANAIS.atualizacaoMudou, aviso);
}

/** A janela só carrega a tela do próprio aplicativo e não abre nada além dela. */
function travarNavegacao(conteudo: WebContents): void {
  conteudo.setWindowOpenHandler(() => ({ action: 'deny' }));
  conteudo.on('will-navigate', (evento, url) => {
    if (!enderecoDoApp(url, enderecoDeDesenvolvimento, arquivoDoApp)) evento.preventDefault();
  });
  conteudo.on('will-attach-webview', (evento) => evento.preventDefault());
}

function criarJanela(): void {
  janela = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: NOME_DO_APP,
    backgroundColor: '#FAF7F2',
    // Instalado, o Windows usa o ícone do .exe; no modo de desenvolvimento, o PNG da pasta build.
    ...(app.isPackaged ? {} : { icon: join(app.getAppPath(), 'build', 'icon.png') }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      allowRunningInsecureContent: false,
      spellcheck: false,
    },
  });
  travarNavegacao(janela.webContents);
  janela.once('ready-to-show', () => janela?.show());
  // Fechar a janela no meio do download pergunta antes; "Fechar assim mesmo" fecha de verdade.
  janela.on('close', (evento) => guardaDoDownload?.aoFechar(evento, () => janela?.close()));
  janela.on('closed', () => {
    janela = null;
  });

  if (enderecoDeDesenvolvimento) void janela.loadURL(enderecoDeDesenvolvimento);
  else void janela.loadFile(arquivoDoApp);
}

async function iniciar(): Promise<void> {
  // Nenhuma permissão do navegador é concedida (microfone, localização...), EXCETO a câmera (só imagem, nunca som) para a
  // foto do cliente e do documento no cadastro (tarefa 9.2; §23.5).
  session.defaultSession.setPermissionRequestHandler(
    (_conteudo, permissao, responder, detalhes) => {
      const tipos = (detalhes as { mediaTypes?: readonly string[] }).mediaTypes ?? [];
      responder(permissao === 'media' && tipos.length > 0 && tipos.every((t) => t === 'video'));
    },
  );
  session.defaultSession.setPermissionCheckHandler((_conteudo, permissao, _origem, detalhes) => {
    return permissao === 'media' && (detalhes as { mediaType?: string }).mediaType === 'video';
  });

  // Servidor sem domínio: o HTTPS usa um certificado autoassinado e o app só confia na chave dele (ADR-0009).
  // Sem impressão digital, fora deste computador, o app não conecta. A verificação nunca é desligada.
  const enderecoDoServidor = enderecoDaApi(import.meta.env.MAIN_VITE_CORONA_API_URL);
  const impressoes = impressoesDoServidor(import.meta.env.MAIN_VITE_CORONA_API_PINS);
  exigirImpressoesFora(enderecoDoServidor, impressoes);
  if (impressoes.length > 0) {
    const servidor = { endereco: enderecoDoServidor, impressoes };
    instalarCertificadoFixado(session.defaultSession, servidor);
    // A atualização automática baixa por outra sessão do Chromium; a mesma regra vale nela.
    instalarCertificadoFixado(
      session.fromPartition(PARTICAO_DO_ATUALIZADOR, { cache: false }),
      servidor,
    );
  }
  // A montagem do processo principal mora em `montagem.ts`, sem Electron (os testes de duas pontas usam a mesma).
  const {
    servico,
    motor: motorDoApp,
    bancoLocal,
    batida,
    fechar,
  } = await montarCoronaVendas({
    pastaDeDados: app.getPath('userData'),
    enderecoDoServidor,
    versaoDoApp: versaoDoApp(app.getVersion()),
    cofre,
    // Rede do Chromium: é ela que consulta o verificador de certificado acima.
    fetch: (entrada, inicio) => session.defaultSession.fetch(entrada as string | Request, inicio),
    relogio,
    avisarATela,
    avisarSincronizacao,
    registrar: (mensagem) => console.warn(mensagem),
  });
  const pararDeVigiar = vigiarAInternet(() => motorDoApp.internetVoltou());
  const relogioDaBatida = setInterval(batida, 60_000);
  app.on('will-quit', () => {
    clearInterval(relogioDaBatida);
    pararDeVigiar();
    fechar();
  });

  registrarPonte(servico, (e) => {
    const quadro = e.senderFrame;
    return (
      quadro !== null &&
      janela !== null &&
      e.sender === janela.webContents &&
      enderecoDoApp(quadro.url, enderecoDeDesenvolvimento, arquivoDoApp)
    );
  });

  registrarIdioma(app.getPath('userData'), (e) => {
    const quadro = e.senderFrame;
    return (
      quadro !== null &&
      janela !== null &&
      e.sender === janela.webContents &&
      enderecoDoApp(quadro.url, enderecoDeDesenvolvimento, arquivoDoApp)
    );
  });

  // Relatórios do consignado (tarefa 9.3): imprimir, PDF e WhatsApp, sempre da janela que pediu.
  registrarRelatorios(
    (e) =>
      new SaidaDosRelatorios({
        imprimirPagina: async () => {
          if ((await e.sender.getPrintersAsync()).length === 0) return 'sem-impressora';
          return new Promise<FimDaImpressao>((resolve) => {
            e.sender.print({ silent: false, printBackground: true }, (feito, motivo) =>
              resolve(comoTerminou(feito, motivo)),
            );
          });
        },
        paginaEmPdf: async () =>
          new Uint8Array(await e.sender.printToPDF({ pageSize: 'A4', printBackground: true })),
        escolherOndeSalvar: async (nome) => {
          const opcoes = {
            defaultPath: join(app.getPath('documents'), nome),
            filters: [{ name: 'PDF', extensions: ['pdf'] }],
          };
          const r =
            janela && !janela.isDestroyed()
              ? await dialog.showSaveDialog(janela, opcoes)
              : await dialog.showSaveDialog(opcoes);
          return r.canceled ? null : (r.filePath ?? null);
        },
        pastaDosRelatorios: () =>
          join(
            app.getPath('documents'),
            NOME_DO_APP,
            nomeDaPastaDosRelatorios(lerIdiomaGuardado(app.getPath('userData'))),
          ),
        gravar: async (caminho, bytes) => {
          await mkdir(dirname(caminho), { recursive: true });
          await writeFile(caminho, bytes);
        },
        mostrarNaPasta: (caminho) => shell.showItemInFolder(caminho),
        abrirNoNavegador: (endereco) => shell.openExternal(endereco),
        comInternet: () => net.isOnline(),
      }),
    (e) => {
      const quadro = e.senderFrame;
      return (
        quadro !== null &&
        janela !== null &&
        e.sender === janela.webContents &&
        enderecoDoApp(quadro.url, enderecoDeDesenvolvimento, arquivoDoApp)
      );
    },
  );

  registrarSincronizacao(motorDoApp, (e) => {
    const quadro = e.senderFrame;
    return (
      quadro !== null &&
      janela !== null &&
      e.sender === janela.webContents &&
      enderecoDoApp(quadro.url, enderecoDeDesenvolvimento, arquivoDoApp)
    );
  });

  // Atualização automática (canal próprio do Corona Vendas: /atualizacoes/vendas/), só no app instalado.
  // Antes de instalar a versão nova (tarefa 5.13): para o motor, espera o envio (30 s), tenta mais um e fecha o banco.
  // As vendas aguardando atravessam a atualização no próprio banco.
  const preparoDaAtualizacao = new PreparoDaAtualizacao({
    motor: motorDoApp,
    fecharBanco: () => bancoLocal.fechar(),
    relogio,
    registrar: (mensagem) => console.warn(mensagem),
  });
  const atualizacao = new ServicoDeAtualizacao({
    atualizador: electronUpdater.autoUpdater,
    endereco: enderecoDoServidor,
    pasta: 'atualizacoes/vendas',
    relogio,
    aoMudar: avisarAtualizacao,
    // O motivo técnico das falhas fica num arquivo da pasta do programa, para o suporte (nunca na tela).
    registrar: criarRegistroEmArquivo(join(app.getPath('userData'), 'registro-atualizacao.txt')),
    // "Atualizar agora" também termina o envio das vendas e fecha o banco antes de instalar.
    antesDeInstalar: () => preparoDaAtualizacao.preparar(),
  });
  registrarAtualizacao(atualizacao, (e) => {
    const quadro = e.senderFrame;
    return (
      quadro !== null &&
      janela !== null &&
      e.sender === janela.webContents &&
      enderecoDoApp(quadro.url, enderecoDeDesenvolvimento, arquivoDoApp)
    );
  });
  guardaDoDownload = new GuardaDoDownload(
    () => atualizacao.baixando(),
    async () => {
      const t = textosDoFechamento(lerIdiomaGuardado(app.getPath('userData')));
      const opcoes = {
        type: 'question' as const,
        title: NOME_DO_APP,
        message: t.mensagem,
        buttons: [t.esperar, t.fecharAssimMesmo],
        defaultId: 0,
        cancelId: 0,
        noLink: true,
      };
      const r =
        janela && !janela.isDestroyed()
          ? await dialog.showMessageBox(janela, opcoes)
          : await dialog.showMessageBox(opcoes);
      return r.response === 1 ? 'fechar' : 'esperar';
    },
  );
  // Registrado ANTES do preparo: durante o download, a pergunta vem primeiro (a versão ainda não está pronta,
  // então o preparo abaixo nem entra em cena).
  app.on('before-quit', (evento) => guardaDoDownload?.aoFechar(evento, () => app.quit()));
  if (app.isPackaged) atualizacao.iniciar();
  // Fechou com a versão nova já baixada: o preparo segura o fechamento até terminar o envio.
  prepararAntesDeInstalar(
    app,
    preparoDaAtualizacao,
    () => atualizacao.estado().estado === 'pronta',
  );

  criarJanela();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (janela) {
      if (janela.isMinimized()) janela.restore();
      janela.focus();
    }
  });
  app.on('web-contents-created', (_evento, conteudo) => {
    travarNavegacao(conteudo);
  });
  void app.whenReady().then(iniciar);
  app.on('window-all-closed', () => {
    app.quit();
  });
}
