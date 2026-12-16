import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  delete (globalThis as { corona?: unknown }).corona;
  vi.resetModules();
});

function abrirEm(idioma: 'es' | 'pt') {
  (globalThis as { corona?: unknown }).corona = { lerIdioma: () => idioma };
  vi.resetModules();
}

/** Letras e palavras que só existem em português (ou que o glossário troca em espanhol: vendedor → representante). */
const PORTUGUES =
  /[ãõç]|(?<!\p{L})(com|sem|só|do|das|ao|aos|na|nas|em|um|uma|ou|não|você|foi|foram|já|até|há|estão|nenhum|nenhuma|produtos?|peças?|vendedor(es)?|situa\p{L}*|relatórios?|usuários?|preços?|dinheiro|devoluç\p{L}*|receita|pelos?|pela|seu|sua|mais|cadastr\p{L}*|fornecedor(es)?|recebid[oa]s?|gerad[oa]s?|parcelas?|dias de atraso)(?!\p{L})/iu;

/** Campos da definição que não são texto de tela. */
const NAO_E_TEXTO = new Set([
  'valor',
  'chave',
  'nome',
  'campo',
  'tipo',
  'filtro',
  'filtros',
  'abre',
  'grupo',
  'fichaDaMaleta',
  'operacao',
  'convertido',
  'embaixoDe',
  'totaisDeValor',
  'linhasDoTotal',
  'totais',
  'id',
]);

/** Todos os textos de tela de uma definição; em `rotulosDosTotais` toda chave é um total, então todo valor é texto. */
function textos(def: unknown, caminho: string, saida: [string, string][] = []): [string, string][] {
  if (typeof def === 'string') saida.push([caminho, def]);
  else if (Array.isArray(def)) def.forEach((d, i) => textos(d, `${caminho}[${i}]`, saida));
  else if (typeof def === 'object' && def !== null) {
    for (const [k, v] of Object.entries(def)) {
      if (k === 'rotulosDosTotais') {
        for (const [chave, rotulo] of Object.entries(v as Record<string, string>))
          saida.push([`${caminho}.${k}.${chave}`, rotulo]);
      } else if (!NAO_E_TEXTO.has(k)) textos(v, `${caminho}.${k}`, saida);
    }
  }
  return saida;
}

