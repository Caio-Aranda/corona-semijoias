import { describe, expect, it, vi } from 'vitest';
import {
  criarRegistroEmArquivo,
  GuardaDoDownload,
  ServicoDeAtualizacao,
  type AtualizadorDoElectron,
  type AvisoDeAtualizacao,
  type Relogio,
} from './atualizacao';

type Atualizador = AtualizadorDoElectron & {
  checkForUpdates: ReturnType<typeof vi.fn<() => Promise<unknown>>>;
  setFeedURL: ReturnType<typeof vi.fn<AtualizadorDoElectron['setFeedURL']>>;
  quitAndInstall: ReturnType<typeof vi.fn<AtualizadorDoElectron['quitAndInstall']>>;
};

function atualizadorDeMentira() {
  const ouvintes = new Map<string, (...args: never[]) => void>();
  const atualizador: Atualizador = {
    autoDownload: false,
    autoInstallOnAppQuit: false,
    allowDowngrade: true,
    allowPrerelease: true,
    disableDifferentialDownload: false,
    logger: undefined,
    setFeedURL: vi.fn<AtualizadorDoElectron['setFeedURL']>(),
    checkForUpdates: vi.fn<() => Promise<unknown>>(() => Promise.resolve(null)),
    quitAndInstall: vi.fn<AtualizadorDoElectron['quitAndInstall']>(),
    on: (evento: string, fn: (...args: never[]) => void) => {
      ouvintes.set(evento, fn);
      return atualizador;
    },
  };
  const emitir = (evento: string, ...args: unknown[]) =>
    (ouvintes.get(evento) as ((...a: unknown[]) => void) | undefined)?.(...args);
  return { atualizador, emitir };
}

function relogioDeMentira() {
  const tarefas: { ms: number; fn: () => void; ativa: boolean }[] = [];
  const relogio: Relogio = {
    agora: () => 0,
    agendar(ms, fn) {
      const tarefa = { ms, fn, ativa: true };
      tarefas.push(tarefa);
      return () => {
        tarefa.ativa = false;
      };
    },
  };
  return { relogio, tarefas };
}

