import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DONA, REPRESENTANTE } from '../ambiente';
import { abrirOApp, botaoDaConta, entrar, irPara } from '../apoio';
import {
  abrirOVendas,
  comecarASemana,
  entrarComoRepresentante,
  indicadorDeEnvio,
  lerCodigo,
  type VendasAberto,
} from '../apoio-do-vendas';
import {
  conferirEmEspanhol,
  fingirImpressora,
  salvarComo,
  textoDoPdfDoChromium,
} from '../conferencias';
import {
  criarMassaDoVendas,
  notasNaDona,
  situacaoDoClienteNaDona,
  type MassaDoVendas,
} from '../massa-do-vendas';
import { RedeDoVendas } from '../rede-do-vendas';

// Os relatórios do Corona Vendas, um a um: abrir, salvar em PDF, abrir o arquivo e conferir textos, valores e datas
// contra a API. Também o WhatsApp (sem abrir nada de verdade) e a impressão com uma impressora fingida.
//
// Contas (à mão), cotação R$ 5,00 o Dólar e R$ 0,001 o Guarani: pedido de 2 colares (R$ 100,00) e 1 pulseira (R$ 60,00) =
// DX R$ 260,00. No acerto volta 1 colar (DV R$ 100,00): VD R$ 160,00, comissão 30% = R$ 48,00, líquido R$ 112,00; a
// cliente paga R$ 100,00 e fica devendo R$ 12,00. Maleta: 10 enviadas, 8 nela, 2 vendidas, R$ 640,00.
test.describe.configure({ mode: 'serial' });

const SEMANA = 68;
const NOTA = '0000068-01';
const TELEFONE = '0900 000000';
/** O mesmo número com a máscara, como sai na folha. */
const TELEFONE_NA_FOLHA = '0900 000 000';

let m: MassaDoVendas;
let vendas: VendasAberto;
let rede: RedeDoVendas;
let gestao: ElectronApplication;
let retorno: string;
const pasta = mkdtempSync(join(tmpdir(), 'corona-e2e-relatorios-'));

/** O dia de hoje em Brasília, como o relatório escreve. */
const hoje = () =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

const semEspacos = (t: string) => t.replace(/\s+/g, '');

function conferirPdf(caminho: string, trechos: string[]): void {
  expect(readFileSync(caminho).subarray(0, 5).toString()).toBe('%PDF-');
  const texto = semEspacos(textoDoPdfDoChromium(caminho));
  for (const t of trechos)
    expect.soft(texto, `${caminho} devia ter "${t}"`).toContain(semEspacos(t));
}

/** Abre o relatório, confere em espanhol, salva em PDF, confere o arquivo e fecha. */
async function relatorio(botao: string, titulo: string, trechos: string[]): Promise<void> {
  const { janela, app } = vendas;
  await janela.getByRole('button', { name: botao, exact: true }).first().click();
  const folha = janela.getByRole('dialog', { name: titulo });
  await expect(folha.getByRole('article')).toBeVisible();
  const nome = titulo.replace(/\s+/g, '-');
  await conferirEmEspanhol(janela, 'vendas', `relatorio-${nome}`, [
    m.nomeDoColar,
    m.nomeDaPulseira,
    m.nomeDaRepresentante,
    m.nomeDaCliente,
  ]);
  const caminho = join(pasta, `${nome}.pdf`);
  await salvarComo(app, caminho);
  await folha.getByRole('button', { name: 'Salvar em PDF' }).click();
  await expect(folha.getByText(`PDF salvo em ${caminho}.`)).toBeVisible();
  conferirPdf(caminho, [
    'Corona Semijoias',
    titulo,
    m.nomeDaRepresentante,
    `Gerado em ${hoje()}`,
    ...trechos,
  ]);
  await folha.getByRole('button', { name: 'Fechar' }).click();
}

async function paraAPrincipal(): Promise<void> {
  await vendas.janela.getByRole('button', { name: 'Voltar' }).first().click();
}

