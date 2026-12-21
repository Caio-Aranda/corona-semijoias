import type { IpcMainInvokeEvent } from 'electron';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CANAIS, FUNCOES_DA_PONTE, type ResultadoDaImpressao } from '../shared/ponte';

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
      estado: () => ({ estado: 'pronta', versao: '1.2.16' }),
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

  it('a seta de fechar: a ponte só pede, e o processo principal só fecha a pedido da janela do app', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue(undefined);
    const ponte = exposto['corona'] as { fecharPrograma: () => Promise<void> };
    await ponte.fecharPrograma();
    expect(invocar).toHaveBeenCalledWith(CANAIS.fecharPrograma);

    const { registrarAtualizacao } = await import('./ipc');
    const fechar = vi.fn();
    const servico = { estado: () => ({ estado: 'nenhuma' }) };
    registrarAtualizacao(servico as never, () => true, fechar);
    await manipuladores.get(CANAIS.fecharPrograma)!({} as IpcMainInvokeEvent);
    expect(fechar).toHaveBeenCalledTimes(1);

    manipuladores.clear();
    fechar.mockClear();
    registrarAtualizacao(servico as never, () => false, fechar);
    await expect(
      Promise.resolve(manipuladores.get(CANAIS.fecharPrograma)!({} as IpcMainInvokeEvent)),
    ).rejects.toThrow('Chamada recusada.');
    expect(fechar).not.toHaveBeenCalled();
  });

  it('a ponte entrega "procurando" e a marca de obrigatória, e nada além disso', async () => {
    await import('../preload/index');
    const ponte = exposto['corona'] as {
      aoMudarAAtualizacao: (f: (a: unknown) => void) => () => void;
    };
    const recebido = vi.fn();
    invocar.mockResolvedValue({ estado: 'procurando' });
    ponte.aoMudarAAtualizacao(recebido);
    await vi.waitFor(() => expect(recebido).toHaveBeenCalledWith({ estado: 'procurando' }));
    const escuta = ouvintes.get(CANAIS.atualizacaoMudou)!;
    escuta({}, { estado: 'baixando', percentual: 12, obrigatoria: true, extra: 'x' });
    expect(recebido).toHaveBeenLastCalledWith({
      estado: 'baixando',
      percentual: 12,
      obrigatoria: true,
    });
    escuta({}, { estado: 'pronta', versao: '1.2.31', obrigatoria: 'sim' });
    expect(recebido).toHaveBeenLastCalledWith({ estado: 'pronta', versao: '1.2.31' });
    escuta({}, { estado: 'pronta', versao: '1.2.31', obrigatoria: true });
    expect(recebido).toHaveBeenLastCalledWith({
      estado: 'pronta',
      versao: '1.2.31',
      obrigatoria: true,
    });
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

describe('copiar para a área de transferência', () => {
  const evento = {} as IpcMainInvokeEvent;

  async function registrar(confiavel = true, escrever = vi.fn(() => Promise.resolve())) {
    const { registrarCopia } = await import('./ipc');
    registrarCopia(escrever, () => confiavel);
    return { escrever, copiar: manipuladores.get(CANAIS.copiarTexto)! };
  }

  it('a ponte só repassa o texto ao processo principal', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue(true);
    const ponte = exposto['corona'] as { copiarTexto: (t: string) => Promise<boolean> };
    await expect(ponte.copiarTexto('Segredo2026ab')).resolves.toBe(true);
    expect(invocar).toHaveBeenCalledWith(CANAIS.copiarTexto, 'Segredo2026ab');
  });

  it('escreve o texto e confirma', async () => {
    const { escrever, copiar } = await registrar();
    await expect(copiar(evento, 'Segredo2026ab')).resolves.toBe(true);
    expect(escrever).toHaveBeenCalledWith('Segredo2026ab');
  });

  it('só aceita texto, com tamanho limitado', async () => {
    const { escrever, copiar } = await registrar();
    for (const mau of [undefined, null, 1, {}, ['a'], '', 'x'.repeat(2001)]) {
      await expect(copiar(evento, mau)).resolves.toBe(false);
    }
    expect(escrever).not.toHaveBeenCalled();
    await expect(copiar(evento, 'x'.repeat(2000))).resolves.toBe(true);
  });

  it('recusa quem não é a janela do aplicativo', async () => {
    const { escrever, copiar } = await registrar(false);
    await expect(copiar(evento, 'Segredo2026ab')).rejects.toThrow('Chamada recusada.');
    expect(escrever).not.toHaveBeenCalled();
  });

  it('se o Windows não deixar escrever, a tela fica sabendo', async () => {
    const { copiar } = await registrar(
      true,
      vi.fn(() => Promise.reject(new Error('ocupada'))),
    );
    await expect(copiar(evento, 'Segredo2026ab')).resolves.toBe(false);
  });
});

describe('imprimir uma folha (issue 406)', () => {
  const evento = {} as IpcMainInvokeEvent;
  const FOLHA = '<!DOCTYPE html><html><body>Nota</body></html>';

  async function registrar(
    confiavel = true,
    imprimir = vi.fn<(html: string) => Promise<ResultadoDaImpressao>>(() =>
      Promise.resolve('impresso'),
    ),
  ) {
    const { registrarImpressao } = await import('./ipc');
    registrarImpressao(imprimir, () => confiavel);
    return { imprimir, chamar: manipuladores.get(CANAIS.imprimirFolha)! };
  }

  it('a ponte só repassa a folha ao processo principal', async () => {
    await import('../preload/index');
    invocar.mockResolvedValue('impresso');
    const ponte = exposto['corona'] as { imprimirFolha: (h: string) => Promise<string> };
    await expect(ponte.imprimirFolha(FOLHA)).resolves.toBe('impresso');
    expect(invocar).toHaveBeenCalledWith(CANAIS.imprimirFolha, FOLHA);
  });

  it('manda a folha para a impressão e devolve como terminou', async () => {
    const { imprimir, chamar } = await registrar(
      true,
      vi.fn(() => Promise.resolve('sem-impressora' as const)),
    );
    await expect(chamar(evento, FOLHA)).resolves.toBe('sem-impressora');
    expect(imprimir).toHaveBeenCalledWith(FOLHA);
  });

  it('só aceita uma folha HTML, com tamanho limitado', async () => {
    const { imprimir, chamar } = await registrar();
    for (const mau of [
      undefined,
      null,
      1,
      {},
      [FOLHA],
      '',
      'só texto',
      `${FOLHA}${'x'.repeat(5_000_000)}`,
    ]) {
      await expect(chamar(evento, mau)).resolves.toBe('erro');
    }
    expect(imprimir).not.toHaveBeenCalled();
  });

  it('recusa quem não é a janela do aplicativo', async () => {
    const { imprimir, chamar } = await registrar(false);
    await expect(chamar(evento, FOLHA)).rejects.toThrow('Chamada recusada.');
    expect(imprimir).not.toHaveBeenCalled();
  });

  it('se a impressão quebrar, a tela recebe "erro" e não uma exceção', async () => {
    const { chamar } = await registrar(
      true,
      vi.fn(() => Promise.reject(new Error('quebrou'))),
    );
    await expect(chamar(evento, FOLHA)).resolves.toBe('erro');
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
      CANAIS.fecharPrograma,
      // Copiar é registrado à parte (registrarCopia) e tem teste próprio.
      CANAIS.copiarTexto,
      // Imprimir também (registrarImpressao), com teste próprio.
      CANAIS.imprimirFolha,
      // O idioma é registrado à parte (registrarIdioma), com ipcMain.on.
      CANAIS.idiomaLer,
      CANAIS.idiomaGuardar,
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
    expect(await chamar?.(evento, { operacao: '/api/dona/qualquer-coisa' })).toEqual({
      ok: false,
      motivo: 'erro',
    });
    expect(await chamar?.(evento, { operacao: 'eu', url: 'http://outro.site' })).toEqual({
      ok: true,
      dados: { nome: 'Maria' },
    });
    expect(servico.chamarApi).toHaveBeenCalledTimes(1);
    expect(servico.chamarApi).toHaveBeenCalledWith('eu', undefined);
  });

  it('confere os dados de cada operação antes de chamar o serviço', async () => {
    const servico = await registrar();
    const chamar = manipuladores.get(CANAIS.chamarApi);
    const id = '8f14e45f-ceea-4672-a1b9-3a1a0f7c4d11';
    // id que não é identificador, perfil inventado e página fora do limite: recusados.
    for (const pedido of [
      { operacao: 'usuarios.desativar', parametros: { id: '../../x' } },
      { operacao: 'usuarios.criar', parametros: { nome: 'A', login: 'a', perfil: 'DONA' } },
      { operacao: 'usuarios.listar', parametros: { tamanho: 5000 } },
      { operacao: 'cotacao.converter', parametros: { valorEmReais: '1e5' } },
    ]) {
      expect(await chamar?.(evento, pedido)).toEqual({ ok: false, motivo: 'erro' });
    }
    expect(servico.chamarApi).not.toHaveBeenCalled();
    await chamar?.(evento, { operacao: 'usuarios.desativar', parametros: { id } });
    expect(servico.chamarApi).toHaveBeenCalledWith('usuarios.desativar', { id });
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
});