describe('atualização automática', () => {
  it('configura o atualizador de forma segura e aponta para o servidor da Corona', () => {
    const { atualizador } = atualizadorDeMentira();
    const { relogio } = relogioDeMentira();
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: () => undefined,
    });
    servico.iniciar();
    expect(atualizador.autoDownload).toBe(true);
    expect(atualizador.autoInstallOnAppQuit).toBe(true);
    expect(atualizador.allowDowngrade).toBe(false);
    expect(atualizador.allowPrerelease).toBe(false);
    expect(atualizador.disableDifferentialDownload).toBe(true);
    expect(atualizador.logger).toBeNull();
    expect(atualizador.setFeedURL).toHaveBeenCalledWith({
      provider: 'generic',
      url: 'https://203.0.113.10/atualizacoes/',
      channel: 'latest',
    });
  });

  it('o canal de cada aplicativo tem a sua pasta no servidor', () => {
    const { atualizador } = atualizadorDeMentira();
    const { relogio } = relogioDeMentira();
    new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      pasta: 'atualizacoes/vendas',
      relogio,
      aoMudar: () => undefined,
    }).iniciar();
    expect(atualizador.setFeedURL).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'https://203.0.113.10/atualizacoes/vendas/' }),
    );
  });

  it('confere ao abrir (depois de uns segundos) e repete a cada poucas horas', async () => {
    const { atualizador } = atualizadorDeMentira();
    const { relogio, tarefas } = relogioDeMentira();
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: () => undefined,
    });
    servico.iniciar();
    expect(atualizador.checkForUpdates).not.toHaveBeenCalled();
    expect(tarefas).toHaveLength(1);
    expect(tarefas[0]!.ms).toBeLessThanOrEqual(30_000);

    tarefas[0]!.fn();
    await Promise.resolve();
    expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1);

    // Depois da primeira conferência, agenda a próxima em algumas horas (entre 2 e 6).
    await vi.waitFor(() => expect(tarefas).toHaveLength(2));
    expect(tarefas[1]!.ms).toBeGreaterThanOrEqual(2 * 3_600_000);
    expect(tarefas[1]!.ms).toBeLessThanOrEqual(6 * 3_600_000);
  });

  it('quando a versão nova termina de baixar, avisa a tela e guarda o estado', () => {
    const { atualizador, emitir } = atualizadorDeMentira();
    const { relogio } = relogioDeMentira();
    const avisos: unknown[] = [];
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: (a) => avisos.push(a),
    });
    servico.iniciar();
    expect(servico.estado()).toEqual({ estado: 'nenhuma' });
    emitir('update-downloaded', { version: '1.0.1' });
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.0.1' });
    expect(avisos).toEqual([{ estado: 'pronta', versao: '1.0.1' }]);
  });

  it('erro ao PROCURAR versão (sem rede, por exemplo) não aparece para a dona e a próxima conferência continua agendada', async () => {
    const { atualizador, emitir } = atualizadorDeMentira();
    atualizador.checkForUpdates.mockRejectedValue(new Error('net::ERR_CONNECTION_REFUSED'));
    const { relogio, tarefas } = relogioDeMentira();
    const avisos: unknown[] = [];
    const registro = vi.fn();
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: (a) => avisos.push(a),
      registrar: registro,
    });
    servico.iniciar();
    tarefas[0]!.fn();
    await vi.waitFor(() => expect(tarefas).toHaveLength(2));
    emitir('error', new Error('sha512 checksum mismatch'));
    expect(avisos).toEqual([]);
    expect(servico.estado()).toEqual({ estado: 'nenhuma' });
    expect(registro).toHaveBeenCalled();
  });

  it('depois de pronta, continua procurando versão nova a cada poucas horas (issue 381)', async () => {
    const { atualizador, emitir } = atualizadorDeMentira();
    const { relogio, tarefas } = relogioDeMentira();
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: () => undefined,
    });
    servico.iniciar();
    emitir('update-downloaded', { version: '1.0.1' });
    tarefas[0]!.fn();
    await Promise.resolve();
    expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(tarefas).toHaveLength(2));
    expect(tarefas[1]!.ms).toBeGreaterThanOrEqual(2 * 3_600_000);
    expect(tarefas[1]!.ms).toBeLessThanOrEqual(6 * 3_600_000);
  });

  it('só mostra aviso para versão com três números', () => {
    const { atualizador, emitir } = atualizadorDeMentira();
    const { relogio } = relogioDeMentira();
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: () => undefined,
    });
    servico.iniciar();
    emitir('update-downloaded', { version: '<script>' });
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '' });
  });
});

function montar(extra: Partial<ConstructorParameters<typeof ServicoDeAtualizacao>[0]> = {}) {
  const { atualizador, emitir } = atualizadorDeMentira();
  const { relogio, tarefas } = relogioDeMentira();
  const avisos: AvisoDeAtualizacao[] = [];
  const registro = vi.fn<(m: string) => void>();
  const servico = new ServicoDeAtualizacao({
    atualizador,
    endereco: 'https://203.0.113.10',
    relogio,
    aoMudar: (a) => avisos.push(a),
    registrar: registro,
    ...extra,
  });
  servico.iniciar();
  return { atualizador, emitir, tarefas, avisos, registro, servico };
}

