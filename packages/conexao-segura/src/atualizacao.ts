import { appendFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Estado da atualização automática do aplicativo (ADR-0009). Só o processo principal decide.
 * - `baixando`: a versão nova está vindo do servidor (percentual de 0 a 100); a pessoa não deve fechar o programa;
 * - `pronta`: já baixou; entra ao fechar o programa ou pelo botão "Atualizar agora";
 * - `erro`: o download falhou no meio (sem detalhe técnico: o motivo vai para o registro) e será tentado de novo;
 * - `procurando`: só com `conferirAoAbrir`, nos primeiros segundos: o programa pergunta ao servidor se há versão nova
 *   antes de deixar entrar.
 * `obrigatoria`: a versão nova foi achada AO ABRIR (com `conferirAoAbrir`); a tela não deixa entrar antes de atualizar.
 */
export type AvisoDeAtualizacao =
  | { estado: 'nenhuma' }
  | { estado: 'procurando' }
  | { estado: 'baixando'; percentual: number; obrigatoria?: true }
  | { estado: 'pronta'; versao: string; obrigatoria?: true }
  | { estado: 'erro' };

export interface Relogio {
  agora(): number;
  /** Agenda `fn` daqui a `ms` milissegundos e devolve a função que cancela. */
  agendar(ms: number, fn: () => void): () => void;
}

/**
 * Atualização automática dos aplicativos Corona (ADR-0009, item 3). Usa o `electron-updater` sobre o MESMO canal
 * fixado da API: o certificado do servidor é conferido pelo verificador da sessão (conexao-fixada.ts) e o
 * SHA-512 do instalador, publicado em latest.yml, é conferido pelo próprio atualizador antes de instalar.
 * Instalador com hash diferente é descartado. A versão nova é baixada em segundo plano e instalada quando a
 * pessoa fecha o programa ou aperta "Atualizar agora".
 */

/** O pedaço do `autoUpdater` do electron-updater que interessa (facilita o teste). */
export interface AtualizadorDoElectron {
  autoDownload: boolean;
  autoInstallOnAppQuit: boolean;
  allowDowngrade: boolean;
  allowPrerelease: boolean;
  disableDifferentialDownload: boolean;
  logger: unknown;
  setFeedURL(opcoes: { provider: 'generic'; url: string; channel: string }): void;
  checkForUpdates(): Promise<unknown>;
  /** Fecha o programa, roda o instalador e, com `isForceRunAfter`, abre o programa de novo. */
  quitAndInstall(isSilent?: boolean, isForceRunAfter?: boolean): void;
  on(evento: 'update-downloaded', ouvinte: (info: { version?: string }) => void): unknown;
  on(evento: 'update-available', ouvinte: (info: { version?: string }) => void): unknown;
  on(evento: 'update-not-available', ouvinte: (info: { version?: string }) => void): unknown;
  on(evento: 'download-progress', ouvinte: (progresso: { percent?: number }) => void): unknown;
  on(evento: 'error', ouvinte: (erro: Error) => void): unknown;
}

interface Opcoes {
  atualizador: AtualizadorDoElectron;
  /** Endereço do servidor (https://IP), o mesmo da API. */
  endereco: string;
  /** Pasta das atualizações no servidor. Padrão "atualizacoes"; o Corona Vendas usa "atualizacoes/vendas". */
  pasta?: string;
  relogio: Relogio;
  aoMudar: (aviso: AvisoDeAtualizacao) => void;
  /** Só para o registro técnico (nunca vai para a tela). Com ele, o que o atualizador conta também é registrado. */
  registrar?: (mensagem: string) => void;
  /** Roda antes de o instalador abrir (o Corona Vendas termina o envio e fecha o banco). Falha não impede de instalar. */
  antesDeInstalar?: () => Promise<unknown>;
  /**
   * Para o programa da loja: procura versão nova logo ao abrir e, se houver, a tela só deixa entrar depois de atualizar.
   * Sem resposta do servidor em 10 segundos, sem internet ou com o download parado, a pessoa entra normalmente.
   */
  conferirAoAbrir?: boolean;
}

const SEGUNDOS = 1_000;
const HORAS = 3_600_000;
/** Primeira conferência pouco depois de abrir (deixa a janela e o login irem primeiro). */
const ESPERA_AO_ABRIR = 20 * SEGUNDOS;
/** Depois, a cada 2 a 6 horas (o sorteio evita que todas as máquinas batam juntas no servidor). */
const INTERVALO_MINIMO = 2 * HORAS;
const INTERVALO_MAXIMO = 6 * HORAS;
/** Com `conferirAoAbrir`: quanto esperar a resposta do servidor antes de deixar a pessoa entrar. */
const LIMITE_AO_ABRIR = 10 * SEGUNDOS;
/** Com a atualização obrigatória: download sem andamento por este tempo libera a entrada (não prende ninguém). */
const LIMITE_SEM_ANDAMENTO = 120 * SEGUNDOS;

/**
 * O electron-updater baixa por uma sessão PRÓPRIA do Chromium (partição "electron-updater", sem cache), não
 * pela sessão padrão. O certificado fixado precisa estar instalado nela também, senão o servidor autoassinado
 * é recusado. Um teste confere que este nome é o mesmo que a biblioteca usa (troca de versão dela).
 */
export const PARTICAO_DO_ATUALIZADOR = 'electron-updater';

/** Só versão com três números vai para a tela; o resto vira vazio. */
function versaoValida(bruta: string | undefined): string {
  return /^\d+\.\d+\.\d+$/.test(bruta ?? '') ? (bruta ?? '') : '';
}

function percentualInteiro(bruto: unknown): number {
  const n = typeof bruto === 'number' && Number.isFinite(bruto) ? bruto : 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export class ServicoDeAtualizacao {
  private atual: AvisoDeAtualizacao = { estado: 'nenhuma' };
  private conferindo = false;
  private instalando: Promise<boolean> | null = null;
  /** Ainda na abertura (com `conferirAoAbrir`): versão achada agora é obrigatória. */
  private abrindo = false;
  /** A versão em andamento foi achada na abertura: a tela não deixa entrar antes de atualizar. */
  private obrigatoria = false;
  private cancelarVigia: (() => void) | null = null;

  constructor(private readonly opcoes: Opcoes) {}

  estado(): AvisoDeAtualizacao {
    return this.atual;
  }

  /** Há um download em andamento (o processo principal pergunta antes de deixar a pessoa fechar). */
  baixando(): boolean {
    return this.atual.estado === 'baixando';
  }

  iniciar(): void {
    const a = this.opcoes.atualizador;
    a.autoDownload = true;
    // A versão nova é instalada quando a pessoa fecha o programa, nunca no meio do trabalho.
    a.autoInstallOnAppQuit = true;
    // Só versão MAIOR, só a versão final (nunca pré-lançamento), e sempre o instalador inteiro (menos peças).
    a.allowDowngrade = false;
    a.allowPrerelease = false;
    a.disableDifferentialDownload = true;
    const registrar = this.opcoes.registrar;
    // Sem registro técnico o atualizador fica calado; com ele, o que conta (cache reaproveitado, hash, erro) vai para o suporte.
    a.logger = registrar
      ? {
          info: (m: unknown) => registrar(`[atualizador] ${String(m)}`),
          warn: (m: unknown) => registrar(`[atualizador] ${String(m)}`),
          error: (m: unknown) => registrar(`[atualizador] ${String(m)}`),
        }
      : null;
    a.setFeedURL({
      provider: 'generic',
      url: `${this.opcoes.endereco.replace(/\/+$/, '')}/${(this.opcoes.pasta ?? 'atualizacoes').replace(/^\/+|\/+$/g, '')}/`,
      channel: 'latest',
    });

    a.on('update-not-available', () => {
      if (this.abrindo) this.liberarAbertura();
    });
    a.on('update-available', (info) => {
      if (this.abrindo) {
        this.abrindo = false;
        this.obrigatoria = true;
      }
      // O download começa sozinho; já mostra 0 % para a pessoa saber que não deve fechar. Com uma versão já pronta,
      // só a versão diferente (mais nova: o atualizador nunca volta versão) vira download; a mesma fica como está
      // (o atualizador reaproveita o instalador guardado). Issue 381.
      if (this.estaPronta() && !this.outraVersao(info.version)) return;
      this.baixandoAgora(0);
    });
    a.on('download-progress', (progresso) => {
      if (this.estaPronta()) return;
      this.baixandoAgora(percentualInteiro(progresso.percent));
    });
    a.on('update-downloaded', (info) => {
      const versao = versaoValida(info.version);
      const atual = this.atual;
      if (atual.estado === 'pronta' && atual.versao === versao) return;
      // Versão guardada de antes: o atualizador já a dá por baixada, sem passar por "update-available".
      if (this.abrindo) {
        this.abrindo = false;
        this.obrigatoria = true;
      }
      this.pararVigia();
      this.mudar(
        this.obrigatoria
          ? { estado: 'pronta', versao, obrigatoria: true }
          : { estado: 'pronta', versao },
      );
    });
    // Falha de rede, certificado diferente ou hash errado. No meio de um download, a tela avisa em português simples
    // e tenta de novo na próxima conferência; ao só procurar versão (sem rede), nada de tela de erro.
    a.on('error', (erro) => {
      this.opcoes.registrar?.(`Falha na atualização: ${erro.message}`);
      if (this.abrindo) {
        this.liberarAbertura();
        return;
      }
      if (this.atual.estado === 'baixando') this.falharDownload();
    });

    if (this.opcoes.conferirAoAbrir) {
      this.abrindo = true;
      this.mudar({ estado: 'procurando' });
      this.opcoes.relogio.agendar(LIMITE_AO_ABRIR, () => {
        if (this.abrindo) {
          this.opcoes.registrar?.(
            'O servidor não respondeu a tempo; a pessoa entra sem atualizar.',
          );
          this.liberarAbertura();
        }
      });
      this.agendar(0);
    } else {
      this.agendar(ESPERA_AO_ABRIR);
    }
  }

  /** Abertura sem versão nova (ou sem resposta): a tela deixa entrar. */
  private liberarAbertura(): void {
    this.abrindo = false;
    if (this.atual.estado === 'procurando') this.mudar({ estado: 'nenhuma' });
  }

  private falharDownload(): void {
    this.obrigatoria = false;
    this.pararVigia();
    this.mudar({ estado: 'erro' });
  }

  private pararVigia(): void {
    this.cancelarVigia?.();
    this.cancelarVigia = null;
  }

  /** Download obrigatório sem andamento por 2 minutos: libera a entrada (o download segue tentando depois). */
  private vigiarDownload(): void {
    if (!this.obrigatoria) return;
    this.pararVigia();
    this.cancelarVigia = this.opcoes.relogio.agendar(LIMITE_SEM_ANDAMENTO, () => {
      this.cancelarVigia = null;
      if (this.atual.estado !== 'baixando') return;
      this.opcoes.registrar?.('Download parado por 2 minutos; a pessoa entra sem atualizar.');
      this.falharDownload();
    });
  }

  /**
   * "Atualizar agora": fecha o programa, instala e abre sozinho de novo. Só vale com a versão já baixada.
   * O instalador aparece com o andamento (não é silencioso: assim a pessoa vê que está instalando e não
   * clica no atalho no meio) e reabre o programa ao terminar (`isForceRunAfter`).
   */
  instalarAgora(): Promise<boolean> {
    if (!this.estaPronta()) return Promise.resolve(false);
    this.instalando ??= this.instalar();
    return this.instalando;
  }

  private async instalar(): Promise<boolean> {
    try {
      await this.opcoes.antesDeInstalar?.();
    } catch (erro) {
      this.opcoes.registrar?.(
        `Preparo antes de instalar: ${erro instanceof Error ? erro.message : String(erro)}`,
      );
    }
    this.opcoes.registrar?.('Instalando a versão nova agora (a pessoa pediu).');
    this.opcoes.atualizador.quitAndInstall(false, true);
    return true;
  }

  private mudar(aviso: AvisoDeAtualizacao): void {
    this.atual = aviso;
    this.opcoes.aoMudar(aviso);
  }

  private baixandoAgora(percentual: number): void {
    const a = this.atual;
    // Só avisa a tela quando o número inteiro muda: o download manda centenas de eventos.
    if (a.estado === 'baixando' && a.percentual === percentual) return;
    this.vigiarDownload();
    this.mudar(
      this.obrigatoria
        ? { estado: 'baixando', percentual, obrigatoria: true }
        : { estado: 'baixando', percentual },
    );
  }

  /** Função à parte: o estado muda por evento do atualizador, e o TypeScript não enxerga isso no meio de um método. */
  private estaPronta(): boolean {
    return this.atual.estado === 'pronta';
  }

  /** Com uma versão já pronta, a versão achada agora é outra (e válida)? */
  private outraVersao(bruta: string | undefined): boolean {
    const versao = versaoValida(bruta);
    return versao !== '' && this.atual.estado === 'pronta' && this.atual.versao !== versao;
  }

  private agendar(ms: number): void {
    this.opcoes.relogio.agendar(ms, () => void this.conferir());
  }

  private proximaConferencia(): number {
    return INTERVALO_MINIMO + Math.random() * (INTERVALO_MAXIMO - INTERVALO_MINIMO);
  }

  private async conferir(): Promise<void> {
    // Instalando (a pessoa pediu): não procura mais. Com uma versão já pronta, continua procurando: se aparecer
    // uma mais nova, baixa e passa a instalar a nova (issue 381; antes parava e podia instalar uma versão velha).
    if (this.instalando) return;
    // Download em andamento (ou conferência em curso): não começa outro, mas a próxima tentativa continua marcada.
    if (this.baixando() || this.conferindo) {
      this.agendar(this.proximaConferencia());
      return;
    }
    this.conferindo = true;
    try {
      const resultado = await this.opcoes.atualizador.checkForUpdates();
      // O download corre à parte; seu erro já chega pelo evento "error", então a promessa não pode ficar solta.
      const download = (resultado as { downloadPromise?: Promise<unknown> | null } | null)
        ?.downloadPromise;
      download?.catch(() => undefined);
    } catch (erro) {
      this.opcoes.registrar?.(
        `Não foi possível procurar versão nova: ${erro instanceof Error ? erro.message : String(erro)}`,
      );
    } finally {
      this.conferindo = false;
      if (!this.instalando) this.agendar(this.proximaConferencia());
    }
  }
}

/** O que a pessoa responde ao ser avisada do download: esperar terminar ou fechar assim mesmo. */
export type RespostaAoFechar = 'esperar' | 'fechar';

/**
 * Segura o fechamento do programa enquanto uma atualização está sendo baixada e pergunta o que fazer
 * (issue 367: a dona fechava o programa no meio do download de ~120 MB e a versão nova nunca entrava).
 * Serve para o `close` da janela E para o `before-quit` do app: ambos chamam `aoFechar`.
 * "Esperar" mantém tudo aberto; "Fechar assim mesmo" libera o fechamento (o download recomeça na próxima abertura).
 */
export class GuardaDoDownload {
  private liberado = false;
  private perguntando = false;

  constructor(
    private readonly baixando: () => boolean,
    private readonly perguntar: () => Promise<RespostaAoFechar>,
  ) {}

  aoFechar(evento: { preventDefault(): void }, fechar: () => void): void {
    if (this.liberado || !this.baixando()) return;
    evento.preventDefault();
    if (this.perguntando) return;
    this.perguntando = true;
    void this.perguntar()
      .catch((): RespostaAoFechar => 'esperar')
      .then((resposta) => {
        this.perguntando = false;
        if (resposta === 'fechar') {
          this.liberado = true;
          fechar();
        }
      });
  }
}

export interface OpcoesDoRegistroEmArquivo {
  /** Passou deste tamanho, o arquivo vira `.antigo` (um só) e começa outro. Padrão 256 KB. */
  limiteEmBytes?: number;
  agora?: () => Date;
}

/**
 * Registro técnico em arquivo (para o suporte; nunca vai para a tela). Cada linha leva a data em UTC.
 * Nunca lança: se o disco não deixar gravar, o programa segue normalmente.
 */
export function criarRegistroEmArquivo(
  caminho: string,
  opcoes: OpcoesDoRegistroEmArquivo = {},
): (mensagem: string) => void {
  const limite = opcoes.limiteEmBytes ?? 256 * 1024;
  const agora = opcoes.agora ?? (() => new Date());
  return (mensagem) => {
    try {
      mkdirSync(dirname(caminho), { recursive: true });
      try {
        if (statSync(caminho).size > limite) renameSync(caminho, `${caminho}.antigo`);
      } catch {
        // Ainda não existe: nada a girar.
      }
      appendFileSync(
        caminho,
        `${agora().toISOString()} ${mensagem.replace(/\r?\n/g, ' ')}\n`,
        'utf8',
      );
    } catch {
      // Sem como gravar o registro: segue sem ele.
    }
  };
}
