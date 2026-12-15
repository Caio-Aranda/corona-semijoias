import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chamarApi, novoId } from './apoio';

const aqui = dirname(fileURLToPath(import.meta.url));

/** O dia de hoje no horário de Brasília (AAAA-MM-DD); pelo UTC, depois das 21h já seria amanhã. */
export const hojeNaLoja = (): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());

/** Guarda a tabela "esperado x tela x API x banco" em testes-e2e/resultados (fora do repositório). */
export function guardarTabela(nome: string, tabela: unknown): void {
  const pasta = join(aqui, 'resultados');
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, `${nome}.json`), JSON.stringify(tabela, null, 1));
}

/** Consulta o banco descartável do e2e (somente leitura) e devolve as linhas como listas de texto. */
export function consultaNoBanco(sql: string): string[][] {
  const r = spawnSync(
    'docker',
    [
      'compose',
      '-f',
      join(aqui, 'docker-compose.yml'),
      'exec',
      '-T',
      'postgres',
      'psql',
      '-U',
      'e2e_admin',
      '-d',
      'corona_e2e',
      '-v',
      'ON_ERROR_STOP=1',
      '-q',
      '-t',
      '-A',
      '-F',
      '~',
    ],
    { input: sql, encoding: 'utf8', shell: process.platform === 'win32' },
  );
  if (r.status !== 0) throw new Error(`Consulta falhou: ${r.stderr}`);
  return r.stdout
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('~'));
}

/** Centavos inteiros de "1234.56" (o teste calcula tudo em centavos, nunca em número com vírgula). */
export const centavos = (t: string | number): bigint => {
  const m = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(String(t));
  if (!m) throw new Error(`Valor inválido: ${t}`);
  const v = BigInt(m[2]!) * 100n + BigInt((m[3] ?? '').padEnd(2, '0') || '0');
  return m[1] ? -v : v;
};
export const emReais = (c: bigint): string =>
  `${c < 0n ? '-' : ''}${(c < 0n ? -c : c) / 100n}.${((c < 0n ? -c : c) % 100n).toString().padStart(2, '0')}`;