describe('andamento da atualização (issue 367)', () => {
  it('baixando: mostra o percentual crescente, arredondado e sempre entre 0 e 100', () => {
    const { emitir, avisos, servico } = montar();
    emitir('download-progress', { percent: 0 });
    emitir('download-progress', { percent: 45.6 });
    emitir('download-progress', { percent: 130 });
    emitir('download-progress', { percent: -3 });
    emitir('download-progress', { percent: Number.NaN });
    expect(avisos).toEqual([
      { estado: 'baixando', percentual: 0 },
      { estado: 'baixando', percentual: 46 },
      { estado: 'baixando', percentual: 100 },
      // -3 e "não é número" caem em 0; o segundo 0 seguido não é repetido.
      { estado: 'baixando', percentual: 0 },
    ]);
    expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 0 });
  });

  it('só avisa a tela quando o percentual inteiro muda (sem inundar a janela)', () => {
    const { emitir, avisos } = montar();
    emitir('download-progress', { percent: 10.1 });
    emitir('download-progress', { percent: 10.2 });
    emitir('download-progress', { percent: 10.4 });
    emitir('download-progress', { percent: 11 });
    expect(avisos).toEqual([
      { estado: 'baixando', percentual: 10 },
      { estado: 'baixando', percentual: 11 },
    ]);
  });

  it('ao achar versão nova, já mostra 0 % (o download começa sozinho)', () => {
    const { emitir, servico } = montar();
    emitir('update-available', { version: '1.2.16' });
    expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 0 });
  });

  it('baixando e depois pronta', () => {
    const { emitir, servico } = montar();
    emitir('download-progress', { percent: 99.9 });
    emitir('update-downloaded', { version: '1.2.16' });
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.16' });
  });

  it('não reconfere enquanto está baixando, mas continua agendando a conferência seguinte', async () => {
    const { atualizador, emitir, tarefas } = montar();
    emitir('download-progress', { percent: 20 });
    tarefas[0]!.fn();
    await Promise.resolve();
    expect(atualizador.checkForUpdates).not.toHaveBeenCalled();
    expect(tarefas).toHaveLength(2);
  });

  it('erro NO MEIO do download: estado de erro para a tela e o motivo técnico só no registro', () => {
    const { emitir, avisos, registro, servico } = montar();
    emitir('download-progress', { percent: 50 });
    emitir('error', new Error('net::ERR_CONNECTION_RESET em https://203.0.113.10/x.exe'));
    expect(servico.estado()).toEqual({ estado: 'erro' });
    expect(avisos.at(-1)).toEqual({ estado: 'erro' });
    expect(JSON.stringify(avisos)).not.toContain('ERR_CONNECTION_RESET');
    expect(registro).toHaveBeenCalledWith(expect.stringContaining('ERR_CONNECTION_RESET'));
  });

  it('depois do erro, a próxima conferência tenta de novo', async () => {
    const { atualizador, emitir, tarefas, servico } = montar();
    emitir('download-progress', { percent: 50 });
    emitir('error', new Error('queda'));
    tarefas[0]!.fn();
    await vi.waitFor(() => expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1));
    emitir('download-progress', { percent: 1 });
    expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 1 });
  });

  describe('versão mais nova depois de uma já pronta (issue 381)', () => {
    it('pronta 1.2.17, aparece a 1.2.18: baixa a nova, o aviso mostra o andamento e fica pronta com a 1.2.18', async () => {
      const { atualizador, emitir, tarefas, avisos, servico } = montar();
      emitir('update-downloaded', { version: '1.2.17' });
      expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.17' });

      tarefas[0]!.fn();
      await vi.waitFor(() => expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1));
      emitir('update-available', { version: '1.2.18' });
      expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 0 });
      emitir('download-progress', { percent: 40 });
      expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 40 });
      emitir('update-downloaded', { version: '1.2.18' });

      expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.18' });
      expect(avisos).toEqual([
        { estado: 'pronta', versao: '1.2.17' },
        { estado: 'baixando', percentual: 0 },
        { estado: 'baixando', percentual: 40 },
        { estado: 'pronta', versao: '1.2.18' },
      ]);
      // "Atualizar agora" instala a mais nova.
      await expect(servico.instalarAgora()).resolves.toBe(true);
      expect(atualizador.quitAndInstall).toHaveBeenCalledTimes(1);
    });

    it('a conferência que acha a MESMA versão já pronta não mexe no aviso', async () => {
      const { atualizador, emitir, tarefas, avisos, servico } = montar();
      emitir('update-downloaded', { version: '1.2.17' });
      tarefas[0]!.fn();
      await vi.waitFor(() => expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1));
      // O electron-updater acha a mesma versão, reaproveita o instalador guardado e avisa de novo.
      emitir('update-available', { version: '1.2.17' });
      emitir('download-progress', { percent: 100 });
      emitir('update-downloaded', { version: '1.2.17' });
      expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.17' });
      expect(avisos).toEqual([{ estado: 'pronta', versao: '1.2.17' }]);
    });

    it('enquanto baixa a mais nova, "Atualizar agora" espera (não instala a velha)', async () => {
      const { atualizador, emitir, tarefas, servico } = montar();
      emitir('update-downloaded', { version: '1.2.17' });
      tarefas[0]!.fn();
      await vi.waitFor(() => expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1));
      emitir('update-available', { version: '1.2.18' });
      await expect(servico.instalarAgora()).resolves.toBe(false);
      expect(atualizador.quitAndInstall).not.toHaveBeenCalled();
    });

    it('depois de pedir para instalar, não procura mais versão', async () => {
      const { atualizador, emitir, tarefas, servico } = montar();
      emitir('update-downloaded', { version: '1.2.17' });
      await servico.instalarAgora();
      tarefas[0]!.fn();
      await Promise.resolve();
      expect(atualizador.checkForUpdates).not.toHaveBeenCalled();
    });
  });

  it('erro quando já está pronta não derruba o aviso de pronta (só vai para o registro)', () => {
    const { emitir, servico, registro } = montar();
    emitir('update-downloaded', { version: '1.2.16' });
    emitir('error', new Error('Cannot run installer'));
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.16' });
    expect(registro).toHaveBeenCalled();
  });

  it('o registro técnico recebe também o que o atualizador conta (para o suporte)', () => {
    const { atualizador, registro } = montar();
    const logger = atualizador.logger as { info(m: unknown): void; warn(m: unknown): void };
    logger.info('Update has already been downloaded');
    logger.warn('sha512 mismatch');
    expect(registro).toHaveBeenCalledWith(expect.stringContaining('already been downloaded'));
    expect(registro).toHaveBeenCalledWith(expect.stringContaining('sha512 mismatch'));
  });

  describe('instalar agora', () => {
    it('só vale quando está pronta: nesse caso fecha, instala e abre sozinho de novo', async () => {
      const { atualizador, emitir, servico } = montar();
      await expect(servico.instalarAgora()).resolves.toBe(false);
      emitir('download-progress', { percent: 40 });
      await expect(servico.instalarAgora()).resolves.toBe(false);
      expect(atualizador.quitAndInstall).not.toHaveBeenCalled();
      emitir('update-downloaded', { version: '1.2.16' });
      await expect(servico.instalarAgora()).resolves.toBe(true);
      // (mostra o instalador, que reabre o programa ao terminar; o segundo valor força a reabertura também no modo silencioso)
      expect(atualizador.quitAndInstall).toHaveBeenCalledTimes(1);
      expect(atualizador.quitAndInstall).toHaveBeenCalledWith(false, true);
    });

    it('prepara antes de instalar (o Corona Vendas fecha o banco e termina o envio) e só chama uma vez', async () => {
      const ordem: string[] = [];
      const { atualizador, emitir, servico } = montar({
        antesDeInstalar: () => {
          ordem.push('preparou');
          return Promise.resolve();
        },
      });
      atualizador.quitAndInstall.mockImplementation(() => {
        ordem.push('instalou');
      });
      emitir('update-downloaded', { version: '1.2.16' });
      await Promise.all([servico.instalarAgora(), servico.instalarAgora()]);
      expect(ordem).toEqual(['preparou', 'instalou']);
    });

    it('se o preparo falhar, instala mesmo assim e registra', async () => {
      const { atualizador, emitir, servico, registro } = montar({
        antesDeInstalar: () => Promise.reject(new Error('banco ocupado')),
      });
      emitir('update-downloaded', { version: '1.2.16' });
      await expect(servico.instalarAgora()).resolves.toBe(true);
      expect(atualizador.quitAndInstall).toHaveBeenCalledTimes(1);
      expect(registro).toHaveBeenCalledWith(expect.stringContaining('banco ocupado'));
    });
  });
});

