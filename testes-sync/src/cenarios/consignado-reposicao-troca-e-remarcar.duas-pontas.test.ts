import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DetalheDaNota } from '../../../apps/seller-app/src/shared/dados-do-consignado';
import { contar, texto } from '../banco-do-servidor';
import { Cenario, sementeDaRodada } from '../cenario';

/**
 * Cenário que faltava no consignado (revisão geral do Corona Vendas): Reposição, Troca na nota e Remarcar a Data do retorno
 * feitas SEM internet, na mesma nota, e a volta com a rede cortando depois de o servidor gravar e com um 502. O servidor
 * recalcula; no fim a nota, o saldo de cada peça na maleta e a Data do retorno são iguais dos dois lados, e nada fica
 * duplicado no servidor. Peças de R$ 100,00: 3 de A no pedido, reposição de 2 de B, troca de 1 A por 1 B.
 */
let cenario: Cenario;

beforeAll(async () => {
  cenario = await Cenario.criar(sementeDaRodada('consignado reposicao troca remarcar'));
});
afterAll(() => cenario?.desligar());

const PUSH = '/api/vendedor/sync/push';

/** Um JPEG mínimo (o servidor e o app só conferem o começo do arquivo); o sufixo deixa cada foto com o seu hash. */
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AL+AB//Z',
  'base64',
);
const foto = (sufixo: string): string =>
  `data:image/jpeg;base64,${Buffer.concat([JPEG, Buffer.from(sufixo)]).toString('base64')}`;

