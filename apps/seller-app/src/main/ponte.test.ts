import type { IpcMainInvokeEvent } from 'electron';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CANAIS, FUNCOES_DA_PONTE } from '../shared/ponte';

const exposto: Record<string, unknown> = {};
const invocar = vi.fn();
const ouvintes = new Map<string, (...args: unknown[]) => void>();
const manipuladores = new Map<string, (e: IpcMainInvokeEvent, ...args: unknown[]) => unknown>();

vi.mock('electron', () => ({
  contextBridge: {
    exposeInMainWorld: (nome: string, valor: unknown) => {
      exposto[nome] = valor;
    },
  },
  ipcRenderer: {
    invoke: (...args: unknown[]) => invocar(...args) as unknown,
    on: (canal: string, fn: (...args: unknown[]) => void) => {
      ouvintes.set(canal, fn);
    },
    removeListener: (canal: string) => {
      ouvintes.delete(canal);
    },
  },
  ipcMain: {
    handle: (canal: string, fn: (e: IpcMainInvokeEvent, ...args: unknown[]) => unknown) => {
      manipuladores.set(canal, fn);
    },
  },
}));

beforeEach(() => {
  invocar.mockReset();
  ouvintes.clear();
  manipuladores.clear();
});

describe('ponte (preload)', () => {
  it('expõe só a lista fixa de funções, e nada mais', async () => {
    await import('../preload/index');
    const ponte = exposto['corona'] as Record<string, unknown>;
    expect(Object.keys(ponte).sort()).toEqual([...FUNCOES_DA_PONTE].sort());
    for (const nome of FUNCOES_DA_PONTE) expect(typeof ponte[nome]).toBe('function');
  });

  it('só expõe a ponte com o nome "corona"', async () => {
    await import('../preload/index');
    expect(Object.keys(exposto)).toEqual(['corona']);
  });

  it('o ouvinte da sessão recebe só o aviso limpo, nunca o evento do Electron', async () => {
    await import('../preload/index');
    const ponte = exposto['corona'] as {
      aoMudarASessao: (f: (a: unknown) => void) => () => void;
    };
    const recebido = vi.fn();
    const cancelar = ponte.aoMudarASessao(recebido);
    const escuta = ouvintes.get(CANAIS.sessaoMudou);
    escuta?.({ sender: 'objeto-do-electron' }, { estado: 'fora', extra: 'não passa' });
    expect(recebido).toHaveBeenCalledWith({ estado: 'fora' });
    cancelar();
    expect(ouvintes.has(CANAIS.sessaoMudou)).toBe(false);
  });
});