describe('fechar no meio do download (issue 367)', () => {
  function montarGuarda(baixando: boolean, resposta: 'esperar' | 'fechar') {
    let emDownload = baixando;
    const perguntar = vi.fn(() => Promise.resolve(resposta));
    const guarda = new GuardaDoDownload(() => emDownload, perguntar);
    const evento = { preventDefault: vi.fn() };
    const liberar = vi.fn();
    return {
      guarda,
      evento,
      liberar,
      perguntar,
      terminouODownload: () => {
        emDownload = false;
      },
    };
  }

  it('sem download, deixa fechar como sempre e não pergunta nada', () => {
    const { guarda, evento, liberar, perguntar } = montarGuarda(false, 'esperar');
    guarda.aoFechar(evento, liberar);
    expect(evento.preventDefault).not.toHaveBeenCalled();
    expect(perguntar).not.toHaveBeenCalled();
    expect(liberar).not.toHaveBeenCalled();
  });

  it('durante o download, segura o fechamento e pergunta; "Esperar" mantém o programa aberto', async () => {
    const { guarda, evento, liberar, perguntar } = montarGuarda(true, 'esperar');
    guarda.aoFechar(evento, liberar);
    expect(evento.preventDefault).toHaveBeenCalledTimes(1);
    expect(perguntar).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(perguntar).toHaveBeenCalled());
    await Promise.resolve();
    await Promise.resolve();
    expect(liberar).not.toHaveBeenCalled();
    // Pode perguntar de novo na próxima tentativa de fechar.
    guarda.aoFechar(evento, liberar);
    expect(perguntar).toHaveBeenCalledTimes(2);
  });

  it('"Fechar assim mesmo" fecha, e as próximas tentativas passam direto', async () => {
    const { guarda, evento, liberar, perguntar } = montarGuarda(true, 'fechar');
    guarda.aoFechar(evento, liberar);
    await vi.waitFor(() => expect(liberar).toHaveBeenCalledTimes(1));
    const outro = { preventDefault: vi.fn() };
    guarda.aoFechar(outro, liberar);
    expect(outro.preventDefault).not.toHaveBeenCalled();
    expect(perguntar).toHaveBeenCalledTimes(1);
  });

  it('não empilha perguntas enquanto a primeira está aberta', () => {
    const { guarda, evento, perguntar, liberar } = montarGuarda(true, 'esperar');
    guarda.aoFechar(evento, liberar);
    guarda.aoFechar(evento, liberar);
    expect(perguntar).toHaveBeenCalledTimes(1);
    expect(evento.preventDefault).toHaveBeenCalledTimes(2);
  });

  it('se o download terminar enquanto a pergunta está aberta, o pedido de fechar não fica perdido', () => {
    const { guarda, evento, liberar, terminouODownload } = montarGuarda(true, 'esperar');
    guarda.aoFechar(evento, liberar);
    terminouODownload();
    const outro = { preventDefault: vi.fn() };
    guarda.aoFechar(outro, liberar);
    expect(outro.preventDefault).not.toHaveBeenCalled();
  });
});