test.beforeAll(async () => {
  rede = await RedeDoVendas.ligar();
  m = await criarMassaDoVendas('Papel', { telefone: TELEFONE });
  vendas = await abrirOVendas();
  const { janela } = vendas;
  await entrarComoRepresentante(janela, m.login, m.senhaTemporaria, REPRESENTANTE.senhaNova);
  await comecarASemana(janela, SEMANA);

  await janela.getByRole('button', { name: 'Novo Pedido' }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await janela.getByLabel('Maleta', { exact: true }).selectOption({ index: 1 });
  for (const [vez, codigo] of [m.codigoDoColar, m.codigoDoColar, m.codigoDaPulseira].entries()) {
    await lerCodigo(janela, 'Ler o código da peça', codigo);
    await expect(janela.getByText(`Total de itens: ${vez + 1}`, { exact: false })).toBeVisible();
  }
  await janela.getByRole('button', { name: 'Finalizar pedido' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(janela.getByText(`Pedido ${NOTA} finalizado.`)).toBeVisible();
  await expect(indicadorDeEnvio(janela)).toContainText('Tudo enviado', { timeout: 30_000 });
  await expect.poll(async () => (await notasNaDona(m)).map((n) => n.valorDx)).toEqual(['260.00']);
  const nota = (await notasNaDona(m))[0] as unknown as { dataCobranca: string };
  retorno = nota.dataCobranca.split('-').reverse().join('/');
  await paraAPrincipal();
});

test.afterAll(async () => {
  await gestao?.close();
  await vendas?.app.close();
  await rede?.desligar();
});

test('nota de saída e relatório do acerto em PDF', async () => {
  const { janela } = vendas;
  await janela.getByRole('button', { name: 'Cobrança', exact: true }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await relatorio('Nota de saída', 'Nota de saída', [
    NOTA,
    m.nomeDaCliente,
    TELEFONE_NA_FOLHA,
    `Saída${hoje()}`,
    `Data do retorno${retorno}`,
    m.codigoDoColar,
    m.codigoDaPulseira,
    'Itens DX: 3',
    'R$ 260,00',
    'US$ 52,00',
    'Gs. 260.000',
    'Assinatura do cliente',
  ]);

  await lerCodigo(janela, 'Ler o código da peça devolvida', m.codigoDoColar);
  await janela.getByRole('button', { name: 'Concluir devolução' }).first().click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Concluir devolução' }).click();
  await janela.getByRole('tab', { name: 'Forma de Pagamento' }).click();
  await janela.getByLabel('Dinheiro', { exact: true }).fill('100,00');
  await janela.getByRole('button', { name: 'Salvar acerto' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Salvar acerto' }).click();
  await expect(janela.getByText('Acerto salvo.')).toBeVisible();
  await expect(indicadorDeEnvio(janela)).toContainText('Tudo enviado', { timeout: 30_000 });
  await expect
    .poll(async () => Number((await situacaoDoClienteNaDona(m)).pendencia))
    .toBeCloseTo(12, 2);

  await relatorio('Relatório do acerto', 'Relatório do acerto', [
    NOTA,
    `Acerto em${hoje()}`,
    'R$ 160,00',
    'R$ 100,00',
    'R$ 48,00',
    'R$ 112,00',
    'R$ 12,00',
    'Total pago',
    'Ficou devendo',
  ]);
});

test('situação do cliente e peças vendidas em PDF', async () => {
  const { janela } = vendas;
  await paraAPrincipal();
  await janela.getByRole('button', { name: 'Clientes', exact: true }).click();
  await janela.getByRole('button', { name: 'Abrir', exact: true }).click();
  await relatorio('Situação do cliente', 'Situação do cliente', [
    m.nomeDaCliente,
    // A nota acertada e ainda não paga por inteiro não é "nota fechada" (§23.11): aparece no que falta.
    'Este cliente ainda não tem nota fechada.',
    'Notas acertadas que ainda não foram pagas por inteiro',
    NOTA,
    'R$ 260,00',
    'R$ 160,00',
    'Quanto o cliente deve',
    'R$ 12,00',
    'O cliente não está com nenhuma peça.',
  ]);
  await relatorio('Peças vendidas', 'Peças vendidas por cliente', [
    m.nomeDaCliente,
    `a ${hoje()}`,
    NOTA,
    m.codigoDoColar,
    m.codigoDaPulseira,
    'Total vendido',
    'R$ 160,00',
  ]);
});

test('totais da semana e situação da maleta em PDF', async () => {
  const { janela } = vendas;
  await paraAPrincipal();
  await paraAPrincipal();
  await janela.getByRole('tab', { name: 'Totais' }).click();
  await relatorio('Relatório da semana', 'Totais da semana', [
    'Semana 0000068',
    'Pedidos da semana: 1',
    'R$ 260,00',
    'R$ 100,00',
    'R$ 160,00',
    'R$ 48,00',
    'R$ 112,00',
    'Total recebido',
    'Total pendente',
    'R$ 12,00',
  ]);
  await janela.getByRole('button', { name: 'Maletas', exact: true }).click();
  await relatorio('Situação da maleta', 'Situação da maleta', [
    'Enviadas 10 · Na maleta 8 · Com clientes 0 · Vendidas 2',
    `Enviada em ${hoje()}`,
    m.codigoDoColar,
    m.codigoDaPulseira,
    'R$ 640,00',
  ]);
});

test('WhatsApp guarda o PDF e abre a conversa; a impressão diz quando não há impressora', async () => {
  const { janela, app } = vendas;
  // Nada sai do computador: a pasta Documentos vira uma pasta de teste e o navegador não abre.
  const documentos = mkdtempSync(join(tmpdir(), 'corona-e2e-documentos-'));
  await app.evaluate(({ app: programa, shell }, destino) => {
    programa.setPath('documents', destino);
    const g = globalThis as { abertos?: string[] };
    g.abertos = [];
    shell.openExternal = (endereco) => {
      g.abertos?.push(endereco);
      return Promise.resolve();
    };
    shell.showItemInFolder = () => undefined;
  }, documentos);

  await janela.getByRole('button', { name: 'Situação da maleta' }).first().click();
  const folha = janela.getByRole('dialog', { name: 'Situação da maleta' });
  await expect(folha.getByRole('article')).toBeVisible();
  await folha.getByRole('button', { name: 'Preparar para o WhatsApp' }).click();
  await expect(folha.getByText(/O PDF foi guardado na pasta/)).toBeVisible();
  const guardados = readdirSync(join(documentos, 'Corona Vendas', 'Relatórios'));
  expect(guardados).toHaveLength(1);
  conferirPdf(join(documentos, 'Corona Vendas', 'Relatórios', guardados[0] as string), [
    'Situação da maleta',
  ]);
  const abertos = await app.evaluate(() => (globalThis as { abertos?: string[] }).abertos);
  expect(abertos).toHaveLength(1);
  expect(abertos?.[0]).toContain('https://wa.me/?text=');

  await fingirImpressora(app, false);
  await folha.getByRole('button', { name: 'Imprimir' }).click();
  await expect(folha.getByText(/não tem impressora instalada/)).toBeVisible();
  await conferirEmEspanhol(janela, 'vendas', 'sem-impressora', [
    m.nomeDoColar,
    m.nomeDaPulseira,
    m.nomeDaRepresentante,
    'Este computador não tem impressora instalada. Instale a impressora no Windows ou use o botão "Salvar em PDF".',
  ]);
  const papel = join(pasta, 'impresso-do-vendas.pdf');
  await fingirImpressora(app, papel);
  await folha.getByRole('button', { name: 'Imprimir' }).click();
  await expect.poll(() => readdirSync(pasta)).toContain('impresso-do-vendas.pdf');
  await expect(folha.getByRole('button', { name: 'Imprimir' })).toBeEnabled();
  conferirPdf(papel, ['Situação da maleta', m.codigoDoColar, 'R$ 640,00']);
  await folha.getByRole('button', { name: 'Fechar' }).click();
});

test('Corona Gestão: imprimir a nota da maleta, com e sem impressora', async () => {
  const aberto = await abrirOApp();
  gestao = aberto.app;
  const dona: Page = aberto.janela;
  await entrar(dona, DONA.senhaNova);
  await expect(botaoDaConta(dona)).toBeVisible();
  await irPara(dona, 'maletas/montar');
  await irPara(dona, 'maletas/lista');
  await dona
    .getByRole('button', { name: new RegExp(`^Abrir a maleta de ${m.nomeDaRepresentante},`) })
    .click();
  const imprimir = dona.getByRole('button', { name: `Imprimir nota: ${m.nomeDaRepresentante}` });

  await fingirImpressora(gestao, false);
  await imprimir.click();
  await expect(dona.getByText(/não tem impressora instalada/)).toBeVisible();

  const papel = join(pasta, 'nota-da-maleta.pdf');
  await fingirImpressora(gestao, papel);
  await imprimir.click();
  await expect(dona.getByText('A nota foi para a impressora.')).toBeVisible();
  conferirPdf(papel, [m.nomeDaRepresentante, m.codigoDoColar, m.codigoDaPulseira, 'R$ 800,00']);
});