/** Os rótulos de total que o servidor escreve, lidos do próprio código da API. */
function rotulosDeTotalDoServidor(): string[] {
  const raiz = fileURLToPath(
    new URL(
      '../../../../../backend/src/main/java/br/com/coronasemijoias/api/relatorios',
      import.meta.url,
    ),
  );
  const chamada =
    /(?:\b(?:contagem|soma|somaDe|pecas|total|emTresMoedas)\(\s*(?:"[^"]*"|MotorDeRelatorio\.TODOS|TODOS)|new Total\("[^"]*"|\bfaixa\("[ABC]")\s*,\s*"([^"]+)"/g;
  const achados = new Set<string>();
  for (const arquivo of readdirSync(raiz).filter((a) => a.endsWith('.java'))) {
    for (const m of readFileSync(join(raiz, arquivo), 'utf8').matchAll(chamada)) achados.add(m[1]!);
  }
  return [...achados];
}

describe('Informes em espanhol: nada em português (revisão 2, item 3.1)', () => {
  it('nenhuma definição de informe mostra texto em português', async () => {
    abrirEm('es');
    const { RELATORIOS } = await import('../nucleo/relatorios');
    const emPortugues: string[] = [];
    for (const [nome, def] of Object.entries(RELATORIOS)) {
      const todos = textos(def, nome);
      for (const acao of def.acoes ?? []) todos.push([`${nome}.acao`, acao.titulo({})]);
      for (const [onde, t] of todos) if (PORTUGUES.test(t)) emPortugues.push(`${onde}: ${t}`);
    }
    expect(emPortugues).toEqual([]);
  });

  it('todo rótulo de total que o servidor manda tem tradução', async () => {
    abrirEm('es');
    const { doServidor } = await import('./es/valores-do-servidor');
    const rotulos = rotulosDeTotalDoServidor();
    expect(rotulos.length).toBeGreaterThan(100);
    const emPortugues = rotulos.filter((r) => PORTUGUES.test(doServidor(r)));
    expect(emPortugues).toEqual([]);
  });

  it('os totais lidos do servidor saem em espanhol', async () => {
    abrirEm('es');
    const { lerRelatorio } = await import('../nucleo/relatorios');
    const total = (chave: string, rotulo: string) => ({ chave, rotulo, quantidade: 4 });
    const lido = lerRelatorio(
      {
        itens: [],
        totais: [
          total('todos', 'Produtos sem código de barras'),
          total('com-codigo-do-fornecedor', 'Com código do fornecedor'),
          total('so-codigo-da-loja', 'Só com código da loja'),
        ],
      },
      'sem-codigo-de-barras',
    );
    expect(lido.totais.map((t) => t.rotulo)).toEqual([
      'Productos sin código de barras',
      'Con código del proveedor',
      'Solo con código de la tienda',
    ]);
    expect(lerRelatorio({ itens: [] }, 'sem-foto').totais[0]?.rotulo).toBe('Productos sin foto');
  });

  it('traduzir não mexe nos nomes de campo, filtros e totais usados pelo programa', async () => {
    const estrutura = async (idioma: 'es' | 'pt') => {
      abrirEm(idioma);
      const { RELATORIOS } = await import('../nucleo/relatorios');
      return Object.values(RELATORIOS).map((d) => ({
        nome: d.nome,
        filtros: d.filtros,
        colunas: d.colunas.map((c) => c.chave),
        extras: d.extras?.map((e) => e.chave),
        acoes: d.acoes?.map((x) => [x.abre, x.filtro, x.campo]),
        abas: d.abas?.map((x) => [x.id, x.totais]),
        totaisDeValor: d.totaisDeValor,
        chavesDosTotais: Object.keys(d.rotulosDosTotais ?? {}),
      }));
    };
    expect(await estrutura('es')).toEqual(await estrutura('pt'));
  });

  it('os casos da revisão 2 aparecem em espanhol', async () => {
    abrirEm('es');
    const { RELATORIOS } = await import('../nucleo/relatorios');
    expect(RELATORIOS['sem-codigo-de-barras'].itens).toEqual({
      um: 'producto',
      varios: 'productos',
    });
    expect(RELATORIOS['controle-auditoria'].colunas.map((c) => c.titulo)).not.toContain('Situação');
    expect(RELATORIOS['controle-computadores'].colunas.map((c) => c.titulo)).toContain('Estado');
  });

  it('os valores conhecidos que o servidor escreve nas linhas saem em espanhol', async () => {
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
    const acesso = prepararLinha(
      'controle-acessos',
      { aplicativo: 'Corona Gestão', resultadoNaTela: 'Senha errada', pessoa: 'João' },
      opcoes,
    );
    expect(acesso).toMatchObject({
      aplicativo: 'Corona Gestión',
      resultadoNaTela: 'Contraseña incorrecta',
      pessoaNaTela: 'João',
    });
    expect(
      prepararLinha(
        'controle-computadores',
        { situacaoNaTela: 'Esperando a sua liberação', vendedor: 'Conceição' },
        opcoes,
      ),
    ).toMatchObject({ situacaoNaTela: 'Esperando su habilitación', vendedor: 'Conceição' });
    expect(
      prepararLinha(
        'controle-auditoria',
        {
          origem: 'COMANDO',
          quem: 'Pelo servidor',
          oQueFoi: 'Restrição do vendedor alterada',
          area: 'Vendedor',
          antes: 'Restrição: sem valor; Ativo: Não',
          depois: 'Restrição: Atraso; Ativo: Sim',
        },
        opcoes,
      ),
    ).toMatchObject({
      quem: 'Por el servidor',
      oQueFoi: 'Restricción del representante cambiada',
      area: 'Representante',
      antes: 'Restricción: sin valor; Activo: No',
      depois: 'Restricción: Atraso; Activo: Sí',
    });
    expect(
      prepararLinha('alteracoes-de-produtos', { descricao: 'Custo alterado' }, opcoes).descricao,
    ).toBe('Costo cambiado');
    expect(
      prepararLinha(
        'resultado-das-importacoes',
        { tipoNaTela: 'Fotos em massa', resultadoNaTela: 'Já existia' },
        opcoes,
      ),
    ).toMatchObject({ tipoNaTela: 'Fotos en masa', resultadoNaTela: 'Ya existía' });
    expect(
      prepararLinha(
        'financeiro-resultado',
        { chave: 'RESULTADO', titulo: 'Resultado do período', valorEmReais: '-1.00' },
        opcoes,
      ).tituloNaTela,
    ).toBe('Resultado del período (pérdida)');
    expect(
      prepararLinha(
        'financeiro-resultado-registros',
        { descricao: 'Falta cobrada no acerto' },
        opcoes,
      ).descricao,
    ).toBe('Faltante cobrado en el acerto');
  });

  it('em português nada muda: o que o servidor manda fica como veio', async () => {
    abrirEm('pt');
    const { lerRelatorio, prepararLinha, RELATORIOS } = await import('../nucleo/relatorios');
    expect(RELATORIOS['sem-codigo-de-barras'].itens.varios).toBe('produtos');
    expect(
      lerRelatorio(
        { itens: [], totais: [{ chave: 'todos', rotulo: 'Produtos sem código de barras' }] },
        'sem-codigo-de-barras',
      ).totais[0]?.rotulo,
    ).toBe('Produtos sem código de barras');
    const linha = { aplicativo: 'Corona Gestão', resultadoNaTela: 'Senha errada', pessoa: 'A' };
    expect(
      prepararLinha('controle-acessos', linha, {
        usuarios: [],
        categorias: [],
        fornecedores: [],
        pracas: [],
        restricoes: [],
        vendedores: [],
        semanas: [],
      }),
    ).toMatchObject(linha);
  });
});

describe('Informes de dinero con el consignado en español (issue #358, ADR-0017)', () => {
  const opciones = {
    usuarios: [],
    categorias: [],
    fornecedores: [],
    pracas: [],
    restricoes: [],
    vendedores: [],
    semanas: [],
  };

  it('los textos nuevos del detalle del resultado, con número o código en medio, salen en español', async () => {
    abrirEm('es');
    const { prepararLinha } = await import('../nucleo/relatorios');
    const descricao = (d: string) =>
      prepararLinha('financeiro-resultado-registros', { descricao: d }, opciones).descricao;
    expect(descricao('Nota do consignado acertada')).toBe('Nota del consignado acertada');
    expect(descricao('Comissão da cliente na nota 0000047-02')).toBe(
      'Comisión de la cliente en la nota 0000047-02',
    );
    expect(descricao('Falta na maleta 0003 (cobrada do representante)')).toBe(
      'Faltante en la maleta 0003 (cobrado al representante)',
    );
    expect(descricao('Falta na maleta 0003 (perda da loja)')).toBe(
      'Faltante en la maleta 0003 (pérdida de la tienda)',
    );
    expect(descricao('Falta da maleta cobrada do representante')).toBe(
      'Faltante de la maleta cobrado al representante',
    );
    expect(descricao('Custo da peça vendida (nota do consignado)')).toBe(
      'Costo de la pieza vendida (nota del consignado)',
    );
    // O acerto da nota desfeito (issue #378).
    expect(descricao('Acerto da nota desfeito')).toBe('Acerto de la nota anulado');
    expect(descricao('Custo da peça (acerto da nota desfeito)')).toBe(
      'Costo de la pieza (acerto de la nota anulado)',
    );
    expect(descricao('Estorno da comissão da cliente na nota 0000047-02')).toBe(
      'Anulación de la comisión de la cliente en la nota 0000047-02',
    );
    // Texto que a tabela não conhece fica como veio.
    expect(descricao('Comissão qualquer')).toBe('Comissão qualquer');
  });

  it('en portugués el texto del servidor no cambia', async () => {
    abrirEm('pt');
    const { prepararLinha } = await import('../nucleo/relatorios');
    expect(
      prepararLinha(
        'financeiro-resultado-registros',
        { descricao: 'Comissão da cliente na nota 0000047-02' },
        opciones,
      ).descricao,
    ).toBe('Comissão da cliente na nota 0000047-02');
  });

  it('los totales y los valores nuevos (origen, forma) salen en español', async () => {
    abrirEm('es');
    const { doServidor } = await import('./es/valores-do-servidor');
    expect(doServidor('Entrou no caixa da loja')).toBe('Entró en la caja de la tienda');
    expect(doServidor('Recebido pelo representante das clientes')).toBe(
      'Cobrado por el representante de las clientes',
    );
    expect(doServidor('Débito')).toBe('Débito');
    expect(doServidor('Crédito')).toBe('Crédito');
    const { prepararLinha } = await import('../nucleo/relatorios');
    const recebimento = prepararLinha(
      'financeiro-recebimentos',
      {
        forma: 'DEBITO',
        origem: 'CLIENTE_DO_CONSIGNADO',
        cliente: 'Rosa',
        documento: '0000047-01',
      },
      opciones,
    );
    expect(recebimento.deOndeVeioNaTela).toBe('Rosa, recibo R 0000047-01');
    expect(recebimento.formaNaTela).toBe('Débito');
    expect(
      prepararLinha(
        'financeiro-recebimentos',
        { origem: 'COBRANCA_DA_MALETA', documento: '0003' },
        opciones,
      ).deOndeVeioNaTela,
    ).toBe('Cobro del faltante de la maleta 0003');
    expect(
      prepararLinha(
        'financeiro-a-receber',
        { origem: 'NOTA_CONSIGNADO', documento: '0000047-02' },
        opciones,
      ).deOndeVeioNaTela,
    ).toBe('Nota del consignado 0000047-02');
    expect(
      prepararLinha(
        'financeiro-a-receber',
        { origem: 'FALTA_DA_MALETA', documento: '0003' },
        opciones,
      ).deOndeVeioNaTela,
    ).toBe('Faltante de la maleta 0003');
    expect(
      prepararLinha('vendas-lista', { origem: 'NOTA', documento: '0000047-02' }, opciones)
        .deOndeVeioNaTela,
    ).toBe('Nota del consignado 0000047-02');
  });

  it('las pantallas nuevas piden el período y la línea en español', async () => {
    abrirEm('es');
    const { TEXTOS_RELATORIOS } = await import('../textos-relatorios');
    expect(TEXTOS_RELATORIOS.filtros.escolhaOPeriodo).toBe('Elija el período.');
    expect(TEXTOS_RELATORIOS.filtros.escolhaALinha).toBe('Elija la línea del resultado.');
    const { RELATORIOS } = await import('../nucleo/relatorios');
    expect(RELATORIOS['financeiro-recebimentos'].colunas.map((c) => c.titulo)).toContain(
      'De dónde vino',
    );
    expect(RELATORIOS['financeiro-recebimentos'].rotulosDosTotais?.entrouNoCaixa).toBe(
      'Entró en la caja de la tienda',
    );
  });
});
