import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { DONA } from '../ambiente';
import { abrirOApp, botaoDaConta, chamarApi, entrar, irPara, novoId } from '../apoio';
import { criarMassaDoVendas, type MassaDoVendas } from '../massa-do-vendas';

// O que a dona faz com uma maleta já enviada: passar para outro representante, trocar a semana, escolher a semana no
// envio, receber peças de volta e fechar. Cada passo confere na tela e na API o estoque, os totais e a semana.
//
// Contas (à mão): a maleta sai com 5 colares (R$ 100,00) e 5 pulseiras (R$ 60,00) = 10 peças, R$ 800,00; entraram 10
// de cada no estoque, então a loja fica com 5 de cada.
test.describe.configure({ mode: 'serial' });

const SEMANA_DA_TROCA = 2801;
const SEMANA_DO_ENVIO = 2802;

let app: ElectronApplication;
let janela: Page;
let m: MassaDoVendas;
let outro: { id: string; nome: string };
let semanaDaTroca: string;
let semanaDoEnvio: string;
let semanaOriginal: number;
/** A maleta de 10 peças, depois de cada passagem (passar e trocar a semana criam uma maleta nova). */
let codigoDaMaleta: string;

interface Resumo {
  id: string;
  codigo: string;
  semanaNumero: number;
  status: string;
  totalPecas: number;
  totalValor: number;
}

const maletasDe = async (vendedorId: string) =>
  (
    await chamarApi<{ itens: Resumo[] }>(
      'GET',
      `/api/dona/remessas?vendedorId=${vendedorId}`,
      m.token,
    )
  ).itens;

/** A maleta que está com o representante agora (só pode haver uma nestes passos). */
async function maletaEnviada(vendedorId: string): Promise<Resumo> {
  const enviadas = (await maletasDe(vendedorId)).filter((r) => r.status === 'ENVIADA');
  expect(enviadas).toHaveLength(1);
  return enviadas[0] as Resumo;
}

async function estoque(produtoId: string): Promise<{ loja: number; emMaletas: number }> {
  const f = await chamarApi<{ saldo: number; emMaletas: number }>(
    'GET',
    `/api/dona/estoque/produtos/${produtoId}`,
    m.token,
  );
  return { loja: f.saldo, emMaletas: f.emMaletas };
}

async function criarSemana(numero: number): Promise<string> {
  const id = novoId();
  const inicio = new Date(Date.UTC(2500, 0, 1) + (numero - 2800) * 14 * 86_400_000);
  await chamarApi('POST', '/api/dona/semanas', m.token, {
    id,
    numero,
    inicio: inicio.toISOString().slice(0, 10),
    fim: new Date(inicio.getTime() + 6 * 86_400_000).toISOString().slice(0, 10),
  });
  return id;
}

async function abrirAMaleta(representante: string): Promise<void> {
  await irPara(janela, 'maletas/montar');
  await irPara(janela, 'maletas/lista');
  await janela
    .getByRole('button', { name: new RegExp(`^Abrir a maleta de ${representante},`) })
    .last()
    .click();
}

/** Lê um código no leitor da tela, como o leitor de código de barras faz. */
async function ler(codigo: string): Promise<void> {
  const campo = janela.getByLabel('Código da peça ou nome');
  await campo.fill(codigo);
  await campo.press('Enter');
}

test.beforeAll(async () => {
  m = await criarMassaDoVendas('Caminhos');
  const nome = `Representante Destino ${Date.now().toString(36)}`;
  const vendedor = await chamarApi<{ id: string }>('POST', '/api/dona/vendedores', m.token, {
    nome,
    semLimite: true,
  });
  outro = { id: vendedor.id, nome };
  semanaDaTroca = await criarSemana(SEMANA_DA_TROCA);
  semanaDoEnvio = await criarSemana(SEMANA_DO_ENVIO);
  semanaOriginal = (await maletaEnviada(m.vendedorId)).semanaNumero;
  ({ app, janela } = await abrirOApp());
  await entrar(janela, DONA.senhaNova);
  await expect(botaoDaConta(janela)).toBeVisible();
});

test.afterAll(async () => {
  await app?.close();
});

test('passar a maleta para outro representante não mexe no estoque nem nos totais', async () => {
  await abrirAMaleta(m.nomeDaRepresentante);
  await janela.getByRole('button', { name: 'Passar para outro representante' }).click();
  const dialogo = janela.getByRole('dialog');
  await dialogo.getByLabel('Novo representante').selectOption(outro.id);
  await expect(dialogo.getByText(/com as mesmas 10 peças/)).toBeVisible();
  await dialogo.getByRole('button', { name: 'Passar a maleta' }).click();
  // A janela mostra o resultado; só depois de fechar a ficha volta.
  await janela
    .getByRole('dialog', { name: 'Pronto' })
    .getByRole('button', { name: 'Fechar' })
    .click();
  await expect(
    janela.getByText(`Maleta passada para ${outro.nome}.`, { exact: false }),
  ).toBeVisible();

  const nova = await maletaEnviada(outro.id);
  expect([nova.totalPecas, Number(nova.totalValor), nova.semanaNumero]).toEqual([
    10,
    800,
    semanaOriginal,
  ]);
  expect((await maletasDe(m.vendedorId)).map((r) => r.status)).toEqual(['CANCELADA']);
  expect(await estoque(m.colarId)).toEqual({ loja: 5, emMaletas: 5 });
  expect(await estoque(m.pulseiraId)).toEqual({ loja: 5, emMaletas: 5 });
  codigoDaMaleta = nova.codigo;
});

