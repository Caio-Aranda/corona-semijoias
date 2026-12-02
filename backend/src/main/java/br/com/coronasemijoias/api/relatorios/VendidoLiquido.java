package br.com.coronasemijoias.api.relatorios;

import static br.com.coronasemijoias.api.relatorios.MotorDeRelatorio.idOpcional;

import br.com.coronasemijoias.api.relatorios.MotorDeRelatorio.Consulta;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * A consulta única do <b>vendido líquido</b> (§13, item 2; ADR-0015, itens 3 e 4): uma linha por peça de cada venda, com o
 * vendido (preço x quantidade - desconto da linha), o devolvido (devoluções e trocas não canceladas, pelo preço que o cliente
 * pagou) e o líquido (vendido - devolvido). Os relatórios de vendas, a curva ABC e, nas tarefas seguintes, o resultado do
 * período e o painel da semana agrupam ESTA consulta e só ela: o mesmo número em dois lugares sai da mesma conta.
 *
 * <p>O Dólar e o Guarani de cada linha são calculados pela cotação do dia da venda (a que ficou na venda; vazio se não havia
 * cotação), linha a linha; o total em Dólar ou em Guarani é a soma das linhas já convertidas (§12). Nada convertido é gravado.
 * A venda estornada aparece com {@code status = 'ESTORNADA'}: quem soma o vendido líquido usa só as {@code 'CONCLUIDA'}.
 * Nenhum custo passa por aqui. O dia da venda é o dia de Brasília.
 *
 * <p>Desde o ADR-0017 a consulta tem duas origens ({@code origem}): {@code VENDA} (as vendas do Corona Vendas) e {@code NOTA}
 * (o consignado ao cliente: uma linha por item do acerto da nota com peças vendidas, VD = DX - DV, pelo preço da maleta, no
 * dia do acerto; o DV é peça que não foi vendida, não devolução). A coluna {@code documento} é o número da nota
 * (semana-sequência) e só vem preenchida na origem {@code NOTA}.
 *
 * <p>Acerto da nota desfeito (issue #378; adendo de 02/12/2026 do ADR-0017): a linha do acerto continua {@code CONCLUIDA} no
 * dia do acerto, mesmo estornado, e o estorno ganha, por item, uma linha {@code CONCLUIDA} com {@code estorno = true}, no dia
 * de Brasília do estorno, com peças, vendido e líquido de sinal trocado, a MESMA cotação do acerto e o custo do dia do acerto
 * ({@code dia_do_custo}): o par soma zero em Real, Dólar, Guarani e custo, e o mês do acerto não muda. Só a origem
 * {@code NOTA} faz isso; a venda do Corona Vendas estornada continua {@code ESTORNADA}, fora dos totais. {@code dia_do_custo}
 * é o dia em que o custo da peça é lido (nas outras linhas, o próprio {@code dia}).
 */
public final class VendidoLiquido {

    /** As linhas do vendido líquido, para usar como {@code FROM (...) l}. */
    public static final String FONTE = """
            SELECT iv.id AS item_id, v.id AS venda_id, v.vendedor_id, vd.nome AS vendedor, vd.praca_id, pc.nome AS praca,
                   v.cliente_id, cl.nome AS cliente, iv.produto_id, p.nome AS produto, p.referencia, p.categoria_id,
                   ca.nome AS categoria, p.foto_principal_hash,
                   (SELECT cd.codigo FROM corona.produto_codigos cd WHERE cd.produto_id = p.id AND cd.deleted_at IS NULL
                     ORDER BY cd.principal DESC, cd.created_at LIMIT 1) AS codigo,
                   v.status, v.vendida_em, (v.vendida_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
                   v.estornada_em, ue.nome AS estornada_por, v.motivo_estorno,
                   iv.quantidade AS qtd_vendida,
                   iv.preco_unitario * iv.quantidade - iv.desconto AS bruto, iv.desconto AS desconto,
                   coalesce(dv.pecas, 0) AS qtd_devolvida, coalesce(dv.valor, 0) AS devolvido,
                   iv.preco_unitario * iv.quantidade - iv.desconto - coalesce(dv.valor, 0) AS liquido,
                   iv.quantidade - coalesce(dv.pecas, 0) AS pecas,
                   CASE WHEN ct.origem = 'DONA' THEN to_char(ct.vigente_desde AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI')
                        ELSE ct.data_cotacao::text END AS data_cotacao, ct.usd_venda, ct.pyg_venda,
                   'VENDA' AS origem, NULL::text AS documento, false AS estorno,
                   (v.vendida_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia_do_custo
              FROM corona.itens_venda iv
              JOIN corona.vendas v ON v.id = iv.venda_id AND v.deleted_at IS NULL
              JOIN corona.vendedores vd ON vd.id = v.vendedor_id
              LEFT JOIN corona.pracas pc ON pc.id = vd.praca_id
              JOIN corona.clientes cl ON cl.id = v.cliente_id
              JOIN corona.produtos p ON p.id = iv.produto_id
              JOIN corona.categorias ca ON ca.id = p.categoria_id
              LEFT JOIN corona.cotacoes ct ON ct.id = v.cotacao_id
              LEFT JOIN corona.usuarios ue ON ue.id = v.estornada_por
              LEFT JOIN LATERAL (SELECT sum(i.quantidade) AS pecas, sum(i.valor) AS valor
                                   FROM corona.itens_devolucao i JOIN corona.devolucoes d ON d.id = i.devolucao_id
                                  WHERE i.item_venda_id = iv.id AND d.situacao <> 'CANCELADA' AND d.deleted_at IS NULL) dv ON true
             WHERE iv.deleted_at IS NULL
            UNION ALL
            SELECT ia.id AS item_id, a.id AS venda_id, a.vendedor_id, vd.nome AS vendedor, vd.praca_id, pc.nome AS praca,
                   n.cliente_id, cl.nome AS cliente, ia.produto_id, p.nome AS produto, p.referencia, p.categoria_id,
                   ca.nome AS categoria, p.foto_principal_hash,
                   (SELECT cd.codigo FROM corona.produto_codigos cd WHERE cd.produto_id = p.id AND cd.deleted_at IS NULL
                     ORDER BY cd.principal DESC, cd.created_at LIMIT 1) AS codigo,
                   'CONCLUIDA' AS status,
                   a.acertado_em AS vendida_em, (a.acertado_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
                   a.estornado_em AS estornada_em, NULL::text AS estornada_por, a.motivo_estorno,
                   ia.qtd_dx - ia.qtd_dv AS qtd_vendida,
                   (ia.qtd_dx - ia.qtd_dv) * ia.preco_unitario AS bruto, 0::numeric AS desconto,
                   0 AS qtd_devolvida, 0::numeric AS devolvido,
                   (ia.qtd_dx - ia.qtd_dv) * ia.preco_unitario AS liquido,
                   ia.qtd_dx - ia.qtd_dv AS pecas,
                   CASE WHEN ct.origem = 'DONA' THEN to_char(ct.vigente_desde AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI')
                        ELSE ct.data_cotacao::text END AS data_cotacao, ct.usd_venda, ct.pyg_venda,
                   'NOTA' AS origem, lpad(s.numero::text, 7, '0') || '-' || lpad(n.sequencia::text, 2, '0') AS documento,
                   false AS estorno, (a.acertado_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia_do_custo
              FROM corona.itens_acerto_nota ia
              JOIN corona.acertos_nota a ON a.id = ia.acerto_id AND a.deleted_at IS NULL
              JOIN corona.notas_consignado n ON n.id = a.nota_id
              JOIN corona.semanas_vendedor s ON s.id = n.semana_id
              JOIN corona.vendedores vd ON vd.id = a.vendedor_id
              LEFT JOIN corona.pracas pc ON pc.id = vd.praca_id
              JOIN corona.clientes cl ON cl.id = n.cliente_id
              JOIN corona.produtos p ON p.id = ia.produto_id
              JOIN corona.categorias ca ON ca.id = p.categoria_id
              LEFT JOIN corona.cotacoes ct ON ct.id = a.cotacao_id
             WHERE ia.qtd_dx > ia.qtd_dv
            UNION ALL
            SELECT md5(ia.id::text || 'estorno')::uuid AS item_id, a.id AS venda_id, a.vendedor_id, vd.nome AS vendedor, vd.praca_id,
                   pc.nome AS praca, n.cliente_id, cl.nome AS cliente, ia.produto_id, p.nome AS produto, p.referencia, p.categoria_id,
                   ca.nome AS categoria, p.foto_principal_hash,
                   (SELECT cd.codigo FROM corona.produto_codigos cd WHERE cd.produto_id = p.id AND cd.deleted_at IS NULL
                     ORDER BY cd.principal DESC, cd.created_at LIMIT 1) AS codigo,
                   'CONCLUIDA' AS status,
                   a.estornado_em AS vendida_em, (a.estornado_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia,
                   a.estornado_em AS estornada_em, NULL::text AS estornada_por, a.motivo_estorno,
                   -(ia.qtd_dx - ia.qtd_dv) AS qtd_vendida,
                   -((ia.qtd_dx - ia.qtd_dv) * ia.preco_unitario) AS bruto, 0::numeric AS desconto,
                   0 AS qtd_devolvida, 0::numeric AS devolvido,
                   -((ia.qtd_dx - ia.qtd_dv) * ia.preco_unitario) AS liquido,
                   -(ia.qtd_dx - ia.qtd_dv) AS pecas,
                   CASE WHEN ct.origem = 'DONA' THEN to_char(ct.vigente_desde AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI')
                        ELSE ct.data_cotacao::text END AS data_cotacao, ct.usd_venda, ct.pyg_venda,
                   'NOTA' AS origem, lpad(s.numero::text, 7, '0') || '-' || lpad(n.sequencia::text, 2, '0') AS documento,
                   true AS estorno, (a.acertado_em AT TIME ZONE 'America/Sao_Paulo')::date AS dia_do_custo
              FROM corona.itens_acerto_nota ia
              JOIN corona.acertos_nota a ON a.id = ia.acerto_id AND a.deleted_at IS NULL AND a.estornado_em IS NOT NULL
              JOIN corona.notas_consignado n ON n.id = a.nota_id
              JOIN corona.semanas_vendedor s ON s.id = n.semana_id
              JOIN corona.vendedores vd ON vd.id = a.vendedor_id
              LEFT JOIN corona.pracas pc ON pc.id = vd.praca_id
              JOIN corona.clientes cl ON cl.id = n.cliente_id
              JOIN corona.produtos p ON p.id = ia.produto_id
              JOIN corona.categorias ca ON ca.id = p.categoria_id
              LEFT JOIN corona.cotacoes ct ON ct.id = a.cotacao_id
             WHERE ia.qtd_dx > ia.qtd_dv""";

    static final String CONCLUIDA = "l.status = 'CONCLUIDA'";

    private VendidoLiquido() {
    }

    /** O pedido da pessoa: os filtros que valem para qualquer relatório feito sobre o vendido líquido. */
    record Recorte(String busca, String vendedorId, String pracaId, String clienteId, String produtoId, String categoriaId,
            LocalDate de, LocalDate ate) {
    }

    /**
     * As condições do pedido, sobre as linhas ({@code l}). O período conta dias de Brasília, inclusive nas duas pontas, sobre a
     * data da venda. Devolve uma consulta só com condições e parâmetros, para juntar à que agrupa a fonte.
     */
    static Consulta filtrar(Recorte r) {
        MotorDeRelatorio.conferirPeriodo(r.de(), r.ate());
        Consulta c = new Consulta("", "", "", List.of());
        uuid(c, r.vendedorId(), "vendedor", "l.vendedor_id = :vendedor");
        uuid(c, r.pracaId(), "praca", "l.praca_id = :praca");
        uuid(c, r.clienteId(), "cliente", "l.cliente_id = :cliente");
        uuid(c, r.produtoId(), "produto", "l.produto_id = :produto");
        uuid(c, r.categoriaId(), "categoria", "l.categoria_id = :categoria");
        if (r.de() != null) {
            c.onde("l.dia >= :periodoDe", "periodoDe", r.de());
        }
        if (r.ate() != null) {
            c.onde("l.dia <= :periodoAte", "periodoAte", r.ate());
        }
        c.busca(r.busca(), "l.vendedor", "l.cliente", "l.produto", "l.referencia", "l.codigo");
        return c;
    }

    private static void uuid(Consulta c, String valor, String campo, String condicao) {
        UUID id = idOpcional(valor, campo);
        if (id != null) {
            c.onde(condicao, campo, id);
        }
    }

    /**
     * A soma, nas linhas de um grupo, de um valor em Real convertido para Dólar ({@code usd_venda}, 2 casas) ou Guarani
     * ({@code pyg_venda}, sem casas), linha a linha. Vazio se alguma linha do grupo não tinha cotação.
     */
    private static String somaEm(String valor, String cotacao, int casas) {
        return "CASE WHEN count(*) FILTER (WHERE l." + cotacao + " IS NULL) > 0 THEN NULL ELSE "
                + "coalesce(sum(round((" + valor + ") / l." + cotacao + ", " + casas + ")), 0) END";
    }

    static String somaEmDolar(String valor) {
        return somaEm(valor, "usd_venda", 2);
    }

    static String somaEmGuarani(String valor) {
        return somaEm(valor, "pyg_venda", 0);
    }
}