/** Como a tela escreve: "R$ 1.234,56". */
export const naTela = (c: bigint): string => {
  const neg = c < 0n;
  const a = neg ? -c : c;
  const inteiro = (a / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}R$ ${inteiro},${(a % 100n).toString().padStart(2, '0')}`;
};

export const PRODUTOS = [
  {
    chave: 'colar',
    nome: 'Colar Centavos',
    codigo: 'DN-COLAR',
    venda: '33.33',
    custo: '12.34',
    compra: 30,
  },
  {
    chave: 'pulseira',
    nome: 'Pulseira Centavos',
    codigo: 'DN-PULSEIRA',
    venda: '59.90',
    custo: '21.05',
    compra: 20,
  },
  {
    chave: 'brinco',
    nome: 'Brinco Centavos',
    codigo: 'DN-BRINCO',
    venda: '19.99',
    custo: '7.77',
    compra: 55,
  },
  {
    chave: 'anel',
    nome: 'Anel Centavos',
    codigo: 'DN-ANEL',
    venda: '149.50',
    custo: '61.25',
    compra: 7,
  },
  {
    chave: 'pingente',
    nome: 'Pingente Centavos',
    codigo: 'DN-PINGENTE',
    venda: '8.35',
    custo: '2.99',
    compra: 1000,
  },
] as const;

export type Chave = (typeof PRODUTOS)[number]['chave'];

export interface MassaDeDinheiro {
  token: string;
  fornecedorId: string;
  compraId: string;
  produtos: Record<Chave, string>;
  codigos: Record<Chave, string>;
  totalDaCompra: bigint;
  numero: string;
}

/** Produtos com centavos, um fornecedor e uma compra que põe tudo no estoque (a compra é o que o ponto 1 confere). */
export async function criarCompraComCentavos(token: string): Promise<MassaDeDinheiro> {
  const sufixo = Date.now().toString(36).slice(-5);
  const categoria = await chamarApi<{ id: string }>('POST', '/api/dona/categorias', token, {
    id: novoId(),
    nome: `Categoria Dinheiro ${sufixo}`,
  });
  const produtos = {} as Record<Chave, string>;
  const codigos = {} as Record<Chave, string>;
  for (const p of PRODUTOS) {
    const r = await chamarApi<{ id: string }>('POST', '/api/dona/produtos', token, {
      id: novoId(),
      nome: `${p.nome} ${sufixo}`,
      categoriaId: categoria.id,
      precoVenda: p.venda,
      precoCusto: p.custo,
      codigos: [{ codigo: `${p.codigo}-${sufixo}`, tipo: 'LOJA', principal: true }],
    });
    produtos[p.chave] = r.id;
    codigos[p.chave] = `${p.codigo}-${sufixo}`;
  }
  const fornecedor = await chamarApi<{ id: string }>('POST', '/api/dona/fornecedores', token, {
    razaoSocial: `Fornecedor Dinheiro ${sufixo} Ltda`,
    contato: 'Contato',
  });
  const compraId = novoId();
  const totalDaCompra = PRODUTOS.reduce((s, p) => s + centavos(p.custo) * BigInt(p.compra), 0n);
  await chamarApi('POST', '/api/dona/compras', token, {
    id: compraId,
    fornecedorId: fornecedor.id,
    dataCompra: hojeNaLoja(),
    numero: `NF-DIN-${sufixo}`,
    itens: PRODUTOS.map((p) => ({
      produtoId: produtos[p.chave],
      quantidade: p.compra,
      custoUnitario: p.custo,
    })),
  });
  return {
    token,
    fornecedorId: fornecedor.id,
    compraId,
    produtos,
    codigos,
    totalDaCompra,
    numero: `NF-DIN-${sufixo}`,
  };
}

export interface VendedorComMaleta {
  vendedorId: string;
  nome: string;
  login: string;
  senhaTemporaria: string;
  tokenDoVendedor: string;
  semanaId: string;
  maletaId: string;
  clienteId: string;
}

/** Uma semana livre, depois de todas as que já existem: os outros arquivos do e2e também criam as suas no mesmo banco. */
function semanaLivre(): { numero: number; inicio: Date } {
  const [linha] = consultaNoBanco(
    'SELECT coalesce(max(numero), 0) + 1, extract(year FROM coalesce(max(fim), now()))::int + 1 FROM corona.semanas;',
  );
  return { numero: Number(linha![0]), inicio: new Date(Date.UTC(Number(linha![1]), 0, 4)) };
}

/** Um representante com a maleta enviada e conferida por ele. `itens` são [produtoId, quantidade]. */
export async function criarVendedorComMaleta(
  token: string,
  nome: string,
  login: string,
  itens: [string, number][],
): Promise<VendedorComMaleta> {
  const vendedor = await chamarApi<{ id: string }>('POST', '/api/dona/vendedores', token, {
    nome,
    semLimite: true,
  });
  const usuario = await chamarApi<{ senhaTemporaria: string }>(
    'POST',
    '/api/dona/usuarios',
    token,
    { login, nome, perfil: 'VENDEDOR', vendedorId: vendedor.id },
  );
  const entrada = await chamarApi<{ tokenDeAcesso: string }>(
    'POST',
    '/api/auth/login',
    null,
    { login, senha: usuario.senhaTemporaria, dispositivoId: novoId() },
    'vendas',
  );
  const logado = await chamarApi<{ tokenDeAcesso: string }>(
    'POST',
    '/api/auth/trocar-senha',
    entrada.tokenDeAcesso,
    { senhaNova: 'Vendedora12345abc' },
    'vendas',
  );
  const semanaId = novoId();
  const { numero, inicio } = semanaLivre();
  await chamarApi('POST', '/api/dona/semanas', token, {
    id: semanaId,
    numero,
    inicio: inicio.toISOString().slice(0, 10),
    fim: new Date(inicio.getTime() + 6 * 86_400_000).toISOString().slice(0, 10),
  });
  const maletaId = novoId();
  let r = await chamarApi<{ version: number }>('POST', '/api/dona/remessas', token, {
    id: maletaId,
    vendedorId: vendedor.id,
    semanaId,
    tipo: 'NOVA',
  });
  for (const [produtoId, quantidade] of itens) {
    r = await chamarApi<{ version: number }>(
      'PUT',
      `/api/dona/remessas/${maletaId}/itens/${produtoId}`,
      token,
      { quantidade, version: r.version },
    );
  }
  await chamarApi('POST', `/api/dona/remessas/${maletaId}/enviar`, token, {});
  await chamarApi(
    'POST',
    `/api/vendedor/maletas/${maletaId}/conferencia`,
    logado.tokenDeAcesso,
    { id: novoId(), itens: itens.map(([produtoId, contada]) => ({ produtoId, contada })) },
    'vendas',
  );
  const cliente = await chamarApi<{ id: string }>('POST', '/api/dona/clientes', token, {
    nome: `Cliente de ${nome}`,
    vendedorResponsavelId: vendedor.id,
  });
  return {
    vendedorId: vendedor.id,
    nome,
    login,
    senhaTemporaria: usuario.senhaTemporaria,
    tokenDoVendedor: logado.tokenDeAcesso,
    semanaId,
    maletaId,
    clienteId: cliente.id,
  };
}

/** Grava no banco descartável do e2e (só configuração de teste; nunca outro banco). */
export function escreverNoBanco(sql: string): void {
  const r = spawnSync(
    'docker',
    [
      'compose',
      '-f',
      join(aqui, 'docker-compose.yml'),
      'exec',
      '-T',
      'postgres',
      'psql',
      '-U',
      'e2e_admin',
      '-d',
      'corona_e2e',
      '-v',
      'ON_ERROR_STOP=1',
      '-q',
    ],
    { input: sql, encoding: 'utf8', shell: process.platform === 'win32' },
  );
  if (r.status !== 0) throw new Error(`Não gravou: ${r.stderr}`);
}
