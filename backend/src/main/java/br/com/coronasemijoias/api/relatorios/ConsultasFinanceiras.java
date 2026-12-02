package br.com.coronasemijoias.api.relatorios;

import br.com.coronasemijoias.api.cotacoes.CotacaoVigente;
import static br.com.coronasemijoias.api.relatorios.MotorDeRelatorio.DefinicaoDeTotal.emTresMoedas;
import static br.com.coronasemijoias.api.relatorios.MotorDeRelatorio.idOpcional;
import static br.com.coronasemijoias.api.remessas.SqlDaMaleta.dolar;
import static br.com.coronasemijoias.api.remessas.SqlDaMaleta.guarani;

import br.com.coronasemijoias.api.cadastros.Validacoes;
import br.com.coronasemijoias.api.relatorios.MotorDeRelatorio.Consulta;
import br.com.coronasemijoias.api.relatorios.MotorDeRelatorio.DefinicaoDeTotal;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Relatórios financeiros da dona (tarefa 7.12, §12): acerto por vendedor e semana, faltas e pendências, esperado x contado,
 * contas a receber e a pagar, inadimplência, fluxo de caixa, recebimentos por forma e comissões. Só leitura, no motor dos
 * demais relatórios: linhas, rodapé e detalhamento saem das MESMAS condições, e a soma é feita no banco em NUMERIC.
 *
 * <p>Tudo é gravado em Real. Dólar e Guarani só aparecem na tela, pela cotação do dia de cada lançamento: a gravada no
 * fechamento, para o que nasce do acerto (ADR-0006, item 11), e a do dia em que o registro nasceu, para o resto. O rodapé
 * soma as linhas já convertidas. Nenhum custo, cheque, cartão ou entrada aparece aqui.
 */
@Service
public class ConsultasFinanceiras {

    private static final ZoneId BRASILIA = ZoneId.of("America/Sao_Paulo");
    private static final String TODOS = "true";

    /** Um filtro só para todos os relatórios; cada relatório usa os campos que fazem sentido para ele. */
    public record Filtros(String busca, String vendedorId, String semanaId, String clienteId, String fornecedorId,
            String compraId, String produtoId, String tipo, String situacao, String devedor, String forma, String origem,
            String momento, LocalDate de, LocalDate ate, String recorte, Integer pagina, Integer tamanho, String pracaId) {

        /** Sem praça (todos os relatórios que já existiam). */
        public Filtros(String busca, String vendedorId, String semanaId, String clienteId, String fornecedorId, String compraId,
                String produtoId, String tipo, String situacao, String devedor, String forma, String origem, String momento,
                LocalDate de, LocalDate ate, String recorte, Integer pagina, Integer tamanho) {
            this(busca, vendedorId, semanaId, clienteId, fornecedorId, compraId, produtoId, tipo, situacao, devedor, forma, origem,
                    momento, de, ate, recorte, pagina, tamanho, null);
        }
    }

    public record LinhaDeAcerto(UUID id, UUID vendedorId, String vendedor, UUID semanaId, int semana, Instant fechadoEm,
            BigDecimal percentual, String dataDaCotacao, BigDecimal vendidoBruto, BigDecimal vendidoBrutoEmDolar,
            BigDecimal vendidoBrutoEmGuarani, BigDecimal descontos, BigDecimal descontosEmDolar,
            BigDecimal descontosEmGuarani, BigDecimal devolvido, BigDecimal devolvidoEmDolar, BigDecimal devolvidoEmGuarani,
            BigDecimal comissao, BigDecimal comissaoEmDolar, BigDecimal comissaoEmGuarani, BigDecimal faltasCobradas,
            BigDecimal faltasCobradasEmDolar, BigDecimal faltasCobradasEmGuarani, BigDecimal liquido,
            BigDecimal liquidoEmDolar, BigDecimal liquidoEmGuarani, BigDecimal recebidoNoAcerto,
            BigDecimal recebidoNoAcertoEmDolar, BigDecimal recebidoNoAcertoEmGuarani, BigDecimal ficouDevendo,
            BigDecimal ficouDevendoEmDolar, BigDecimal ficouDevendoEmGuarani) {
    }

    public record LinhaDePendencia(UUID id, UUID acertoId, UUID vendedorId, String vendedor, int semana, String tipo,
            String situacao, String produto, Integer quantidade, BigDecimal valorEmReais, BigDecimal valorEmDolar,
            BigDecimal valorEmGuarani, String dataDaCotacao) {
    }

    public record LinhaDeEsperadoEContado(UUID id, UUID acertoId, UUID vendedorId, String vendedor, int semana,
            UUID produtoId, String produto, String referencia, int esperado, int contadoBoa, int contadoDefeito, int falta,
            int defeitoAprovado, BigDecimal valorDaFaltaEmReais, BigDecimal valorDaFaltaEmDolar,
            BigDecimal valorDaFaltaEmGuarani, String dataDaCotacao) {
    }

    public record LinhaDeConta(UUID id, String devedorTipo, String parte, UUID vendedorId, String vendedor, int parcela,
            int totalParcelas, LocalDate vencimento, String situacao, int diasDeAtraso, String dataDaCotacao,
            BigDecimal valorEmReais, BigDecimal valorEmDolar, BigDecimal valorEmGuarani, BigDecimal pagoEmReais,
            BigDecimal pagoEmDolar, BigDecimal pagoEmGuarani, BigDecimal canceladoEmReais, BigDecimal canceladoEmDolar,
            BigDecimal canceladoEmGuarani, BigDecimal emAbertoEmReais, BigDecimal emAbertoEmDolar,
            BigDecimal emAbertoEmGuarani, String origem, String documento) {
    }

    public record LinhaDeCaixa(UUID id, LocalDate data, String tipo, String forma, String categoria, String origem,
            String descricao, boolean estorno, BigDecimal valorEmReais, BigDecimal valorEmDolar, BigDecimal valorEmGuarani,
            String dataDaCotacao) {
    }