describe('duas pontas: reposição, troca e remarcar sem internet', () => {
  it('26. reposição, troca na nota e remarcar sem internet; corte depois de gravar e 502 na volta; nota e saldos iguais dos dois lados', async () => {
    const [a1, b1] = await cenario.pecas(2, { preco: '100.00' });
    const rosa = await cenario.vendedor('Rosa');
    const a = rosa.aparelho;
    const maletaId = await cenario.dona.maleta(rosa.vendedorId, { [a1!.id]: 10, [b1!.id]: 10 });
    await a.sincronizar();

    a.semInternet();
    await a.pedir({ operacao: 'consignado.semanaNova', id: randomUUID(), numero: 66 });
    const hashes: string[] = [];
    for (const f of ['cliente', 'frente', 'verso'])
      hashes.push(
        (await a.pedir<{ hash: string }>({ operacao: 'consignado.fotoGuardar', dataUrl: foto(f) }))
          .hash,
      );
    const clienteId = randomUUID();
    await a.pedir({
      operacao: 'consignado.clienteCadastrar',
      cliente: {
        id: clienteId,
        nome: 'Vendedora Bia',
        telefone: '67 98888-0000',
        enderecoLogradouro: 'Rua das Rosas',
        enderecoNumero: '5',
        enderecoBairro: 'Centro',
        enderecoCidade: 'Ponta Porã',
        enderecoUf: 'MS',
        documento: 'CI-7654321',
        documentoTipo: 'CI',
        fotoHash: hashes[0]!,
        fotoDocumentoFrenteHash: hashes[1]!,
        fotoDocumentoVersoHash: hashes[2]!,
      },
    });
    await a.pedir({ operacao: 'consignado.pedidoDefinir', clienteId, remessaId: maletaId });
    for (let i = 0; i < 3; i += 1)
      await a.pedir({ operacao: 'consignado.pedidoBipar', codigo: a1!.codigo });
    const notaId = randomUUID();
    await a.pedir({ operacao: 'consignado.pedidoFinalizar', id: notaId });

    await a.pedir({
      operacao: 'consignado.reposicao',
      reposicao: {
        id: randomUUID(),
        notaId,
        itens: [{ produtoId: b1!.id, remessaId: maletaId, quantidade: 2 }],
      },
    });
    const trocada = await a.pedir<{ nota: DetalheDaNota }>({
      operacao: 'consignado.trocaNaNota',
      troca: {
        id: randomUUID(),
        notaId,
        volta: { produtoId: a1!.id, remessaId: maletaId },
        entra: { produtoId: b1!.id, remessaId: maletaId },
      },
    });
    await a.pedir({
      operacao: 'consignado.remarcar',
      id: randomUUID(),
      notaId,
      dataCobranca: '2027-03-15',
    });
    // A nota: A 2 + B 3, a R$ 100,00 cada.
    expect(trocada.nota.valorDx).toBe('500.00');

    a.comInternet({
      sorteio: [],
      porCaminho: [{ caminho: PUSH, roteiro: ['CORTE_DEPOIS_DE_GRAVAR', 'ERRO_502'] }],
    });
    await a.sincronizar();
    expect(a.outbox().every((o) => o.situacao === 'ENVIADO')).toBe(true);

    const nota = texto(notaId);
    expect(await contar(`SELECT count(*) FROM corona.notas_consignado WHERE id = ${nota}`)).toBe(1);
    expect(
      await contar(
        `SELECT count(*) FROM corona.notas_consignado WHERE id = ${nota} AND data_cobranca = '2027-03-15'`,
      ),
    ).toBe(1);
    const saldoNoServidor = (produtoId: string): Promise<number> =>
      contar(`
        SELECT i.qtd_enviada + coalesce((SELECT sum(m.quantidade) FROM corona.movimentos_remessa m
                 WHERE m.remessa_id = i.remessa_id AND m.produto_id = i.produto_id), 0)
          FROM corona.itens_remessa i
         WHERE i.remessa_id = ${texto(maletaId)} AND i.produto_id = ${texto(produtoId)} AND i.deleted_at IS NULL`);
    const saldoLocal = (produtoId: string): number =>
      a.ler<{ saldo: number }>(
        `SELECT i.qtd_enviada + coalesce((SELECT sum(m.quantidade) FROM movimentos_remessa m
                 WHERE m.remessa_id = i.remessa_id AND m.produto_id = i.produto_id AND m.deleted_at IS NULL), 0) AS saldo
           FROM itens_remessa i WHERE i.remessa_id = ? AND i.produto_id = ? AND i.deleted_at IS NULL`,
        maletaId,
        produtoId,
      )[0]!.saldo;
    // A: 10 - 3 + 1 (volta da troca) = 8. B: 10 - 2 (reposição) - 1 (troca) = 7.
    expect(await saldoNoServidor(a1!.id)).toBe(8);
    expect(await saldoNoServidor(b1!.id)).toBe(7);
    expect(saldoLocal(a1!.id)).toBe(8);
    expect(saldoLocal(b1!.id)).toBe(7);

    await cenario.afirmarNoFim([a]);
  });

  it('27. a dona tira peças da maleta antes de o pedido chegar: o servidor aceita com alerta para a dona (dúvida D4) e os dois lados ficam iguais', async () => {
    const [peca] = await cenario.pecas(1, { preco: '100.00' });
    const rosa = await cenario.vendedor('Rosa');
    const a = rosa.aparelho;
    const maletaId = await cenario.dona.maleta(rosa.vendedorId, { [peca!.id]: 3 });
    await a.sincronizar();

    a.semInternet();
    await a.pedir({ operacao: 'consignado.semanaNova', id: randomUUID(), numero: 67 });
    const hashes: string[] = [];
    for (const f of ['cliente', 'frente', 'verso'])
      hashes.push(
        (await a.pedir<{ hash: string }>({ operacao: 'consignado.fotoGuardar', dataUrl: foto(f) }))
          .hash,
      );
    const clienteId = randomUUID();
    await a.pedir({
      operacao: 'consignado.clienteCadastrar',
      cliente: {
        id: clienteId,
        nome: 'Vendedora Cleo',
        telefone: '67 97777-0000',
        enderecoLogradouro: 'Rua dos Lírios',
        enderecoNumero: '7',
        enderecoBairro: 'Centro',
        enderecoCidade: 'Ponta Porã',
        enderecoUf: 'MS',
        documento: 'CI-1112223',
        documentoTipo: 'CI',
        fotoHash: hashes[0]!,
        fotoDocumentoFrenteHash: hashes[1]!,
        fotoDocumentoVersoHash: hashes[2]!,
      },
    });
    await a.pedir({ operacao: 'consignado.pedidoDefinir', clienteId, remessaId: maletaId });
    for (let i = 0; i < 3; i += 1)
      await a.pedir({ operacao: 'consignado.pedidoBipar', codigo: peca!.codigo });
    const notaId = randomUUID();
    await a.pedir({ operacao: 'consignado.pedidoFinalizar', id: notaId });

    // Sem o computador saber, a dona devolve 2 das 3 peças ao estoque da loja: sobra 1 na maleta.
    await cenario.dona.devolverPecasDaMaleta(maletaId, peca!.id, 2);

    a.comInternet();
    await a.sincronizar();

    // O pedido de 3 peças não cabe mais na maleta: o servidor não grava a nota.
    const nota = texto(notaId);
    // Decisão do servidor (ServicoDeNotas, dúvida D4): a peça já está com a cliente, então a nota é aceita e a dona recebe um
    // alerta. O saldo da maleta fica negativo (3 enviadas, 3 do pedido, 2 devolvidas à dona) até ela conferir.
    expect(await contar(`SELECT count(*) FROM corona.notas_consignado WHERE id = ${nota}`)).toBe(1);
    expect(
      await contar(
        `SELECT count(*) FROM corona.alertas_consignado WHERE tipo = 'PECA_SEM_SALDO_NA_MALETA' AND vendedor_id = ${texto(rosa.vendedorId)}`,
      ),
    ).toBe(1);
    const saldoNoServidor = await contar(`
      SELECT i.qtd_enviada + coalesce((SELECT sum(m.quantidade) FROM corona.movimentos_remessa m
               WHERE m.remessa_id = i.remessa_id AND m.produto_id = i.produto_id), 0)
        FROM corona.itens_remessa i
       WHERE i.remessa_id = ${texto(maletaId)} AND i.produto_id = ${texto(peca!.id)} AND i.deleted_at IS NULL`);
    expect(saldoNoServidor).toBe(-2);
    const saldoLocal = a.ler<{ saldo: number }>(
      `SELECT i.qtd_enviada + coalesce((SELECT sum(m.quantidade) FROM movimentos_remessa m
               WHERE m.remessa_id = i.remessa_id AND m.produto_id = i.produto_id AND m.deleted_at IS NULL), 0) AS saldo
         FROM itens_remessa i WHERE i.remessa_id = ? AND i.produto_id = ? AND i.deleted_at IS NULL`,
      maletaId,
      peca!.id,
    )[0]!.saldo;
    expect(saldoLocal).toBe(-2);
    expect(a.outbox().every((o) => o.situacao === 'ENVIADO')).toBe(true);

    await cenario.afirmarNoFim([a]);
  });
});