describe('registro técnico em arquivo (issue 367)', () => {
  it('grava linhas com data, cria a pasta e nunca derruba o programa se não puder gravar', async () => {
    const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const pasta = mkdtempSync(join(tmpdir(), 'corona-registro-'));
    try {
      const arquivo = join(pasta, 'sub', 'atualizacao.txt');
      const registrar = criarRegistroEmArquivo(arquivo, {
        agora: () => new Date('2026-12-02T10:00:00Z'),
      });
      registrar('baixando 45 %');
      registrar('erro: queda de rede');
      const texto = readFileSync(arquivo, 'utf8');
      expect(texto).toBe(
        '2026-12-02T10:00:00.000Z baixando 45 %\n2026-12-02T10:00:00.000Z erro: queda de rede\n',
      );
      // Caminho impossível: não lança.
      const ruim = criarRegistroEmArquivo(join(pasta, 'sub', 'atualizacao.txt', 'x', 'y'));
      expect(() => ruim('oi')).not.toThrow();
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });

  it('guarda o arquivo antigo quando passa do limite (o registro não cresce sem fim)', async () => {
    const { mkdtempSync, readFileSync, rmSync, existsSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const pasta = mkdtempSync(join(tmpdir(), 'corona-registro-'));
    try {
      const arquivo = join(pasta, 'atualizacao.txt');
      const registrar = criarRegistroEmArquivo(arquivo, { limiteEmBytes: 100 });
      for (let i = 0; i < 10; i++) registrar(`linha numero ${i} com bastante texto para encher`);
      expect(existsSync(`${arquivo}.antigo`)).toBe(true);
      expect(readFileSync(arquivo, 'utf8').length).toBeLessThan(400);
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });
});

describe('atualizar antes de entrar (programa da loja)', () => {
  function abrir() {
    const { atualizador, emitir } = atualizadorDeMentira();
    const { relogio, tarefas } = relogioDeMentira();
    const avisos: AvisoDeAtualizacao[] = [];
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: (a) => avisos.push(a),
      conferirAoAbrir: true,
    });
    servico.iniciar();
    const rodar = (ms: number) =>
      tarefas
        .filter((t) => t.ativa && t.ms === ms)
        .forEach((t) => {
          t.ativa = false;
          t.fn();
        });
    return { atualizador, emitir, tarefas, avisos, servico, rodar };
  }

  it('ao abrir, procura na hora e avisa a tela que está procurando', async () => {
    const { atualizador, servico, rodar } = abrir();
    expect(servico.estado()).toEqual({ estado: 'procurando' });
    rodar(0);
    await Promise.resolve();
    expect(atualizador.checkForUpdates).toHaveBeenCalledTimes(1);
  });

  it('sem versão nova, libera a entrada', () => {
    const { emitir, servico } = abrir();
    emitir('update-not-available', { version: '1.2.30' });
    expect(servico.estado()).toEqual({ estado: 'nenhuma' });
  });

  it('sem internet (erro ao procurar), libera a entrada', () => {
    const { emitir, servico } = abrir();
    emitir('error', new Error('net::ERR_INTERNET_DISCONNECTED'));
    expect(servico.estado()).toEqual({ estado: 'nenhuma' });
  });

  it('servidor que não responde em 10 segundos não prende a dona do lado de fora', () => {
    const { servico, rodar } = abrir();
    rodar(10_000);
    expect(servico.estado()).toEqual({ estado: 'nenhuma' });
  });

  it('com versão nova ao abrir, o download e a versão pronta são obrigatórios', () => {
    const { emitir, avisos, rodar } = abrir();
    emitir('update-available', { version: '1.2.31' });
    emitir('download-progress', { percent: 35 });
    rodar(10_000); // o limite dos 10 segundos não solta um download que já começou
    emitir('update-downloaded', { version: '1.2.31' });
    expect(avisos).toEqual([
      { estado: 'procurando' },
      { estado: 'baixando', percentual: 0, obrigatoria: true },
      { estado: 'baixando', percentual: 35, obrigatoria: true },
      { estado: 'pronta', versao: '1.2.31', obrigatoria: true },
    ]);
  });

  it('versão já baixada antes (guardada no computador) aparece pronta e obrigatória', () => {
    const { emitir, servico } = abrir();
    emitir('update-downloaded', { version: '1.2.31' });
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.31', obrigatoria: true });
  });

  it('erro no meio do download obrigatório libera a entrada (com o aviso de erro)', () => {
    const { emitir, servico } = abrir();
    emitir('update-available', { version: '1.2.31' });
    emitir('error', new Error('falhou'));
    expect(servico.estado()).toEqual({ estado: 'erro' });
  });

  it('download parado por 2 minutos libera a entrada', () => {
    const { emitir, servico, rodar } = abrir();
    emitir('update-available', { version: '1.2.31' });
    emitir('download-progress', { percent: 10 });
    rodar(120_000);
    expect(servico.estado()).toEqual({ estado: 'erro' });
  });

  it('download andando não é dado como parado', () => {
    const { emitir, servico, tarefas, rodar } = abrir();
    emitir('update-available', { version: '1.2.31' });
    emitir('download-progress', { percent: 10 });
    emitir('download-progress', { percent: 20 });
    // Cada andamento troca o vigia: só o último continua valendo.
    expect(tarefas.filter((t) => t.ativa && t.ms === 120_000)).toHaveLength(1);
    emitir('update-downloaded', { version: '1.2.31' });
    rodar(120_000);
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.31', obrigatoria: true });
  });

  it('versão achada DEPOIS de entrar não é obrigatória (só a faixa, como antes)', () => {
    const { emitir, servico } = abrir();
    emitir('update-not-available', {});
    emitir('update-available', { version: '1.2.31' });
    expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 0 });
    emitir('update-downloaded', { version: '1.2.31' });
    expect(servico.estado()).toEqual({ estado: 'pronta', versao: '1.2.31' });
  });

  it('sem a opção (Corona Vendas), nada muda: confere depois de uns segundos e nunca obriga', () => {
    const { atualizador, emitir } = atualizadorDeMentira();
    const { relogio, tarefas } = relogioDeMentira();
    const servico = new ServicoDeAtualizacao({
      atualizador,
      endereco: 'https://203.0.113.10',
      relogio,
      aoMudar: () => undefined,
    });
    servico.iniciar();
    expect(servico.estado()).toEqual({ estado: 'nenhuma' });
    expect(tarefas[0]!.ms).toBe(20_000);
    emitir('update-available', { version: '1.2.31' });
    expect(servico.estado()).toEqual({ estado: 'baixando', percentual: 0 });
  });
});