    public record LinhaDeRecebimento(UUID id, UUID vendedorId, String vendedor, String forma, String momento,
            String aplicadoEm, Instant recebidoEm, boolean estorno, String motivo, BigDecimal valorEmReais,
            BigDecimal valorEmDolar, BigDecimal valorEmGuarani, String dataDaCotacao, String moeda,
            BigDecimal valorNaMoeda, String origem, String cliente, String documento) {
    }

    public record LinhaDeComissao(UUID id, UUID vendedorId, String vendedor, UUID semanaId, int semana, Instant fechadoEm,
            Long vendidoEmGuarani, Integer metaEmGuarani, BigDecimal percentual, String situacao, BigDecimal base,
            BigDecimal comissaoEmReais, BigDecimal comissaoEmDolar, BigDecimal comissaoEmGuarani, String dataDaCotacao) {
    }

    // --- pedaços de SQL ---

    private static final String COTACAO_GRAVADA = "LEFT JOIN corona.cotacoes ct ON ct.id = a.cotacao_id";

    /** A cotação vigente no momento (timestamptz) do lançamento (ADR-0006, item 15). */
    private static String cotacaoNoMomento(String momento) {
        return CotacaoVigente.joinDoMomento(momento, "c.data_cotacao, c.origem, c.vigente_desde, c.usd_venda, c.pyg_venda");
    }

    private static final String MOMENTO_DE_CRIACAO = "cr.created_at";

    /** O acerto com o vendedor, a semana e a cotação gravada (visível no pacote: o painel semanal usa o mesmo texto, tarefa 8.7). */
    static final String DE_ACERTO = "corona.acertos a JOIN corona.vendedores v ON v.id = a.vendedor_id "
            + "JOIN corona.semanas s ON s.id = a.semana_id " + COTACAO_GRAVADA;

    /** O dia (de Brasília) de um instante. */
    private static String diaDe(String instante) {
        return "(" + instante + " AT TIME ZONE 'America/Sao_Paulo')::date";
    }

    /** A situação de um débito pelo valor e pelo pago (nunca vencida: o consignado não tem prazo, ADR-0017, item 4). */
    private static String situacaoDoDebito(String valor, String pago) {
        return "CASE WHEN " + valor + " - " + pago + " <= 0 THEN 'PAGA' WHEN " + pago + " > 0 THEN 'PARCIAL' ELSE 'ABERTA' END";
    }

    /** O número semana-sequência (nota ou recibo do consignado). */
    private static String numeroDaSemana(String semana, String sequencia) {
        return "lpad(" + semana + ".numero::text, 7, '0') || '-' || lpad(" + sequencia + "::text, 2, '0')";
    }

    /** A cotação vigente no momento (timestamptz) dado: só o id, para a linha de uma união que não tem cotação gravada. */
    private static String cotacaoDoMomento(String momento) {
        return "(SELECT k.id FROM corona.cotacoes k WHERE k.vigente_desde <= " + momento + " ORDER BY k.vigente_desde DESC, k.id DESC "
                + "LIMIT 1)";
    }

    /**
     * As contas a receber de três origens, com as mesmas colunas da tabela e mais {@code origem} e {@code documento} (ADR-0017,
     * item 4): {@code CONTA} (as de sempre), {@code NOTA_CONSIGNADO} (o débito do acerto da nota ativo: o bruto, abatido pelas
     * aplicações dos recibos) e {@code FALTA_DA_MALETA} (a falta cobrada do representante no Fechamento da maleta, abatida pelos
     * pagamentos da cobrança). As duas últimas têm uma parcela só, na data do acerto ou da conclusão do fechamento.
     */
    private static final String CONTAS_DE_TODAS_AS_ORIGENS = "(SELECT cr.id, cr.devedor_tipo, cr.vendedor_id, cr.cliente_id, cr.venda_id, "
            + "cr.parcela, cr.total_parcelas, cr.vencimento, cr.status, cr.valor, cr.valor_pago, cr.valor_cancelado, cr.deleted_at, "
            + "cr.created_at, 'CONTA' AS origem, NULL::text AS documento FROM corona.contas_receber cr "
            + "UNION ALL SELECT a.id, 'CLIENTE', a.vendedor_id, n.cliente_id, NULL::uuid, 1, 1, " + diaDe("a.acertado_em") + ", "
            + situacaoDoDebito("a.bruto", "g.pago") + ", a.bruto, g.pago, 0::numeric, a.deleted_at, a.acertado_em, 'NOTA_CONSIGNADO', "
            + numeroDaSemana("s", "n.sequencia") + " FROM corona.acertos_nota a JOIN corona.notas_consignado n ON n.id = a.nota_id "
            + "JOIN corona.semanas_vendedor s ON s.id = n.semana_id CROSS JOIN LATERAL (SELECT coalesce(sum(ap.valor), 0) AS pago "
            + "FROM corona.aplicacoes_recibo ap WHERE ap.acerto_id = a.id) g WHERE a.estornado_em IS NULL "
            + "UNION ALL SELECT pm.id, 'VENDEDOR', pm.vendedor_id, NULL::uuid, NULL::uuid, 1, 1, " + diaDe("f.concluido_em") + ", "
            + situacaoDoDebito("pm.valor", "g.pago") + ", pm.valor, g.pago, 0::numeric, NULL::timestamptz, f.concluido_em, "
            + "'FALTA_DA_MALETA', r.codigo FROM corona.pendencias_da_maleta pm "
            + "JOIN corona.fechamentos_maleta f ON f.id = pm.fechamento_id AND f.situacao = 'CONCLUIDO' "
            + "JOIN corona.remessas r ON r.id = pm.remessa_id CROSS JOIN LATERAL (SELECT coalesce(sum(pg.valor), 0) AS pago "
            + "FROM corona.pagamentos_cobranca_maleta pg WHERE pg.pendencia_id = pm.id) g "
            + "WHERE pm.decisao = 'COBRAR_DO_REPRESENTANTE') cr";

