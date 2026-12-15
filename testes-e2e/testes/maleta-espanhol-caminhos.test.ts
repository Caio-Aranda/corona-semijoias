import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { DONA } from '../ambiente';
import { abrirOApp, chamarApi, irPara, novoId } from '../apoio';
import { conferirTelaEmEspanhol } from '../conferencias';
import { criarMassaDoVendas, type MassaDoVendas } from '../massa-do-vendas';

// Os caminhos da maleta e dos cadastros com o Corona Gestão em espanhol (o idioma em que ele abre): em cada tela e em cada
// janela de confirmação, nenhum texto em português, nenhum "vos" e nada cortado. Nada é confirmado: as janelas são
// fechadas. O fechamento e a cobrança são conferidos em `maleta-fechamento-perda-e-voltas.test.ts`.
test.describe.configure({ mode: 'serial' });

let app: ElectronApplication;
let janela: Page;
let m: MassaDoVendas;
let outroId: string;

const conferir = (onde: string) =>
  conferirTelaEmEspanhol(janela, 'gestao', onde, [
    m.nomeDoColar,
    m.nomeDaPulseira,
    m.nomeDaRepresentante,
    m.nomeDaCliente,
    'Representante Espanhol Destino',
    'Entrada do teste',
    'Representante da Revisão',
  ]);

async function ler(codigo: string): Promise<void> {
  const campo = janela.getByLabel('Código de la pieza o nombre');
  await campo.fill(codigo);
  await campo.press('Enter');
}

async function abrirAFicha(): Promise<void> {
  await irPara(janela, 'maletas/montar');
  await irPara(janela, 'maletas/lista');
  await janela
    .getByRole('button', { name: new RegExp(`^Abrir la maleta de ${m.nomeDaRepresentante},`) })
    .click();
}

const fecharAJanela = async (botao: string) => {
  await janela.getByRole('dialog').getByRole('button', { name: botao, exact: true }).click();
  await expect(janela.getByRole('dialog')).toBeHidden();
};

test.beforeAll(async () => {
  m = await criarMassaDoVendas('Espanhol');
  outroId = (
    await chamarApi<{ id: string }>('POST', '/api/dona/vendedores', m.token, {
      id: novoId(),
      nome: 'Representante Espanhol Destino',
      semLimite: true,
    })
  ).id;
  ({ app, janela } = await abrirOApp('es'));
  // A janela da loja (1366 x 768).
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1366, 768));
  await janela.getByLabel('Usuario').fill(DONA.login);
  await janela.getByLabel('Contraseña', { exact: true }).fill(DONA.senhaNova);
  await conferir('entrada');
  await janela.getByRole('button', { name: 'Entrar' }).click();
  await expect(janela.locator('.cs-cabecalho [aria-haspopup="menu"]')).toBeVisible();
});

test.afterAll(async () => {
  await app?.close();
});

test('lista e ficha da maleta, passar para outro e trocar a semana', async () => {
  await irPara(janela, 'maletas/lista');
  await expect(
    janela.getByRole('button', {
      name: new RegExp(`^Abrir la maleta de ${m.nomeDaRepresentante},`),
    }),
  ).toBeVisible();
  await conferir('maletas-lista');
  // Na largura em que o programa abre (1200 px), a tabela cabe: nada passa da borda nem rola para o lado.
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1200, 768));
  await conferir('maletas-lista-1200');
  const sobra = await janela.evaluate(() => {
    const sobras: number[] = [];
    for (let e = document.querySelector('.cs-tabela')?.parentElement; e; e = e.parentElement)
      sobras.push(e.scrollWidth - e.clientWidth);
    return Math.max(...sobras);
  });
  expect(sobra, 'a lista de maletas rola de lado a 1200 px').toBeLessThanOrEqual(0);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.setSize(1366, 768));
  await abrirAFicha();
  await conferir('maleta-ficha');

  await janela.getByRole('button', { name: 'Pasar a otro representante' }).click();
  await janela.getByRole('dialog').getByLabel('Nuevo representante').selectOption(outroId);
  await conferir('maleta-passar');
  await fecharAJanela('Volver');

  await janela.getByRole('button', { name: 'Cambiar la semana' }).click();
  await conferir('maleta-trocar-a-semana');
  await fecharAJanela('Volver');
});

test('devolver peças à dona e repor a maleta', async () => {
  await abrirAFicha();
  await janela.getByRole('button', { name: 'Devolver piezas a la dueña' }).click();
  await ler(m.codigoDoColar);
  await expect(janela.getByText(`${m.nomeDoColar}: 1 volviendo.`)).toBeVisible();
  await conferir('maleta-devolver');
  await janela.getByRole('button', { name: 'Devolver las piezas' }).click();
  await conferir('maleta-devolver-confirmar');
  await fecharAJanela('Volver y revisar');

  await abrirAFicha();
  await janela.getByRole('button', { name: 'Reponer esta maleta' }).click();
  await conferir('maleta-reposicao');
  await janela.getByRole('button', { name: 'Empezar a reponer' }).click();
  await ler(m.codigoDoColar);
  await expect(janela.getByLabel(`Cantidad de ${m.nomeDoColar}`)).toHaveValue('1');
  await conferir('maleta-montagem');
  await janela.getByRole('button', { name: 'Enviar maleta' }).click();
  await expect(janela.getByRole('dialog')).toBeVisible();
  await conferir('maleta-enviar');
  await fecharAJanela('Volver y revisar');
});

test('cadastros de representante, cliente e semana, e o ajuste de estoque', async () => {
  await irPara(janela, 'pessoas/vendedores');
  await janela.getByRole('button', { name: 'Nuevo representante' }).click();
  await janela.getByRole('button', { name: 'Guardar', exact: true }).click();
  await conferir('representante-novo');

  await irPara(janela, 'consignado/clientes');
  await janela.getByRole('button', { name: 'Registrar cliente' }).click();
  await janela.getByRole('button', { name: 'Guardar el cliente' }).click();
  await conferir('cliente-novo');

  await irPara(janela, 'cadastros/semanas');
  await janela
    .getByRole('main')
    .getByRole('button', { name: /semana/i })
    .first()
    .click();
  await janela.getByRole('button', { name: 'Guardar', exact: true }).click();
  await conferir('semana-nova');

  await irPara(janela, 'estoque/posicao');
  await janela.getByLabel('Nombre, referencia o código').fill(m.codigoDoColar);
  await janela.getByRole('button', { name: 'Buscar', exact: true }).click();
  await janela.getByRole('button', { name: `Abrir ${m.nomeDoColar}` }).click();
  await expect(janela.getByRole('heading', { name: m.nomeDoColar })).toBeVisible();
  await conferir('estoque-ficha');
  await janela.getByRole('button', { name: 'Ajustar el stock' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Ajustar el stock' }).click();
  await conferir('estoque-ajuste');
});
