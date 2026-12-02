import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * O que o servidor grava em português e a tela mostra (revisão 3, achados 1.3, 1.7 e 1.8). Os testes leem o código da API: se
 * alguém criar uma ação de auditoria, uma categoria do caixa ou um campo novo e esquecer da tradução, o teste falha e diz qual.
 */

afterEach(() => {
  delete (globalThis as { corona?: unknown }).corona;
  vi.resetModules();
});

function abrirEm(idioma: 'es' | 'pt') {
  (globalThis as { corona?: unknown }).corona = { lerIdioma: () => idioma };
  vi.resetModules();
}

const API = fileURLToPath(
  new URL('../../../../../backend/src/main/java/br/com/coronasemijoias/api/', import.meta.url),
);
const MIGRACOES = fileURLToPath(
  new URL('../../../../../backend/src/main/resources/db/migration/', import.meta.url),
);

function arquivosJava(pasta: string, achados: string[] = []): string[] {
  for (const e of readdirSync(pasta, { withFileTypes: true })) {
    const caminho = join(pasta, e.name);
    if (e.isDirectory()) arquivosJava(caminho, achados);
    else if (e.name.endsWith('.java')) achados.push(caminho);
  }
  return achados;
}

/** Pares "código", "texto" de cada chamada `acoes(...)`, `areas(...)`, `campos(...)` e `valoresEmCaixaAlta(...)` do dicionário da API. */
function dicionarioDaAuditoria(): Record<string, [string, string][]> {
  const fonte = readFileSync(join(API, 'relatorios/TextoDaAuditoria.java'), 'utf8');
  const saida: Record<string, [string, string][]> = {};
  for (const m of fonte.matchAll(/^\s+(acoes|areas|campos|valoresEmCaixaAlta)\(([^;]*?)\);/gms)) {
    const textos = [...m[2]!.matchAll(/"([^"]*)"/g)].map((t) => t[1]!);
    for (let i = 0; i + 1 < textos.length; i += 2)
      (saida[m[1]!] ??= []).push([textos[i]!, textos[i + 1]!]);
  }
  return saida;
}