    private static final String DE_CONTA_A_RECEBER = CONTAS_DE_TODAS_AS_ORIGENS + " LEFT JOIN corona.vendas vd ON vd.id = cr.venda_id "
            + "LEFT JOIN corona.clientes cl ON cl.id = cr.cliente_id "
            + "LEFT JOIN corona.vendedores v ON v.id = coalesce(cr.vendedor_id, vd.vendedor_id) "
            + cotacaoNoMomento(MOMENTO_DE_CRIACAO);

    private static final String EM_ABERTO = "(cr.valor - cr.valor_pago - cr.valor_cancelado)";
    private static final String NAO_PAGA = "cr.status IN ('ABERTA', 'PARCIAL')";

    private final MotorDeRelatorio motor;
    private final Clock relogio;

    ConsultasFinanceiras(MotorDeRelatorio motor, Clock relogio) {
        this.motor = motor;
        this.relogio = relogio;
    }

    // --- filtros comuns ---

    private static boolean preenchido(String v) {
        return v != null && !v.isBlank();
    }

    private static String escolha(String pedida, List<String> validas, String campo, String mensagem) {
        if (!preenchido(pedida)) {
            return null;
        }
        String s = pedida.strip().toUpperCase();
        if (!validas.contains(s)) {
            throw Validacoes.recusar(campo, mensagem);
        }
        return s;
    }

    private static void uuid(Consulta c, String valor, String campo, String condicao) {
        UUID id = idOpcional(valor, campo);
        if (id != null) {
            c.onde(condicao, campo, id);
        }
    }

    private static void periodoEmDias(Consulta c, String coluna, LocalDate de, LocalDate ate) {
        MotorDeRelatorio.conferirPeriodo(de, ate);
        if (de != null) {
            c.onde(coluna + " >= :diaDe", "diaDe", de);
        }
        if (ate != null) {
            c.onde(coluna + " <= :diaAte", "diaAte", ate);
        }
    }

    /** A coluna em Real (pelo nome dela) e o Dólar e o Guarani dela, pela cotação {@code ct}: sufixos _d e _g. */
    static String colunasEmMoedas(String expressao, String apelido) {
        return expressao + (expressao.startsWith("a.") ? "" : " AS " + apelido) + ", " + dolar(expressao) + " AS "
                + apelido + "_d, " + guarani(expressao) + " AS " + apelido + "_g";
    }

    private static BigDecimal reais(ResultSet rs, String coluna) throws SQLException {
        return MotorDeRelatorio.reais(rs, coluna);
    }

    private LocalDate hoje() {
        return LocalDate.ofInstant(relogio.instant(), BRASILIA);
    }

    private static Instant instante(ResultSet rs, String coluna) throws SQLException {
        OffsetDateTime v = rs.getObject(coluna, OffsetDateTime.class);
        return v == null ? null : v.toInstant();
    }

    private static DefinicaoDeTotal soma(String chave, String rotulo, String predicado, String valor) {
        return emTresMoedas(chave, rotulo, predicado, null, valor, dolar(valor), guarani(valor));
    }

    private <L> RelatorioDeCadastro<L> executar(Consulta c, Filtros f, org.springframework.jdbc.core.RowMapper<L> linha) {
        return motor.executar(c, f.recorte(), f.pagina(), f.tamanho(), linha);
    }

