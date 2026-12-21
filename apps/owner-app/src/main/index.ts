import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  safeStorage,
  session,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  type WebContents,
} from 'electron';
import electronUpdater from 'electron-updater';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { CANAIS, type AvisoDeAtualizacao, type AvisoDeSessao } from '../shared/ponte';
import { criarApiDoGestao } from './api';
import { CacheDeFotos } from './cache-de-fotos';
import {
  enderecoDaApi,
  exigirImpressoesFora,
  impressoesDoServidor,
  versaoDoApp,
} from './configuracao';
import { GuardaDeTokens } from './guarda-de-tokens';
import { imprimirFolha } from './impressao';
import { registrarAtualizacao, registrarCopia, registrarImpressao, registrarPonte } from './ipc';
import { idiomaDoComputador, registrarIdioma } from './idioma';
import { textosDoFechamento } from './textos-atualizacao';
import {
  criarRegistroEmArquivo,
  GuardaDoDownload,
  instalarCertificadoFixado,
  PARTICAO_DO_ATUALIZADOR,
  ServicoDeAtualizacao,
} from '@corona/conexao-segura';
import { enderecoDoApp } from './seguranca';
import { ServicoDeSessao } from './servico-de-sessao';
import type { ArquivoDoToken, Cofre, Relogio } from './tipos';

const NOME_DO_APP = 'Corona Gestão';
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

function criarArquivoDoToken(): ArquivoDoToken {
  const caminho = join(app.getPath('userData'), 'sessao', 'renovacao.bin');
  return {
    async ler() {
      try {
        return new Uint8Array(await readFile(caminho));
      } catch {
        return null;
      }
    },
    async gravar(dados) {
      await mkdir(dirname(caminho), { recursive: true });
      await writeFile(caminho, dados, { mode: 0o600 });
    },
    async apagar() {
      await rm(caminho, { force: true });
    },
  };
}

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
  // Abre ocupando a tela toda: no monitor da loja (1366 x 768) os relatórios cabem sem rolar para o lado.
  janela.once('ready-to-show', () => {
    janela?.maximize();
    janela?.show();
  });
  // Fechar a janela no meio do download pergunta antes; "Fechar assim mesmo" fecha de verdade.
  janela.on('close', (evento) => guardaDoDownload?.aoFechar(evento, () => janela?.close()));
  janela.on('closed', () => {
    janela = null;
  });

  if (enderecoDeDesenvolvimento) void janela.loadURL(enderecoDeDesenvolvimento);
  else void janela.loadFile(arquivoDoApp);
}

/** Os canais da ponte só atendem a janela do próprio aplicativo, mostrando a tela dele. */
function daJanelaDoApp(e: IpcMainEvent | IpcMainInvokeEvent): boolean {
  const quadro = e.senderFrame;
  return (
    quadro !== null &&
    janela !== null &&
    e.sender === janela.webContents &&
    enderecoDoApp(quadro.url, enderecoDeDesenvolvimento, arquivoDoApp)
  );
}

function iniciar(): void {
  // Nenhuma permissão do navegador (câmera, microfone, localização...) é concedida.
  session.defaultSession.setPermissionRequestHandler((_conteudo, _permissao, responder) => {
    responder(false);
  });
  session.defaultSession.setPermissionCheckHandler(() => false);

  // Fotos já baixadas ficam em disco (por hash, nunca mudam). Saiu da sessão, a pasta é apagada.
  const cacheDeFotos = new CacheDeFotos({
    pasta: join(app.getPath('userData'), 'fotos'),
    limiteEmBytes: 200 * 1024 * 1024,
  });
  // Servidor sem domínio: o HTTPS usa um certificado autoassinado e o app só confia na chave dele (ADR-0009).
  // Sem impressão digital, fora deste computador, o app não conecta. A verificação nunca é desligada.
  const enderecoDoServidor = enderecoDaApi(import.meta.env.MAIN_VITE_CORONA_API_URL);
  const impressoes = impressoesDoServidor(import.meta.env.MAIN_VITE_CORONA_API_PINS);
  exigirImpressoesFora(enderecoDoServidor, impressoes);
  if (impressoes.length > 0) {
    const servidor = { endereco: enderecoDoServidor, impressoes };
    instalarCertificadoFixado(session.defaultSession, servidor);
    // A atualização automática baixa por outra sessão do Chromium; a mesma regra vale nela (ADR-0009).
    instalarCertificadoFixado(
      session.fromPartition(PARTICAO_DO_ATUALIZADOR, { cache: false }),
      servidor,
    );
  }
  const api = criarApiDoGestao({
    baseUrl: enderecoDoServidor,
    versaoDoApp: versaoDoApp(app.getVersion()),
    cacheDeFotos,
    // Rede do Chromium: é ela que consulta o verificador de certificado acima.
    fetch: (entrada, inicio) => session.defaultSession.fetch(entrada as string | Request, inicio),
  });
  // `servico` nasce depois da guarda, e a guarda avisa o serviço pelo `aoPerderASessao`.
  let servico: ServicoDeSessao | null = null;
  const guarda = new GuardaDeTokens({
    api,
    cofre,
    arquivo: criarArquivoDoToken(),
    relogio,
    aoPerderASessao: (aviso) => {
      if (aviso.estado === 'fora') void cacheDeFotos.limpar().catch(() => undefined);
      if (aviso.estado === 'app-desatualizado' && aviso.mensagem) {
        servico?.marcarDesatualizado(aviso.mensagem);
      }
      avisarATela(aviso);
    },
  });
  // A sessão guardada é retomada antes de a tela perguntar "estou logado?".
  servico = new ServicoDeSessao(guarda, api, guarda.restaurar(), () => cacheDeFotos.limpar());

  registrarPonte(servico, daJanelaDoApp);
  registrarCopia((texto) => clipboard.writeText(texto), daJanelaDoApp);
  registrarImpressao((html) => imprimirFolha(html, janela), daJanelaDoApp);

  registrarIdioma(join(app.getPath('userData'), 'idioma.txt'), daJanelaDoApp);

  // Atualização automática: só no aplicativo instalado (em desenvolvimento não há instalador para buscar).
  // O servidor é o mesmo da API, e o canal já é o do certificado fixado.
  const atualizacao = new ServicoDeAtualizacao({
    atualizador: electronUpdater.autoUpdater,
    endereco: enderecoDoServidor,
    relogio,
    aoMudar: avisarAtualizacao,
    // O motivo técnico das falhas fica num arquivo da pasta do programa, para o suporte (nunca na tela).
    registrar: criarRegistroEmArquivo(join(app.getPath('userData'), 'registro-atualizacao.txt')),
    // Ao abrir, procura versão nova na hora e só deixa entrar depois de atualizar (sem internet, entra normal).
    conferirAoAbrir: true,
  });
  registrarAtualizacao(atualizacao, daJanelaDoApp, () => app.quit());
  guardaDoDownload = new GuardaDoDownload(
    () => atualizacao.baixando(),
    async () => {
      const t = textosDoFechamento(idiomaDoComputador());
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
  app.on('before-quit', (evento) => guardaDoDownload?.aoFechar(evento, () => app.quit()));
  if (app.isPackaged) atualizacao.iniciar();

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