describe('atualização automática na ponte', () => {
  it('o ouvinte recebe o estado de agora e as mudanças, só limpos, e para de ouvir ao cancelar', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue({ estado: 'pronta', versao: '1.0.1', extra: 'não passa' });
    const ponte = exposto['corona'] as {
      aoMudarAAtualizacao: (f: (a: unknown) => void) => () => void;
    };
    const recebido = vi.fn();
    const cancelar = ponte.aoMudarAAtualizacao(recebido);
    await vi.waitFor(() =>
      expect(recebido).toHaveBeenCalledWith({ estado: 'pronta', versao: '1.0.1' }),
    );
    expect(invocar).toHaveBeenCalledWith(CANAIS.atualizacaoEstado);
    ouvintes.get(CANAIS.atualizacaoMudou)?.({ sender: 'x' }, { estado: 'nenhuma' });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'nenhuma' });
    cancelar();
    expect(ouvintes.has(CANAIS.atualizacaoMudou)).toBe(false);
  });

  it('o aviso limpo guarda só os campos conhecidos de cada estado (percentual limitado de 0 a 100)', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue({ estado: 'nenhuma' });
    const ponte = exposto['corona'] as {
      aoMudarAAtualizacao: (f: (a: unknown) => void) => () => void;
    };
    const recebido = vi.fn();
    ponte.aoMudarAAtualizacao(recebido);
    const escuta = ouvintes.get(CANAIS.atualizacaoMudou)!;
    escuta({}, { estado: 'baixando', percentual: 45.4, extra: 'x' });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'baixando', percentual: 45 });
    escuta({}, { estado: 'baixando', percentual: 900 });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'baixando', percentual: 100 });
    escuta({}, { estado: 'baixando', percentual: 'abc' });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'baixando', percentual: 0 });
    escuta({}, { estado: 'erro', motivo: 'ERR_SECRETO' });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'erro' });
    escuta({}, { estado: 'qualquer-coisa' });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'nenhuma' });
  });

  it('"Atualizar agora": a ponte só pede, e o processo principal só atende a janela do app', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue(true);
    const ponte = exposto['corona'] as { instalarAtualizacao: () => Promise<void> };
    await ponte.instalarAtualizacao();
    expect(invocar).toHaveBeenCalledWith(CANAIS.atualizacaoInstalar);

    const { registrarAtualizacao } = await import('./ipc');
    const servico = {
      estado: () => ({ estado: 'pronta', versao: '1.3.3' }),
      instalarAgora: vi.fn(() => Promise.resolve(true)),
    };
    registrarAtualizacao(servico as never, () => true);
    await expect(
      manipuladores.get(CANAIS.atualizacaoInstalar)!({} as IpcMainInvokeEvent),
    ).resolves.toBe(true);
    expect(servico.instalarAgora).toHaveBeenCalledTimes(1);

    manipuladores.clear();
    servico.instalarAgora.mockClear();
    registrarAtualizacao(servico as never, () => false);
    await expect(
      Promise.resolve(manipuladores.get(CANAIS.atualizacaoInstalar)!({} as IpcMainInvokeEvent)),
    ).rejects.toThrow('Chamada recusada.');
    expect(servico.instalarAgora).not.toHaveBeenCalled();
  });

  it('o processo principal só responde o estado da atualização para a janela do app', async () => {
    const { registrarAtualizacao } = await import('./ipc');
    const servico = { estado: () => ({ estado: 'nenhuma' }) };
    registrarAtualizacao(servico as never, () => true);
    const aceita = manipuladores.get(CANAIS.atualizacaoEstado)!;
    await expect(aceita({} as IpcMainInvokeEvent)).resolves.toEqual({ estado: 'nenhuma' });
    manipuladores.clear();
    registrarAtualizacao(servico as never, () => false);
    await expect(
      manipuladores.get(CANAIS.atualizacaoEstado)!({} as IpcMainInvokeEvent),
    ).rejects.toThrow('Chamada recusada.');
  });
});

describe('estado do envio na ponte (tarefa 5.6)', () => {
  it('o ouvinte recebe só contadores, sim/não e datas, e para de ouvir ao cancelar', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue({
      comInternet: true,
      enviando: false,
      aguardando: 2,
      vendasAguardando: 1,
      recusadas: 0,
      dadosAte: '2026-11-12T13:00:00.000Z',
      naoConseguiuEnviar: false,
      token: 'não passa',
      caminho: 'C:/dados/banco.sqlite',
    });
    const ponte = exposto['corona'] as {
      aoMudarASincronizacao: (f: (a: unknown) => void) => () => void;
    };
    const recebido = vi.fn();
    const cancelar = ponte.aoMudarASincronizacao(recebido);
    await vi.waitFor(() =>
      expect(recebido).toHaveBeenCalledWith({
        comInternet: true,
        enviando: false,
        aguardando: 2,
        vendasAguardando: 1,
        recusadas: 0,
        dadosAte: '2026-11-12T13:00:00.000Z',
        naoConseguiuEnviar: false,
        prazo: { situacao: 'EM_DIA', diasRestantes: 0, motivo: null },
        fotosBaixadas: 0,
        fotosTotal: 0,
        appDesatualizado: false,
      }),
    );
    expect(invocar).toHaveBeenCalledWith(CANAIS.sincronizacaoEstado);
    ouvintes.get(CANAIS.sincronizacaoMudou)?.(
      { sender: 'x' },
      { comInternet: false, aguardando: 3, clienteId: '0190-x' },
    );
    expect(JSON.stringify(recebido.mock.lastCall)).not.toMatch(/clienteId|0190/);
    expect(recebido).toHaveBeenLastCalledWith(
      expect.objectContaining({ comInternet: false, aguardando: 3 }),
    );
    cancelar();
    expect(ouvintes.has(CANAIS.sincronizacaoMudou)).toBe(false);
  });

  it('o processo principal só responde o estado do envio para a janela do app', async () => {
    const { registrarSincronizacao } = await import('./ipc');
    const motor = { estado: () => ({ aguardando: 0 }) };
    registrarSincronizacao(motor as never, () => false);
    await expect(
      manipuladores.get(CANAIS.sincronizacaoEstado)!({} as IpcMainInvokeEvent),
    ).rejects.toThrow('Chamada recusada.');
  });
});