    // --- 1. acerto por vendedor e semana ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeAcerto> acertos(Filtros f) {
        List<DefinicaoDeTotal> totais = List.of(
                soma("vendido", "Vendido", TODOS, "a.vendido_bruto"),
                soma("descontos", "Descontos concedidos", TODOS, "a.descontos"),
                soma("devolvido", "Devolvido", TODOS, "a.devolvido"),
                soma("comissao", "Comissão do vendedor", TODOS, "a.comissao"),
                soma("faltas", "Faltas cobradas", TODOS, "a.faltas_cobradas"),
                soma("liquido", "Valor do acerto", TODOS, "a.liquido"),
                soma("recebido", "Recebido no acerto", TODOS, "a.recebido_no_acerto"),
                soma("devendo", "Ficou devendo", TODOS, "a.ficou_devendo"));
        Consulta c = new Consulta("a.id, a.vendedor_id, v.nome AS vendedor, a.semana_id, s.numero AS semana, a.fechado_em, "
                + "a.percentual_comissao, " + CotacaoVigente.SQL_DATA_DA_COTACAO + ", " + colunasEmMoedas("a.vendido_bruto", "vendido_bruto") + ", "
                + colunasEmMoedas("a.descontos", "descontos") + ", " + colunasEmMoedas("a.devolvido", "devolvido") + ", "
                + colunasEmMoedas("a.comissao", "comissao") + ", " + colunasEmMoedas("a.faltas_cobradas", "faltas") + ", "
                + colunasEmMoedas("a.liquido", "liquido") + ", " + colunasEmMoedas("a.recebido_no_acerto", "recebido")
                + ", " + colunasEmMoedas("a.ficou_devendo", "devendo"), DE_ACERTO, "a.fechado_em DESC, a.id", totais);
        c.onde("a.status = 'ACERTADO'");
        uuid(c, f.vendedorId(), "vendedor", "a.vendedor_id = :vendedor");
        uuid(c, f.semanaId(), "semana", "a.semana_id = :semana");
        uuid(c, f.pracaId(), "praca", "v.praca_id = :praca");
        c.periodo("a.fechado_em", f.de(), f.ate());
        MotorDeRelatorio.conferirPeriodo(f.de(), f.ate());
        c.busca(f.busca(), "v.nome");
        return executar(c, f, (rs, n) -> new LinhaDeAcerto(rs.getObject("id", UUID.class),
                rs.getObject("vendedor_id", UUID.class), rs.getString("vendedor"), rs.getObject("semana_id", UUID.class),
                rs.getInt("semana"), instante(rs, "fechado_em"), rs.getBigDecimal("percentual_comissao"),
                rs.getString("data_cotacao"), reais(rs, "vendido_bruto"), rs.getBigDecimal("vendido_bruto_d"),
                rs.getBigDecimal("vendido_bruto_g"), reais(rs, "descontos"), rs.getBigDecimal("descontos_d"),
                rs.getBigDecimal("descontos_g"), reais(rs, "devolvido"), rs.getBigDecimal("devolvido_d"),
                rs.getBigDecimal("devolvido_g"), reais(rs, "comissao"), rs.getBigDecimal("comissao_d"),
                rs.getBigDecimal("comissao_g"), reais(rs, "faltas_cobradas"), rs.getBigDecimal("faltas_d"),
                rs.getBigDecimal("faltas_g"), reais(rs, "liquido"), rs.getBigDecimal("liquido_d"),
                rs.getBigDecimal("liquido_g"), reais(rs, "recebido_no_acerto"), rs.getBigDecimal("recebido_d"),
                rs.getBigDecimal("recebido_g"), reais(rs, "ficou_devendo"), rs.getBigDecimal("devendo_d"),
                rs.getBigDecimal("devendo_g")));
    }

    // --- 2. faltas e pendências ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDePendencia> pendencias(Filtros f) {
        String valor = "p.valor";
        List<DefinicaoDeTotal> totais = List.of(
                soma("geral", "Todas as pendências", TODOS, valor),
                soma("abertas", "Ainda em aberto", "p.status = 'ABERTA'", valor),
                soma("cobradas", "Cobradas do vendedor", "p.status = 'COBRADA'", valor),
                soma("assumidas", "A loja assumiu", "p.status = 'ASSUMIDA_PELA_LOJA'", valor),
                soma("encontradas", "Peças encontradas", "p.status = 'ENCONTRADA'", valor));
        Consulta c = new Consulta("p.id, p.acerto_id, p.vendedor_id, v.nome AS vendedor, s.numero AS semana, p.tipo, "
                + "p.status, pr.nome AS produto, p.quantidade, p.valor, " + dolar(valor) + " AS dolar, " + guarani(valor)
                + " AS guarani, " + CotacaoVigente.SQL_DATA_DA_COTACAO + "",
                "corona.pendencias_acerto p JOIN corona.acertos a ON a.id = p.acerto_id "
                        + "JOIN corona.vendedores v ON v.id = p.vendedor_id JOIN corona.semanas s ON s.id = a.semana_id "
                        + "LEFT JOIN corona.produtos pr ON pr.id = p.produto_id " + COTACAO_GRAVADA,
                "a.fechado_em DESC NULLS LAST, p.id", totais);
        c.onde("a.status = 'ACERTADO'");
        uuid(c, f.vendedorId(), "vendedor", "p.vendedor_id = :vendedor");
        uuid(c, f.semanaId(), "semana", "a.semana_id = :semana");
        uuid(c, f.pracaId(), "praca", "v.praca_id = :praca");
        uuid(c, f.produtoId(), "produto", "p.produto_id = :produto");
        String tipo = escolha(f.tipo(), List.of("FALTA", "DEFEITO", "DEVOLUCAO_NAO_ACEITA", "CREDITO_SEM_SALDO_NAO_ACEITO"),
                "tipo", "Escolha falta, defeito, devolução não aceita ou crédito sem saldo.");
        if (tipo != null) {
            c.onde("p.tipo = :tipo", "tipo", tipo);
        }
        String situacao = escolha(f.situacao(), List.of("ABERTA", "COBRADA", "ASSUMIDA_PELA_LOJA", "ENCONTRADA", "APROVADA",
                "RECUSADA"), "situacao", "Escolha uma das situações da lista.");
        if (situacao != null) {
            c.onde("p.status = :situacao", "situacao", situacao);
        }
        c.periodo("a.fechado_em", f.de(), f.ate());
        MotorDeRelatorio.conferirPeriodo(f.de(), f.ate());
        c.busca(f.busca(), "v.nome", "pr.nome");
        return executar(c, f, (rs, n) -> new LinhaDePendencia(rs.getObject("id", UUID.class),
                rs.getObject("acerto_id", UUID.class), rs.getObject("vendedor_id", UUID.class), rs.getString("vendedor"),
                rs.getInt("semana"), rs.getString("tipo"), rs.getString("status"), rs.getString("produto"),
                (Integer) rs.getObject("quantidade"), MotorDeRelatorio.reais(rs, "valor"), rs.getBigDecimal("dolar"),
                rs.getBigDecimal("guarani"), rs.getString("data_cotacao")));
    }

    // --- 3. esperado x contado ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeEsperadoEContado> esperadoEContado(Filtros f) {
        String valorFalta = "(i.falta * coalesce(i.preco_remessa, 0))";
        List<DefinicaoDeTotal> totais = List.of(
                emTresMoedas("esperado", "Peças esperadas", TODOS, "i.esperado", null, null, null),
                emTresMoedas("contado", "Peças contadas", TODOS, "i.contado_boa + i.contado_defeito", null, null, null),
                emTresMoedas("faltas", "Peças que faltaram", "i.falta > 0", "i.falta", valorFalta, dolar(valorFalta),
                        guarani(valorFalta)));
        Consulta c = new Consulta("i.id, i.acerto_id, a.vendedor_id, v.nome AS vendedor, s.numero AS semana, i.produto_id, "
                + "p.nome AS produto, p.referencia, i.esperado, i.contado_boa, i.contado_defeito, i.falta, "
                + "i.defeito_aprovado, " + valorFalta + " AS valor_falta, " + dolar(valorFalta) + " AS dolar, "
                + guarani(valorFalta) + " AS guarani, " + CotacaoVigente.SQL_DATA_DA_COTACAO + "",
                "corona.itens_acerto i JOIN corona.acertos a ON a.id = i.acerto_id "
                        + "JOIN corona.vendedores v ON v.id = a.vendedor_id JOIN corona.semanas s ON s.id = a.semana_id "
                        + "JOIN corona.produtos p ON p.id = i.produto_id " + COTACAO_GRAVADA,
                "a.fechado_em DESC, lower(p.nome), i.id", totais);
        c.onde("a.status = 'ACERTADO'");
        uuid(c, f.vendedorId(), "vendedor", "a.vendedor_id = :vendedor");
        uuid(c, f.semanaId(), "semana", "a.semana_id = :semana");
        uuid(c, f.produtoId(), "produto", "i.produto_id = :produto");
        c.periodo("a.fechado_em", f.de(), f.ate());
        MotorDeRelatorio.conferirPeriodo(f.de(), f.ate());
        c.busca(f.busca(), "v.nome", "p.nome", "p.referencia");
        return executar(c, f, (rs, n) -> new LinhaDeEsperadoEContado(rs.getObject("id", UUID.class),
                rs.getObject("acerto_id", UUID.class), rs.getObject("vendedor_id", UUID.class), rs.getString("vendedor"),
                rs.getInt("semana"), rs.getObject("produto_id", UUID.class), rs.getString("produto"),
                rs.getString("referencia"), rs.getInt("esperado"), rs.getInt("contado_boa"), rs.getInt("contado_defeito"),
                rs.getInt("falta"), rs.getInt("defeito_aprovado"), MotorDeRelatorio.reais(rs, "valor_falta"),
                rs.getBigDecimal("dolar"), rs.getBigDecimal("guarani"), rs.getString("data_cotacao")));
    }

    // --- 4 e 5. contas a receber e inadimplência ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeConta> contasAReceber(Filtros f) {
        return contasAReceber(f, false);
    }

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeConta> inadimplencia(Filtros f) {
        return contasAReceber(f, true);
    }

    private RelatorioDeCadastro<LinhaDeConta> contasAReceber(Filtros f, boolean soVencidas) {
        List<DefinicaoDeTotal> totais = soVencidas
                ? List.of(
                        soma("vencido", "Total vencido", TODOS, EM_ABERTO),
                        soma("ate30", "Vencido há até 30 dias", "(:hoje - cr.vencimento) <= 30", EM_ABERTO),
                        soma("de31a60", "Vencido há 31 a 60 dias", "(:hoje - cr.vencimento) BETWEEN 31 AND 60", EM_ABERTO),
                        soma("mais60", "Vencido há mais de 60 dias", "(:hoje - cr.vencimento) > 60", EM_ABERTO))
                : List.of(
                        soma("valor", "Valor das parcelas", TODOS, "cr.valor"),
                        soma("pago", "Já recebido", "cr.valor_pago > 0", "cr.valor_pago"),
                        soma("cancelado", "Cancelado", "cr.valor_cancelado > 0", "cr.valor_cancelado"),
                        soma("aberto", "Falta receber", NAO_PAGA, EM_ABERTO),
                        soma("vencido", "Vencido", NAO_PAGA + " AND cr.vencimento < :hoje AND cr.origem = 'CONTA'", EM_ABERTO));
        Consulta c = new Consulta("cr.id, cr.devedor_tipo, coalesce(cl.nome, vm.nome) AS parte, "
                + "coalesce(cr.vendedor_id, vd.vendedor_id) AS vendedor_id, v.nome AS vendedor, cr.parcela, "
                + "cr.total_parcelas, cr.vencimento, cr.status, " + CotacaoVigente.SQL_DATA_DA_COTACAO + ", (:hoje - cr.vencimento) AS atraso, "
                + "cr.origem, cr.documento, " + colunasEmMoedas("cr.valor", "valor") + ", " + colunasEmMoedas("cr.valor_pago", "pago") + ", "
                + colunasEmMoedas("cr.valor_cancelado", "cancelado") + ", " + colunasEmMoedas(EM_ABERTO, "em_aberto"),
                DE_CONTA_A_RECEBER + " LEFT JOIN corona.vendedores vm ON vm.id = cr.vendedor_id",
                "cr.vencimento, cr.id", totais);
        c.parametros.addValue("hoje", hoje());
        c.onde("cr.deleted_at IS NULL");
        if (soVencidas) {
            c.onde(NAO_PAGA).onde("cr.vencimento < :hoje").onde("cr.origem = 'CONTA'");
        }
        uuid(c, f.vendedorId(), "vendedor", "coalesce(cr.vendedor_id, vd.vendedor_id) = :vendedor");
        uuid(c, f.clienteId(), "cliente", "cr.cliente_id = :cliente");
        String devedor = escolha(f.devedor(), List.of("CLIENTE", "VENDEDOR"), "devedor", "Escolha cliente ou vendedor.");
        if (devedor != null) {
            c.onde("cr.devedor_tipo = :devedor", "devedor", devedor);
        }
        if (!soVencidas) {
            String situacao = escolha(f.situacao(), List.of("ABERTA", "PARCIAL", "PAGA", "CANCELADA", "VENCIDA"), "situacao",
                    "Escolha aberta, parcial, paga, cancelada ou vencida.");
            if ("VENCIDA".equals(situacao)) {
                c.onde(NAO_PAGA).onde("cr.vencimento < :hoje").onde("cr.origem = 'CONTA'");
            } else if (situacao != null) {
                c.onde("cr.status = :situacao", "situacao", situacao);
            }
        }
        periodoEmDias(c, "cr.vencimento", f.de(), f.ate());
        String origem = escolha(f.origem(), List.of("CONTA", "NOTA_CONSIGNADO", "FALTA_DA_MALETA"), "origem",
                "Escolha conta, nota do consignado ou falta da maleta.");
        if (origem != null) {
            c.onde("cr.origem = :origem", "origem", origem);
        }
        c.busca(f.busca(), "cl.nome", "vm.nome", "v.nome");
        return executar(c, f, (rs, n) -> {
            String status = rs.getString("status");
            int atraso = rs.getInt("atraso");
            boolean aberta = "ABERTA".equals(status) || "PARCIAL".equals(status);
            boolean vencivel = "CONTA".equals(rs.getString("origem"));
            return new LinhaDeConta(rs.getObject("id", UUID.class), rs.getString("devedor_tipo"), rs.getString("parte"),
                    rs.getObject("vendedor_id", UUID.class), rs.getString("vendedor"), rs.getInt("parcela"),
                    rs.getInt("total_parcelas"), rs.getObject("vencimento", LocalDate.class),
                    aberta && vencivel && atraso > 0 ? "VENCIDA" : status, aberta && vencivel ? Math.max(atraso, 0) : 0,
                    rs.getString("data_cotacao"), reais(rs, "valor"), rs.getBigDecimal("valor_d"),
                    rs.getBigDecimal("valor_g"), reais(rs, "pago"), rs.getBigDecimal("pago_d"),
                    rs.getBigDecimal("pago_g"), reais(rs, "cancelado"), rs.getBigDecimal("cancelado_d"),
                    rs.getBigDecimal("cancelado_g"), reais(rs, "em_aberto"), rs.getBigDecimal("em_aberto_d"),
                    rs.getBigDecimal("em_aberto_g"), rs.getString("origem"), rs.getString("documento"));
        });
    }

    // --- 6. contas a pagar ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeConta> contasAPagar(Filtros f) {
        String emAberto = "(cp.valor - cp.valor_pago - cp.valor_cancelado)";
        String naoPaga = "cp.status IN ('ABERTA', 'PARCIAL')";
        List<DefinicaoDeTotal> totais = List.of(
                soma("valor", "Valor das parcelas", TODOS, "cp.valor"),
                soma("pago", "Já pago", "cp.valor_pago > 0", "cp.valor_pago"),
                soma("cancelado", "Cancelado", "cp.valor_cancelado > 0", "cp.valor_cancelado"),
                soma("aberto", "Falta pagar", naoPaga, emAberto),
                soma("vencido", "Vencido", naoPaga + " AND cp.vencimento < :hoje", emAberto));
        Consulta c = new Consulta("cp.id, 'FORNECEDOR' AS devedor_tipo, f.razao_social AS parte, cp.parcela, "
                + "cp.total_parcelas, cp.vencimento, cp.status, " + CotacaoVigente.SQL_DATA_DA_COTACAO + ", (:hoje - cp.vencimento) AS atraso, "
                + colunasEmMoedas("cp.valor", "valor") + ", " + colunasEmMoedas("cp.valor_pago", "pago") + ", "
                + colunasEmMoedas("cp.valor_cancelado", "cancelado") + ", " + colunasEmMoedas(emAberto, "em_aberto"),
                "corona.contas_pagar cp JOIN corona.fornecedores f ON f.id = cp.fornecedor_id "
                        + cotacaoNoMomento("cp.criada_em"),
                "cp.vencimento, cp.id", totais);
        c.parametros.addValue("hoje", hoje());
        c.onde("cp.deleted_at IS NULL");
        uuid(c, f.fornecedorId(), "fornecedor", "cp.fornecedor_id = :fornecedor");
        uuid(c, f.compraId(), "compra", "cp.compra_id = :compra");
        String situacao = escolha(f.situacao(), List.of("ABERTA", "PARCIAL", "PAGA", "CANCELADA", "VENCIDA"), "situacao",
                "Escolha aberta, parcial, paga, cancelada ou vencida.");
        if ("VENCIDA".equals(situacao)) {
            c.onde(naoPaga).onde("cp.vencimento < :hoje");
        } else if (situacao != null) {
            c.onde("cp.status = :situacao", "situacao", situacao);
        }
        periodoEmDias(c, "cp.vencimento", f.de(), f.ate());
        c.busca(f.busca(), "f.razao_social");
        return executar(c, f, (rs, n) -> {
            String status = rs.getString("status");
            int atraso = rs.getInt("atraso");
            boolean aberta = "ABERTA".equals(status) || "PARCIAL".equals(status);
            return new LinhaDeConta(rs.getObject("id", UUID.class), rs.getString("devedor_tipo"), rs.getString("parte"),
                    null, null, rs.getInt("parcela"), rs.getInt("total_parcelas"),
                    rs.getObject("vencimento", LocalDate.class), aberta && atraso > 0 ? "VENCIDA" : status,
                    aberta ? Math.max(atraso, 0) : 0, rs.getString("data_cotacao"), reais(rs, "valor"),
                    rs.getBigDecimal("valor_d"), rs.getBigDecimal("valor_g"), reais(rs, "pago"),
                    rs.getBigDecimal("pago_d"), rs.getBigDecimal("pago_g"), reais(rs, "cancelado"),
                    rs.getBigDecimal("cancelado_d"), rs.getBigDecimal("cancelado_g"), reais(rs, "em_aberto"),
                    rs.getBigDecimal("em_aberto_d"), rs.getBigDecimal("em_aberto_g"), null, null);
        });
    }

    // --- 7. fluxo de caixa ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeCaixa> fluxoDeCaixa(Filtros f) {
        String valor = "l.valor";
        List<DefinicaoDeTotal> totais = List.of(
                soma("entradas", "Entradas", "l.tipo = 'ENTRADA'", valor),
                soma("saidas", "Saídas", "l.tipo = 'SAIDA'", valor),
                soma("saldo", "Saldo do período", TODOS, valor));
        Consulta c = new Consulta("l.id, l.data_lancamento, l.tipo, l.forma, cat.nome AS categoria, l.origem_tipo, "
                + "l.descricao, (l.estorna_id IS NOT NULL) AS estorno, l.valor, " + dolar(valor) + " AS dolar, "
                + guarani(valor) + " AS guarani, " + CotacaoVigente.SQL_DATA_DA_COTACAO + "",
                "corona.lancamentos_caixa l JOIN corona.categorias_caixa cat ON cat.id = l.categoria_id "
                        + cotacaoNoMomento(CotacaoVigente.fimDoDiaSql("l.data_lancamento")),
                "l.data_lancamento DESC, l.lancado_em DESC, l.id", totais);
        String vendedor = idOpcional(f.vendedorId(), "vendedor") == null ? null : f.vendedorId().strip();
        if (vendedor != null) {
            c.onde("(EXISTS (SELECT 1 FROM corona.recebimentos_vendedor rv WHERE rv.id = l.origem_id AND rv.vendedor_id = :vendedor) "
                    + "OR EXISTS (SELECT 1 FROM corona.acertos ac WHERE ac.id = l.origem_id AND ac.vendedor_id = :vendedor))",
                    "vendedor", UUID.fromString(vendedor));
        }
        String tipo = escolha(f.tipo(), List.of("ENTRADA", "SAIDA"), "tipo", "Escolha entrada ou saída.");
        if (tipo != null) {
            c.onde("l.tipo = :tipo", "tipo", tipo);
        }
        String forma = escolha(f.forma(), List.of("DINHEIRO", "PIX", "BOLETO"), "forma",
                "Escolha dinheiro, transferência ou boleto.");
        if (forma != null) {
            c.onde("l.forma = :forma", "forma", forma);
        }
        if (preenchido(f.origem())) {
            c.onde("l.origem_tipo = :origem", "origem", f.origem().strip().toUpperCase());
        }
        periodoEmDias(c, "l.data_lancamento", f.de(), f.ate());
        c.busca(f.busca(), "l.descricao", "cat.nome");
        return executar(c, f, (rs, n) -> new LinhaDeCaixa(rs.getObject("id", UUID.class),
                rs.getObject("data_lancamento", LocalDate.class), rs.getString("tipo"), rs.getString("forma"),
                rs.getString("categoria"), rs.getString("origem_tipo"), rs.getString("descricao"),
                rs.getBoolean("estorno"), MotorDeRelatorio.reais(rs, "valor"), rs.getBigDecimal("dolar"),
                rs.getBigDecimal("guarani"), rs.getString("data_cotacao")));
    }

    // --- 8. recebimentos por forma ---

    /**
     * O que entrou, de três origens, com as colunas do recebimento do representante e mais a origem, o cliente, o documento e a
     * cotação de cada linha (ADR-0017, item 5): {@code REPRESENTANTE} (os recebimentos do representante, sem mudança),
     * {@code CLIENTE_DO_CONSIGNADO} (uma linha por forma de cada recibo da cliente, no dia do pagamento; o recibo estornado ganha
     * a linha oposta no dia do estorno) e {@code COBRANCA_DA_MALETA} (cada pagamento da cobrança, com os estornos negativos, no
     * dia do pagamento). A cotação é a gravada no recibo, ou a vigente no momento da linha.
     */
    private static final String RECEBIMENTOS_DE_TODAS_AS_ORIGENS = "(SELECT rv.id, 'REPRESENTANTE' AS origem, rv.vendedor_id, rv.forma, "
            + "rv.momento, rv.aplicado_em, rv.recebido_em, (rv.estorna_id IS NOT NULL) AS estorno, rv.motivo, rv.valor, rv.moeda, "
            + "rv.valor_na_moeda, NULL::text AS cliente, NULL::text AS documento, " + cotacaoDoMomento("rv.recebido_em")
            + " AS cotacao_id FROM corona.recebimentos_vendedor rv "
            + "UNION ALL SELECT f.id, 'CLIENTE_DO_CONSIGNADO', rc.vendedor_id, f.forma, NULL, NULL, rc.pago_em, false, NULL, f.valor, "
            + "'REAL', NULL, cl.nome, " + numeroDaSemana("s", "rc.sequencia") + ", rc.cotacao_id "
            + "FROM corona.formas_recibo_consignado f JOIN corona.recibos_consignado rc ON rc.id = f.recibo_id "
            + "JOIN corona.clientes cl ON cl.id = rc.cliente_id JOIN corona.semanas_vendedor s ON s.id = rc.semana_id "
            + "UNION ALL SELECT md5(f.id::text || 'estorno')::uuid, 'CLIENTE_DO_CONSIGNADO', rc.vendedor_id, f.forma, NULL, NULL, "
            + "rc.estornado_em, true, rc.motivo_estorno, -f.valor, 'REAL', NULL, cl.nome, " + numeroDaSemana("s", "rc.sequencia")
            + ", " + cotacaoDoMomento("rc.estornado_em") + " FROM corona.formas_recibo_consignado f "
            + "JOIN corona.recibos_consignado rc ON rc.id = f.recibo_id AND rc.estornado_em IS NOT NULL "
            + "JOIN corona.clientes cl ON cl.id = rc.cliente_id JOIN corona.semanas_vendedor s ON s.id = rc.semana_id "
            + "UNION ALL SELECT pg.id, 'COBRANCA_DA_MALETA', pg.vendedor_id, pg.forma, NULL, NULL, "
            + "(pg.data_pagamento::timestamp + interval '12 hours') AT TIME ZONE 'America/Sao_Paulo', (pg.estorna_id IS NOT NULL), "
            + "pg.motivo, pg.valor, pg.moeda, pg.valor_na_moeda, NULL, r.codigo, "
            + cotacaoDoMomento(CotacaoVigente.fimDoDiaSql("pg.data_pagamento"))
            + " FROM corona.pagamentos_cobranca_maleta pg JOIN corona.pendencias_da_maleta pm ON pm.id = pg.pendencia_id "
            + "JOIN corona.remessas r ON r.id = pm.remessa_id) rv";

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeRecebimento> recebimentosPorForma(Filtros f) {
        String valor = "rv.valor";
        String doCaixa = "rv.origem IN ('REPRESENTANTE', 'COBRANCA_DA_MALETA')";
        List<DefinicaoDeTotal> totais = List.of(
                soma("DINHEIRO", "Dinheiro", "rv.forma = 'DINHEIRO'", valor),
                soma("PIX", "Transferência", "rv.forma = 'PIX'", valor),
                soma("BOLETO", "Boleto", "rv.forma = 'BOLETO'", valor),
                soma("DEBITO", "Débito", "rv.forma = 'DEBITO'", valor),
                soma("CREDITO", "Crédito", "rv.forma = 'CREDITO'", valor),
                soma("entrouNoCaixa", "Entrou no caixa da loja", doCaixa, valor),
                soma("recebidoPeloRepresentante", "Recebido pelo representante das clientes",
                        "rv.origem = 'CLIENTE_DO_CONSIGNADO'", valor),
                soma("total", "Total recebido", TODOS, valor));
        Consulta c = new Consulta("rv.id, rv.origem, rv.vendedor_id, v.nome AS vendedor, rv.forma, rv.momento, rv.aplicado_em, "
                + "rv.recebido_em, rv.estorno, rv.motivo, rv.valor, " + dolar(valor)
                + " AS dolar, " + guarani(valor) + " AS guarani, " + CotacaoVigente.SQL_DATA_DA_COTACAO
                + ", rv.moeda, rv.valor_na_moeda, rv.cliente, rv.documento",
                RECEBIMENTOS_DE_TODAS_AS_ORIGENS + " JOIN corona.vendedores v ON v.id = rv.vendedor_id "
                        + "LEFT JOIN corona.cotacoes ct ON ct.id = rv.cotacao_id",
                "rv.recebido_em DESC, rv.id", totais);
        uuid(c, f.vendedorId(), "vendedor", "rv.vendedor_id = :vendedor");
        uuid(c, f.pracaId(), "praca", "v.praca_id = :praca");
        String forma = escolha(f.forma(), List.of("DINHEIRO", "PIX", "BOLETO", "DEBITO", "CREDITO"), "forma",
                "Escolha dinheiro, transferência, boleto, débito ou crédito.");
        if (forma != null) {
            c.onde("rv.forma = :forma", "forma", forma);
        }
        String origem = escolha(f.origem(), List.of("REPRESENTANTE", "CLIENTE_DO_CONSIGNADO", "COBRANCA_DA_MALETA"), "origem",
                "Escolha representante, cliente do consignado ou cobrança da maleta.");
        if (origem != null) {
            c.onde("rv.origem = :origem", "origem", origem);
        }
        String momento = escolha(f.momento(), List.of("ACERTO", "AVULSO"), "momento", "Escolha no acerto ou depois do acerto.");
        if (momento != null) {
            c.onde("rv.momento = :momento", "momento", momento);
        }
        c.periodo("rv.recebido_em", f.de(), f.ate());
        MotorDeRelatorio.conferirPeriodo(f.de(), f.ate());
        c.busca(f.busca(), "v.nome", "rv.cliente");
        return executar(c, f, (rs, n) -> new LinhaDeRecebimento(rs.getObject("id", UUID.class),
                rs.getObject("vendedor_id", UUID.class), rs.getString("vendedor"), rs.getString("forma"),
                rs.getString("momento"), rs.getString("aplicado_em"), instante(rs, "recebido_em"), rs.getBoolean("estorno"),
                rs.getString("motivo"), MotorDeRelatorio.reais(rs, "valor"), rs.getBigDecimal("dolar"),
                rs.getBigDecimal("guarani"), rs.getString("data_cotacao"), rs.getString("moeda"),
                rs.getBigDecimal("valor_na_moeda"), rs.getString("origem"), rs.getString("cliente"), rs.getString("documento")));
    }

    // --- 9. comissões ---

    @Transactional(readOnly = true)
    public RelatorioDeCadastro<LinhaDeComissao> comissoes(Filtros f) {
        String valor = "a.comissao";
        List<DefinicaoDeTotal> totais = List.of(
                soma("comissao", "Comissão paga (abatida no acerto)", TODOS, valor),
                soma("bateuAMeta", "Comissão dos acertos que bateram a meta",
                        "a.vendido_para_meta_guarani >= a.meta_guarani", valor));
        Consulta c = new Consulta("a.id, a.vendedor_id, v.nome AS vendedor, a.semana_id, s.numero AS semana, a.fechado_em, "
                + "a.vendido_para_meta_guarani, a.meta_guarani, a.percentual_comissao, a.vendido_liquido, a.comissao, "
                + dolar(valor) + " AS dolar, " + guarani(valor) + " AS guarani, " + CotacaoVigente.SQL_DATA_DA_COTACAO + "", DE_ACERTO,
                "a.fechado_em DESC, a.id", totais);
        c.onde("a.status = 'ACERTADO'");
        uuid(c, f.vendedorId(), "vendedor", "a.vendedor_id = :vendedor");
        uuid(c, f.semanaId(), "semana", "a.semana_id = :semana");
        c.periodo("a.fechado_em", f.de(), f.ate());
        MotorDeRelatorio.conferirPeriodo(f.de(), f.ate());
        c.busca(f.busca(), "v.nome");
        return executar(c, f, (rs, n) -> new LinhaDeComissao(rs.getObject("id", UUID.class),
                rs.getObject("vendedor_id", UUID.class), rs.getString("vendedor"), rs.getObject("semana_id", UUID.class),
                rs.getInt("semana"), instante(rs, "fechado_em"), (Long) rs.getObject("vendido_para_meta_guarani"),
                (Integer) rs.getObject("meta_guarani"), rs.getBigDecimal("percentual_comissao"), "PAGA",
                MotorDeRelatorio.reais(rs, "vendido_liquido"), MotorDeRelatorio.reais(rs, "comissao"),
                rs.getBigDecimal("dolar"), rs.getBigDecimal("guarani"), rs.getString("data_cotacao")));
    }
}
