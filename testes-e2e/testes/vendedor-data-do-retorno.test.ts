import { expect, test } from '@playwright/test';
import { REPRESENTANTE } from '../ambiente';
import { chamarApi, digitarData } from '../apoio';
import {
  abrirOVendas,
  comecarASemana,
  entrarComoRepresentante,
  indicadorDeEnvio,
  lerCodigo,
  type VendasAberto,
} from '../apoio-do-vendas';
import { criarMassaDoVendas, type MassaDoVendas } from '../massa-do-vendas';
import { RedeDoVendas } from '../rede-do-vendas';

// A Data do retorno digitada tecla a tecla no Novo Pedido: o campo grava a cada tecla e, se voltasse o que foi gravado,
// o dia, o mês e o ano não se completavam. Confere o campo, o pedido guardado no computador e a nota no servidor.
const DATA = '2031-02-15';

let m: MassaDoVendas;
let sessao: VendasAberto;
let rede: RedeDoVendas;

test.beforeAll(async () => {
  rede = await RedeDoVendas.ligar();
  m = await criarMassaDoVendas('Data');
  sessao = await abrirOVendas();
  await entrarComoRepresentante(sessao.janela, m.login, m.senhaTemporaria, REPRESENTANTE.senhaNova);
  await comecarASemana(sessao.janela, 66);
});

test.afterAll(async () => {
  await sessao?.app.close();
  await rede?.desligar();
});

test('a Data do retorno digitada tecla a tecla é a que fica gravada no pedido e na nota', async () => {
  const { janela } = sessao;
  await janela.getByRole('button', { name: 'Novo Pedido' }).click();
  await janela.getByRole('button', { name: 'Escolher' }).click();
  await expect(janela.getByText(m.nomeDaCliente, { exact: true })).toBeVisible();
  await janela.getByLabel('Maleta', { exact: true }).selectOption({ index: 1 });
  await lerCodigo(janela, 'Ler o código da peça', m.codigoDoColar);
  await expect(janela.getByText(`Peça lida: ${m.nomeDoColar}.`)).toBeVisible();

  const campo = janela.getByLabel('Data do retorno');
  await digitarData(janela, campo, DATA);
  await expect(campo).toHaveValue(DATA);

  // Sai e volta: agora o campo mostra o que o computador guardou, não o que estava na tela.
  await janela.getByRole('button', { name: 'Voltar' }).first().click();
  await janela.getByRole('button', { name: 'Novo Pedido' }).click();
  await expect(janela.getByLabel('Data do retorno')).toHaveValue(DATA);

  await janela.getByRole('button', { name: 'Finalizar pedido' }).click();
  await janela.getByRole('dialog').getByRole('button', { name: 'Finalizar pedido' }).click();
  await expect(janela.getByText(/Pedido .* finalizado\./)).toBeVisible();
  await expect(indicadorDeEnvio(janela)).toContainText('Tudo enviado', { timeout: 30_000 });
  await expect
    .poll(async () =>
      (
        await chamarApi<{ dataCobranca: string }[]>(
          'GET',
          `/api/consignado/notas?vendedorId=${m.vendedorId}`,
          m.token,
        )
      ).map((n) => n.dataCobranca),
    )
    .toEqual([DATA]);
});
