import { BrowserWindow, session, type Session } from 'electron';
import type { ResultadoDaImpressao } from '../shared/ponte';

/**
 * Impressão direta (issue 406). O Electron não imprime bem um PDF aberto numa janela; por isso a nota
 * vem como uma folha HTML (o mesmo desenho do PDF) e é aberta numa janela escondida, que chama a janela
 * de impressão do Windows. Dali a pessoa também pode escolher "Microsoft Print to PDF".
 *
 * A janela escondida não roda script, não tem ponte e vive numa sessão própria que só aceita a própria
 * folha (`data:`): nada da rede, nenhuma permissão.
 */
const PARTICAO_DA_IMPRESSAO = 'corona-impressao';

let sessaoPronta: Session | null = null;

function sessaoDaImpressao(): Session {
  if (sessaoPronta) return sessaoPronta;
  const s = session.fromPartition(PARTICAO_DA_IMPRESSAO, { cache: false });
  s.webRequest.onBeforeRequest((detalhes, responder) => {
    responder({ cancel: !detalhes.url.startsWith('data:') });
  });
  s.setPermissionRequestHandler((_conteudo, _permissao, responder) => responder(false));
  s.setPermissionCheckHandler(() => false);
  sessaoPronta = s;
  return s;
}

/** O que o Electron diz ao fim da impressão, nas palavras da tela. */
export function comoTerminou(imprimiu: boolean, motivo: string): ResultadoDaImpressao {
  if (imprimiu) return 'impresso';
  if (/cancel/i.test(motivo)) return 'cancelado';
  if (/printer|device/i.test(motivo)) return 'sem-impressora';
  return 'erro';
}

export async function imprimirFolha(
  html: string,
  janelaDoApp: BrowserWindow | null,
): Promise<ResultadoDaImpressao> {
  const folha = new BrowserWindow({
    show: false,
    width: 800,
    height: 1100,
    ...(janelaDoApp && !janelaDoApp.isDestroyed() ? { parent: janelaDoApp } : {}),
    webPreferences: {
      session: sessaoDaImpressao(),
      javascript: false,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
    },
  });
  try {
    await folha.loadURL(
      `data:text/html;charset=utf-8;base64,${Buffer.from(html, 'utf8').toString('base64')}`,
    );
    const impressoras = await folha.webContents.getPrintersAsync();
    if (impressoras.length === 0) return 'sem-impressora';
    return await new Promise<ResultadoDaImpressao>((resolver) => {
      folha.webContents.print(
        { silent: false, printBackground: true, pageSize: 'A4', margins: { marginType: 'none' } },
        (imprimiu, motivo) => resolver(comoTerminou(imprimiu, motivo)),
      );
    });
  } finally {
    if (!folha.isDestroyed()) folha.destroy();
  }
}