test('trocar a semana da maleta enviada: maleta nova na semana escolhida, mesmas peças', async () => {
  await abrirAMaleta(outro.nome);
  await expect(janela.getByText(codigoDaMaleta, { exact: false }).first()).toBeVisible();
  await janela.getByRole('button', { name: 'Trocar a semana' }).click();
  const dialogo = janela.getByRole('dialog');
  await dialogo.getByLabel('Nova semana').selectOption(semanaDaTroca);
  await dialogo.getByRole('button', { name: 'Trocar a semana' }).click();
  await expect(janela.getByText(/Semana trocada: .*2801/)).toBeVisible();

  const nova = await maletaEnviada(outro.id);
  expect(nova.codigo).not.toBe(codigoDaMaleta);
  expect([nova.totalPecas, Number(nova.totalValor), nova.semanaNumero]).toEqual([
    10,
    800,
    SEMANA_DA_TROCA,
  ]);
  expect(await estoque(m.colarId)).toEqual({ loja: 5, emMaletas: 5 });
  expect(await estoque(m.pulseiraId)).toEqual({ loja: 5, emMaletas: 5 });
  codigoDaMaleta = nova.codigo;
});

test('três peças lidas seguidas entram na montagem; no envio dá para escolher outra semana', async () => {
  await irPara(janela, 'maletas/montar');
  await janela.getByLabel('Representante').selectOption(m.vendedorId);
  await janela.getByLabel('Semana').selectOption(semanaDaTroca);
  await janela.getByRole('button', { name: 'Começar a montar' }).click();
  // Como o leitor faz com pressa: tecla a tecla, Enter, e a próxima peça sem esperar a tela.
  const campo = janela.getByLabel('Código da peça ou nome');
  await expect(campo).toBeFocused();
  for (const codigo of [m.codigoDoColar, m.codigoDaPulseira, m.codigoDoColar]) {
    await janela.keyboard.type(codigo);
    await janela.keyboard.press('Enter');
  }
  await expect(janela.getByLabel(`Quantidade de ${m.nomeDoColar}`)).toHaveValue('2');
  await expect(janela.getByLabel(`Quantidade de ${m.nomeDaPulseira}`)).toHaveValue('1');

  await janela.getByRole('button', { name: 'Enviar maleta' }).click();
  const dialogo = janela.getByRole('dialog');
  await dialogo.getByLabel('Semana da maleta').selectOption(semanaDoEnvio);
  await dialogo.getByRole('button', { name: 'Enviar maleta' }).click();
  await expect(janela.getByText('Maleta enviada', { exact: false }).first()).toBeVisible();

  const enviada = await maletaEnviada(m.vendedorId);
  expect([enviada.totalPecas, Number(enviada.totalValor), enviada.semanaNumero]).toEqual([
    3,
    260,
    SEMANA_DO_ENVIO,
  ]);
  expect(await estoque(m.colarId)).toEqual({ loja: 3, emMaletas: 7 });
  expect(await estoque(m.pulseiraId)).toEqual({ loja: 4, emMaletas: 6 });
});

test('devolver peças: a maleta e o estoque acompanham', async () => {
  await abrirAMaleta(outro.nome);
  await janela.getByRole('button', { name: 'Devolver peças à dona' }).click();
  await ler(m.codigoDoColar);
  await expect(janela.getByText(`${m.nomeDoColar}: 1 voltando.`)).toBeVisible();
  await ler(m.codigoDoColar);
  await expect(janela.getByText(`${m.nomeDoColar}: 2 voltando.`)).toBeVisible();
  await ler(m.codigoDaPulseira);
  await expect(janela.getByText(`${m.nomeDaPulseira}: 1 voltando.`)).toBeVisible();
  await janela.getByLabel(`Quantidade de ${m.nomeDaPulseira} que está voltando`).fill('3');

  await janela.getByRole('button', { name: 'Devolver as peças' }).click();
  const dialogo = janela.getByRole('dialog');
  await expect(dialogo.getByText(/5 peças saem da maleta/)).toBeVisible();
  await dialogo.getByRole('button', { name: 'Devolver as peças' }).click();
  await expect(janela.getByText('Peças devolvidas. O estoque já foi atualizado.')).toBeVisible();

  await janela.getByRole('button', { name: 'Voltar à maleta' }).click();
  // Ficaram 3 colares e 2 pulseiras: R$ 420,00.
  await expect(
    janela.getByText('Peças ainda com o representante: 5', { exact: false }),
  ).toBeVisible();
  await expect(janela.getByText('R$ 420,00').first()).toBeVisible();
  const maleta = await maletaEnviada(outro.id);
  const dentro = await chamarApi<{ pecasEmAberto: number; valorEmAberto: number }>(
    'GET',
    `/api/dona/remessas/${maleta.id}/maleta`,
    m.token,
  );
  expect([dentro.pecasEmAberto, Number(dentro.valorEmAberto)]).toEqual([5, 420]);
  expect(await estoque(m.colarId)).toEqual({ loja: 5, emMaletas: 5 });
  expect(await estoque(m.pulseiraId)).toEqual({ loja: 7, emMaletas: 3 });
});