describe('o idioma pela ponte', () => {
  it('o processo principal só lê e grava o idioma para a janela do app, e só os dois idiomas', async () => {
    const { mkdtempSync, rmSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const { registrarIdioma } = await import('./ipc');
    const pasta = mkdtempSync(join(tmpdir(), 'corona-ponte-idioma-'));
    try {
      registrarIdioma(pasta, () => false);
      await expect(manipuladores.get(CANAIS.idiomaLer)!({} as IpcMainInvokeEvent)).rejects.toThrow(
        'Chamada recusada.',
      );
      await expect(
        manipuladores.get(CANAIS.idiomaGravar)!({} as IpcMainInvokeEvent, 'pt'),
      ).rejects.toThrow('Chamada recusada.');

      registrarIdioma(pasta, () => true);
      const ler = () => manipuladores.get(CANAIS.idiomaLer)!({} as IpcMainInvokeEvent);
      const gravar = (v: unknown) =>
        manipuladores.get(CANAIS.idiomaGravar)!({} as IpcMainInvokeEvent, v);
      await expect(ler()).resolves.toBeNull();
      await gravar('pt');
      await expect(ler()).resolves.toBe('pt');
      await gravar('klingon');
      await expect(ler()).resolves.toBe('pt');
    } finally {
      rmSync(pasta, { recursive: true, force: true });
    }
  });
});

describe('ponte (processo principal)', () => {
  const evento = {} as IpcMainInvokeEvent;

  async function registrar(confiavel = true) {
    const servico = {
      entrar: vi.fn(() => Promise.resolve({ tipo: 'entrou' })),
      trocarSenha: vi.fn(() => Promise.resolve({ tipo: 'entrou' })),
      sair: vi.fn(() => Promise.resolve()),
      estouLogado: vi.fn(() => Promise.resolve({ estado: 'fora' })),
      chamarApi: vi.fn(() => Promise.resolve({ ok: true, dados: { nome: 'Maria' } })),
    };
    const { registrarPonte } = await import('./ipc');
    registrarPonte(servico as never, () => confiavel);
    return servico;
  }

  it('registra exatamente os canais da ponte', async () => {
    await registrar();
    // Os canais de aviso (sessão e atualização) são só do processo principal para a tela; o estado da
    // atualização é registrado à parte (registrarAtualizacao) e tem teste próprio.
    const doProcessoPrincipal: string[] = [
      CANAIS.sessaoMudou,
      CANAIS.atualizacaoMudou,
      CANAIS.atualizacaoEstado,
      CANAIS.atualizacaoInstalar,
      CANAIS.sincronizacaoMudou,
      CANAIS.sincronizacaoEstado,
      // O idioma é registrado à parte (registrarIdioma) e tem teste próprio.
      CANAIS.idiomaLer,
      CANAIS.idiomaGravar,
      // Os relatórios (imprimir, PDF e WhatsApp) são registrados à parte (registrarRelatorios) e têm teste próprio.
      CANAIS.relatorioImprimir,
      CANAIS.relatorioSalvarPdf,
      CANAIS.relatorioWhatsapp,
    ];
    const esperados = Object.values(CANAIS).filter((c) => !doProcessoPrincipal.includes(c));
    expect([...manipuladores.keys()].sort()).toEqual([...esperados].sort());
  });

  it('recusa quem não é a janela do aplicativo', async () => {
    const servico = await registrar(false);
    const entrar = manipuladores.get(CANAIS.entrar);
    await expect(
      Promise.resolve(entrar?.(evento, { usuario: 'maria', senha: 'x' })),
    ).rejects.toThrow();
    expect(servico.entrar).not.toHaveBeenCalled();
  });

  it('confere o formato antes de chamar o serviço', async () => {
    const servico = await registrar();
    const entrar = manipuladores.get(CANAIS.entrar);
    const maus: unknown[] = [
      null,
      'texto',
      {},
      { usuario: 'maria' },
      { usuario: 1, senha: 'x' },
      { usuario: '', senha: 'x' },
      { usuario: 'a'.repeat(201), senha: 'x' },
      { usuario: 'maria', senha: 'x'.repeat(1001) },
      [],
    ];
    for (const mau of maus) {
      expect(await entrar?.(evento, mau)).toEqual({ tipo: 'erro-inesperado' });
    }
    expect(servico.entrar).not.toHaveBeenCalled();

    await entrar?.(evento, { usuario: 'maria', senha: 'segredo', fora: 'ignorado' });
    expect(servico.entrar).toHaveBeenCalledWith('maria', 'segredo');
  });

  it('só faz as consultas da lista fixa de operações', async () => {
    const servico = await registrar();
    const chamar = manipuladores.get(CANAIS.chamarApi);
    expect(await chamar?.(evento, { operacao: '/api/vendedor/qualquer-coisa' })).toEqual({
      ok: false,
      motivo: 'erro',
    });
    expect(await chamar?.(evento, { operacao: 'eu', url: 'http://outro.site' })).toEqual({
      ok: true,
      dados: { nome: 'Maria' },
    });
    expect(servico.chamarApi).toHaveBeenCalledTimes(1);
    expect(servico.chamarApi).toHaveBeenCalledWith({ operacao: 'eu' });
  });

  it('o serviço nunca devolve token à tela', async () => {
    await registrar();
    const respostas = await Promise.all([
      manipuladores.get(CANAIS.entrar)?.(evento, { usuario: 'maria', senha: 'x' }),
      manipuladores.get(CANAIS.estouLogado)?.(evento),
      manipuladores.get(CANAIS.chamarApi)?.(evento, { operacao: 'eu' }),
    ]);
    expect(JSON.stringify(respostas).toLowerCase()).not.toMatch(/token|bearer|authorization/);
  });
  it('os relatórios: recusam quem não é a janela, conferem o formato e só chamam a saída com o que passou', async () => {
    const { registrarRelatorios } = await import('./ipc');
    const saida = {
      imprimir: vi.fn(() => Promise.resolve({ ok: true })),
      salvarEmPdf: vi.fn(() => Promise.resolve({ ok: true })),
      prepararWhatsapp: vi.fn(() => Promise.resolve({ ok: true })),
    };
    registrarRelatorios(
      () => saida as never,
      () => false,
    );
    await expect(manipuladores.get(CANAIS.relatorioImprimir)!(evento)).rejects.toThrow(
      'Chamada recusada.',
    );
    expect(saida.imprimir).not.toHaveBeenCalled();

    registrarRelatorios(
      () => saida as never,
      () => true,
    );
    await manipuladores.get(CANAIS.relatorioImprimir)!(evento);
    expect(saida.imprimir).toHaveBeenCalledTimes(1);

    const pdf = manipuladores.get(CANAIS.relatorioSalvarPdf)!;
    await expect(pdf(evento, { nome: 42 })).resolves.toEqual({ ok: false, motivo: 'erro' });
    await pdf(evento, { nome: 'Nota de saida 0000065-32', extra: 'não passa' });
    expect(saida.salvarEmPdf).toHaveBeenCalledWith('Nota de saida 0000065-32');

    const zap = manipuladores.get(CANAIS.relatorioWhatsapp)!;
    await expect(zap(evento, { telefone: 5, mensagem: 'oi', nome: 'x' })).resolves.toEqual({
      ok: false,
      motivo: 'erro',
    });
    await expect(zap(evento, 'qualquer coisa')).resolves.toEqual({ ok: false, motivo: 'erro' });
    await zap(evento, { telefone: '(67) 99999-1234', mensagem: 'Olá', nome: 'Nota' });
    expect(saida.prepararWhatsapp).toHaveBeenCalledWith('(67) 99999-1234', 'Olá', 'Nota', false);
    await zap(evento, { telefone: null, mensagem: 'Olá', nome: 'Totais', semNumero: true });
    expect(saida.prepararWhatsapp).toHaveBeenLastCalledWith(null, 'Olá', 'Totais', true);
  });
});