/** As ações e tabelas que o código da API manda para a auditoria (`auditoria.registrar(...)`, `auditar(...)`). */
function acoesETabelasGravadas(): { acoes: Set<string>; tabelas: Set<string> } {
  const acoes = new Set<string>();
  const tabelas = new Set<string>();
  for (const arquivo of arquivosJava(API)) {
    const fonte = readFileSync(arquivo, 'utf8');
    for (const m of fonte.matchAll(
      /auditoria\.registrar\(\s*(?:Ator\.\w+(?:\([^()]*(?:\([^()]*\))?[^()]*\))?|ator|central)\s*,\s*([^;]*?),\s*"([a-z_]+)"/gs,
    )) {
      for (const c of m[1]!.matchAll(/"([A-Z][A-Z0-9_]{5,})"/g)) acoes.add(c[1]!);
      tabelas.add(m[2]!);
    }
    for (const m of fonte.matchAll(/\bauditar\(\s*"([A-Z_]{6,})"/g)) acoes.add(m[1]!);
    for (const m of fonte.matchAll(/mudarAtiva\([^)]*,\s*"([A-Z_]{6,})"\)/g)) acoes.add(m[1]!);
    for (const m of fonte.matchAll(/"(CLIENTE_(?:CRIADO|ALTERADO)_PEL[AO]_[A-Z]+)"/g))
      acoes.add(m[1]!);
  }
  return { acoes, tabelas };
}

describe('Auditoria: tudo o que o servidor grava tem texto da loja e espanhol', () => {
  it('toda ação e todo tipo de registro gravados pela API estão no dicionário do servidor', () => {
    const d = dicionarioDaAuditoria();
    const conhecidas = new Set(d.acoes!.map(([c]) => c));
    const tabelasConhecidas = new Set(d.areas!.map(([c]) => c));
    const { acoes, tabelas } = acoesETabelasGravadas();
    expect(acoes.size).toBeGreaterThan(60);
    // "MANTIDA" é o valor de um "?:" no código (decisão da dona), não uma ação.
    expect([...acoes].filter((a) => a !== 'MANTIDA' && !conhecidas.has(a)).sort()).toEqual([]);
    expect([...tabelas].filter((t) => !tabelasConhecidas.has(t)).sort()).toEqual([]);
  });

  it('todo texto do dicionário do servidor tem tradução em espanhol (ação, registro, campo e valor)', async () => {
    abrirEm('es');
    const { TABELAS_DO_SERVIDOR: t } = await import('./es/valores-do-servidor');
    const d = dicionarioDaAuditoria();
    const semTraducao: string[] = [];
    const confere = (tipo: string, tabela: Record<string, string>, pares: [string, string][]) => {
      for (const [codigo, texto] of pares)
        if (!Object.hasOwn(tabela, texto)) semTraducao.push(`${tipo} ${codigo}: "${texto}"`);
    };
    confere('ação', t.ACOES, d.acoes!);
    confere('registro', t.AREAS, d.areas!);
    confere('campo', t.CAMPOS, d.campos!);
    // "Sim", "Não" e "sem valor" têm a tabela própria; os valores em CAIXA_ALTA, esta.
    confere('valor', t.VALORES_DO_CAMPO, d.valoresEmCaixaAlta!);
    expect(semTraducao).toEqual([]);
  });

  it('as ações novas aparecem em espanhol, sem "Acerto nota registrado" nem "Total pecas"', async () => {
    abrirEm('es');
    const { prepararLinha } = await import('../nucleo/relatorios');
    const opcoes = {
      usuarios: [],
      categorias: [],
      fornecedores: [],
      pracas: [],
      restricoes: [],
      vendedores: [],
      semanas: [],
    };
    const linha = prepararLinha(
      'controle-auditoria',
      {
        origem: 'API',
        quem: 'Dona dos Testes',
        oQueFoi: 'Acerto da nota registrado',
        area: 'Acerto da nota',
        antes: null,
        depois: 'Nota: 0000047-01; Bruto: 720.00; Total de peças: 3; Situação: Rascunho',
      },
      opcoes,
    );
    expect(linha).toMatchObject({
      oQueFoi: 'Acerto de la nota registrado',
      area: 'Acerto de la nota',
      depois: 'Nota: 0000047-01; Bruto: 720.00; Total de piezas: 3; Estado: Borrador',
    });
  });
});

describe('Caixa: as categorias que o sistema cria e os textos dos lançamentos automáticos', () => {
  /** Os nomes que a API grava sozinha: categorias das migrações e das constantes, e as descrições fixas dos lançamentos. */
  function nomesDoCaixaDoSistema(): string[] {
    const nomes = new Set<string>();
    for (const arquivo of readdirSync(MIGRACOES).filter((a) => a.endsWith('.sql'))) {
      const sql = readFileSync(join(MIGRACOES, arquivo), 'utf8');
      for (const m of sql.matchAll(/'([^']+)',\s*'(?:ENTRADA|SAIDA)',\s*true/g)) nomes.add(m[1]!);
      for (const m of sql.matchAll(/SET nome = '([^']+)' WHERE sistema/g)) nomes.add(m[1]!);
    }
    const caixa = readFileSync(join(API, 'caixa/ServicoDeCaixa.java'), 'utf8');
    for (const m of caixa.matchAll(/static final String CATEGORIA_\w+ = "([^"]+)"/g))
      nomes.add(m[1]!);
    for (const m of caixa.matchAll(/"((?:Estorno de|Recebimento d|Pagamento a|Cobrança d)[^"]*)"/g))
      nomes.add(m[1]!);
    return [...nomes];
  }

  it('todo nome que a API cria sozinha no caixa sai em espanhol', async () => {
    abrirEm('es');
    const { doCaixa } = await import('./es/valores-do-servidor');
    const nomes = nomesDoCaixaDoSistema();
    expect(nomes).toContain('Cobrança de falta da maleta');
    expect(nomes).toContain('Pagamento a fornecedor');
    expect(nomes.length).toBeGreaterThan(8);
    const sem = nomes.filter((n) => doCaixa(n) === n || /[ãõç]/.test(doCaixa(n)));
    expect(sem).toEqual([]);
  });

  it('em português nada muda, e o nome que a dona digitou nunca é traduzido', async () => {
    abrirEm('pt');
    const pt = await import('./es/valores-do-servidor');
    expect(pt.doCaixa('Cobrança de falta da maleta')).toBe('Cobrança de falta da maleta');
    abrirEm('es');
    const es = await import('./es/valores-do-servidor');
    expect(es.doCaixa('Cobrança de falta da maleta')).toBe('Cobro de faltante de la maleta');
    expect(es.doCaixa('Venda de bijuteria da feira')).toBe('Venda de bijuteria da feira');
  });

  it('a linha de categoria do informe "Flujo de la caja" traduz só as do sistema', async () => {
    abrirEm('es');
    const { linhaDoServidor } = await import('./es/valores-do-servidor');
    expect(
      linhaDoServidor('financeiro-resultado', { chave: 'CAIXA', titulo: 'Pagamento a fornecedor' })
        .titulo,
    ).toBe('Pago a proveedor');
    expect(
      linhaDoServidor('financeiro-resultado', { chave: 'CAIXA', titulo: 'Feira da Dona' }).titulo,
    ).toBe('Feira da Dona');
  });
});

describe('Panel de la semana e botões de nova tentativa em espanhol', () => {
  it('o que fazer quando hoje não cai em nenhuma semana vem em espanhol, dizendo onde cadastrar', async () => {
    abrirEm('es');
    const { mensagemDeCampo } = await import('./erros');
    const texto = mensagemDeCampo(
      'Não há semana cadastrada para hoje. Cadastre a semana em Cadastros › Semanas ou escolha outra na lista.',
    );
    expect(texto).toContain('Registre la semana en Registros › Semanas');
    expect(texto).not.toMatch(/[ãõç]|Escolha|Cadastre/);
  });

  it('o servidor manda a mensagem nova, com "representante" e dizendo onde cadastrar', () => {
    const fonte = readFileSync(join(API, 'relatorios/ConsultasDoPainelSemanal.java'), 'utf8');
    expect(fonte).toContain('Cadastre a semana em Cadastros › Semanas ou escolha outra na lista.');
    expect(/AVISO_DA_PREVIA = "[^"]*vendedor/.test(fonte)).toBe(false);
    expect(fonte).toContain('inclui o que o representante ainda não acertou');
  });

  it('o aviso da prévia do painel em espanhol não mostra o texto em português do servidor', async () => {
    abrirEm('es');
    const { TEXTOS_DO_PAINEL } = await import('../textos-painel');
    expect(
      TEXTOS_DO_PAINEL.avisoDaPrevia(
        'A prévia é de hoje: inclui o que o representante ainda não acertou.',
      ),
    ).toBe(
      'Vista previa: todavía no es el acerto. Los números pueden cambiar hasta que se cierre el acerto.',
    );
    abrirEm('pt');
    const pt = await import('../textos-painel');
    expect(pt.TEXTOS_DO_PAINEL.avisoDaPrevia('Texto do servidor.')).toBe('Texto do servidor.');
  });
});