async function abrirOFechamento(maletaId: string): Promise<void> {
  await irPara(janela, 'maletas/montar');
  await irPara(janela, 'maletas/fechamento');
  await janela.getByLabel('Maleta que voltou').selectOption(maletaId);
  await janela.getByRole('button', { name: 'Abrir o fechamento' }).click();
  await janela.getByRole('button', { name: 'Começar o fechamento' }).click();
}

test('fechamento de maleta com devolução à dona espera só o que ficou com o representante', async () => {
  await abrirOFechamento((await maletaEnviada(outro.id)).id);
  await expect(janela.getByText(`${m.nomeDoColar}: 3 peças`)).toBeVisible();
  await expect(janela.getByText(`${m.nomeDaPulseira}: 2 peças`)).toBeVisible();

  // Lê as cinco seguidas, sem esperar a tela: nenhuma se perde e nada falta.
  const campo = janela.locator('#maleta-leitor');
  await campo.click();
  for (const codigo of [
    m.codigoDoColar,
    m.codigoDoColar,
    m.codigoDoColar,
    m.codigoDaPulseira,
    m.codigoDaPulseira,
  ]) {
    await janela.keyboard.type(codigo);
    await janela.keyboard.press('Enter');
  }
  await expect(janela.getByText(/^Falta/)).toHaveCount(0);
  await janela.getByRole('button', { name: 'Concluir o fechamento' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Concluir', exact: true }).click();
  await expect(janela.getByText(/Fechamento concluído/).first()).toBeVisible();
  expect(await estoque(m.colarId)).toEqual({ loja: 8, emMaletas: 2 });
  expect(await estoque(m.pulseiraId)).toEqual({ loja: 9, emMaletas: 1 });
});

test('fechar a maleta até o fim: o lido volta ao estoque e a falta fica cobrada', async () => {
  const f = await criarMassaDoVendas('Fechamento');
  const maleta = await maletaEnviada(f.vendedorId);
  await abrirOFechamento(maleta.id);

  // Voltaram os 5 colares e 4 das 5 pulseiras. O aviso de falta diminui a cada leitura.
  const falta = (nome: string, n: number) =>
    janela
      .getByRole('listitem')
      .filter({ hasText: `${nome}: ${n === 1 ? '1 peça' : `${n} peças`}` });
  await expect(falta(f.nomeDoColar, 5)).toBeVisible();
  for (const resta of [4, 3, 2, 1]) {
    await ler(f.codigoDoColar);
    await expect(falta(f.nomeDoColar, resta)).toBeVisible();
  }
  await ler(f.codigoDoColar);
  await expect(falta(f.nomeDoColar, 1)).toBeHidden();
  for (const resta of [4, 3, 2, 1]) {
    await ler(f.codigoDaPulseira);
    await expect(falta(f.nomeDaPulseira, resta)).toBeVisible();
  }
  await expect(janela.getByText(/Falta 1 peça em relação/)).toBeVisible();

  await janela.getByRole('radio', { name: 'Cobrar do representante' }).check();
  await janela.getByRole('button', { name: 'Concluir o fechamento' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Concluir', exact: true }).click();
  await expect(janela.getByText(/Fechamento concluído/).first()).toBeVisible();
  await expect(
    janela.getByText(`A cobrar de ${f.nomeDaRepresentante} nesta maleta: R$ 60,00.`, {
      exact: false,
    }),
  ).toBeVisible();

  expect((await maletasDe(f.vendedorId)).map((r) => r.status)).toEqual(['FECHADA']);
  const leitura = await chamarApi<{
    pendencias: { decisao: string; quantidade: number; valor: number }[];
  }>('GET', `/api/maletas/${maleta.id}/fechamento`, m.token);
  expect(leitura.pendencias.map((p) => [p.decisao, p.quantidade, Number(p.valor)])).toEqual([
    ['COBRAR_DO_REPRESENTANTE', 1, 60],
  ]);
  expect(await estoque(f.colarId)).toEqual({ loja: 10, emMaletas: 0 });
  expect(await estoque(f.pulseiraId)).toEqual({ loja: 9, emMaletas: 0 });
});
