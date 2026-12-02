package br.com.coronasemijoias.api.relatorios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.conciliacoes.ConciliacoesDaFase7;
import br.com.coronasemijoias.api.consignado.ApoioDoConsignado;
import br.com.coronasemijoias.api.consignado.ConciliacoesDoConsignado;
import br.com.coronasemijoias.api.consignado.ServicoDaCobrancaDaMaleta;
import br.com.coronasemijoias.api.consignado.ServicoDaCobrancaDaMaleta.PedidoDePagamento;
import br.com.coronasemijoias.api.consignado.ServicoDeAcertosDaNota.EstornoDoAcerto;
import br.com.coronasemijoias.api.consignado.ServicoDeRecibos.EstornoDoRecibo;
import br.com.coronasemijoias.api.consignado.ServicoDeRecibos.NovoPagamento;
import br.com.coronasemijoias.api.consignado.ServicoDoFechamentoDaMaleta;
import br.com.coronasemijoias.api.consignado.ServicoDoFechamentoDaMaleta.DecisaoDaFalta;
import br.com.coronasemijoias.api.testes.CotacoesDaMassa;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste.UsuarioDeTeste;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

/**
 * O consignado ao cliente nos informes de dinheiro da dona (issue #358; ADR-0017). PostgreSQL de verdade; escritos antes do código.
 * O relógio fica parado num dia de 2294 só durante cada chamada a um serviço (o token da rota vence com o relógio de 2294), e cada
 * caso mora no seu mês, porque o resultado do período não separa vendedores. Cotação: US$ 1 = R$ 5,00 e Gs. 1 = R$ 0,001.
 *
 * <pre>
 * Janeiro de 2294 (cada caso mora no seu mês). Peça Colar Luna (R$ 150,00; custo 40,00) e Pulseira (R$ 60,00; custo 15,00); maleta com 9 colares e 2 pulseiras.
 *   05/01 nota da Rosa: 8 colares (DX 1.200,00).  10/01 acerto: DV 0, VD 1.200,00, comissão 40% = 480,00, bruto 720,00, pago 720,00.
 *   15/01 fechamento da maleta: falta 1 colar (perda da loja, custo 40,00) e 2 pulseiras (cobradas do representante: 120,00,
 *     custo 15,00 cada).  16/01 o representante paga 50,00 da cobrança (entra no caixa).
 *
 * Vendas 1.200,00 · Devoluções 0,00 · Receita líquida 1.200,00 · Custo 320,00 · Lucro bruto 880,00 · Comissões 480,00
 * Perdas 70,00 (40,00 + 30,00) · Cobrado 120,00 · Resultado 450,00 (US$ 90,00; Gs. 450.000).
 * </pre>
 */
class ConsignadoNosInformesTest extends ApoioDoConsignado {

    private static final String FIN = "/api/dona/relatorios/financeiro";
    private static final String VENDAS = "/api/dona/relatorios/vendas";
    private static final AtomicInteger SEMANA_DA_DONA = new AtomicInteger(94_300);

    @Autowired
    ServicoDoFechamentoDaMaleta fechamento;

    @Autowired
    ServicoDaCobrancaDaMaleta cobranca;

    @Autowired
    RelatorioDoFechamentoDaMaleta relatorioDoFechamento;

    @AfterEach
    void semCotacao() throws SQLException {
        try (var con = conectarComoMigracao()) {
            CotacoesDaMassa.tirar(con);
        }
    }

    // --- a massa ---

    private record Caso(UsuarioDeTeste v, UUID cliente, UUID colar, UUID pulseira, UUID maleta, UUID semana, UUID nota,
            UUID semanaDaDona, String mes) {

        String periodo() {
            return "de=" + mes + "-01&ate=" + mes + "-28";
        }
    }

    private UUID donaId() {
        return usuarios.dona().id();
    }

    private <T> T obterEm(String dia, Supplier<T> acao) {
        relogio.fixar(brasilia(dia + "T12:00:00"));
        try {
            return acao.get();
        } finally {
            relogio.reiniciar();
        }
    }

    private void fazerEm(String dia, Runnable acao) {
        obterEm(dia, () -> {
            acao.run();
            return null;
        });
    }

    private void custo(UUID produto, String custo) {
        jdbc.update("UPDATE corona.produtos_custos SET preco_custo = ?::numeric WHERE produto_id = ?", custo, produto);
    }

    /** Vendedor, cliente, peças, maleta enviada (9 colares e 2 pulseiras), semana e a nota de 8 colares na saída do dia 05. */
    private Caso montar(String mes) throws Exception {
        CotacoesDaMassa.gravar(jdbc, "2294-01-01", "5.00000000", "0.00100000");
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID cliente = cliente(v);
        UUID colar = peca("150.00", 20);
        UUID pulseira = peca("60.00", 20);
        custo(colar, "40.00");
        custo(pulseira, "15.00");
        UUID maleta = maletaEnviada(v, colar, 9, pulseira, 2);
        UUID semanaDaDona = UUID.fromString(corpoDe(postar("/api/dona/semanas", dona(), mapa("numero", SEMANA_DA_DONA.incrementAndGet(),
                "inicio", mes + "-07", "fim", mes + "-13")).andExpect(status().isCreated())).get("id").asString());
        UUID semana = obterEm(mes + "-05", () -> abrirSemana(v));
        UUID nota = obterEm(mes + "-05", () -> {
            try {
                return criarNota(v, semana, 1, cliente, item(colar, maleta, 8, "150.00"));
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
        return new Caso(v, cliente, colar, pulseira, maleta, semana, nota, semanaDaDona, mes);
    }

    private UUID acertarEm(Caso c, String dia, UUID nota, List<br.com.coronasemijoias.api.consignado.ServicoDeAcertosDaNota.Devolvido> voltas,
            Integer sequenciaDoRecibo, String pago) {
        return obterEm(dia, () -> pago == null ? acertar(c.v(), nota, c.semana(), "40", voltas, null)
                : acertar(c.v(), nota, c.semana(), "40", voltas, sequenciaDoRecibo, paga("DINHEIRO", pago)));
    }

    /** Fecha a maleta no dia: o colar que falta é perda da loja e as pulseiras são cobradas do representante. */
    private UUID fecharAMaleta(Caso c, String dia) {
        UUID pendenciaDaPulseira = UUID.randomUUID();
        fazerEm(dia, () -> {
            fechamento.iniciar(c.maleta(), donaId());
            fechamento.concluir(c.maleta(), List.of(
                    new DecisaoDaFalta(UUID.randomUUID(), c.colar(), "PERDA_DA_LOJA", "Sumiu na viagem"),
                    new DecisaoDaFalta(pendenciaDaPulseira, c.pulseira(), "COBRAR_DO_REPRESENTANTE", null)), donaId());
        });
        return pendenciaDaPulseira;
    }

    private UUID pagarACobranca(UUID pendencia, String dia, String valor) {
        PedidoDePagamento p = new PedidoDePagamento(UUID.randomUUID(), "DINHEIRO", "REAL", new BigDecimal(valor), null, null);
        fazerEm(dia, () -> cobranca.pagar(pendencia, p, donaId()));
        return p.id();
    }

    // --- leitura ---

    private JsonNode pegar(String rota, String consulta) throws Exception {
        return corpoDe(ler(rota + "?" + consulta + "&tamanho=100", dona()).andExpect(status().isOk()));
    }

    private JsonNode resultado(String periodo) throws Exception {
        return corpoDe(ler(FIN + "/resultado?" + periodo, dona()).andExpect(status().isOk()));
    }

    private static JsonNode linha(JsonNode dre, String chave) {
        for (JsonNode l : dre.get("linhas")) {
            if (l.get("chave").asString().equals(chave)) {
                return l;
            }
        }
        throw new AssertionError("Sem a linha " + chave + " em " + dre.get("linhas"));
    }

    private static void moedas(JsonNode linha, String reais, String dolar, String guarani) {
        assertThat(dec(linha.get("valorEmReais"))).as("reais de %s", linha.get("chave")).isEqualByComparingTo(reais);
        assertThat(dec(linha.get("valorEmDolar"))).as("dólar de %s", linha.get("chave")).isEqualByComparingTo(dolar);
        assertThat(dec(linha.get("valorEmGuarani"))).as("guarani de %s", linha.get("chave")).isEqualByComparingTo(guarani);
    }

    private static void reais(JsonNode linha, String reais) {
        assertThat(dec(linha.get("valorEmReais"))).as("reais de %s", linha.get("chave")).isEqualByComparingTo(reais);
    }

    private static JsonNode total(JsonNode relatorio, String chave) {
        for (JsonNode t : relatorio.get("totais")) {
            if (t.get("chave").asString().equals(chave)) {
                return t;
            }
        }
        throw new AssertionError("Sem o total " + chave + " em " + relatorio.get("totais"));
    }

    private static BigDecimal valorDoTotal(JsonNode relatorio, String chave) {
        return dec(total(relatorio, chave).get("valorEmReais"));
    }

    private static JsonNode daParte(JsonNode relatorio, String campo, Object valor) {
        for (JsonNode l : relatorio.get("itens")) {
            if (l.get(campo) != null && !l.get(campo).isNull() && l.get(campo).asString().equals(valor.toString())) {
                return l;
            }
        }
        throw new AssertionError("Sem a linha " + campo + "=" + valor + " em " + relatorio.get("itens"));
    }

    private JsonNode detalhe(String periodo, String linha) throws Exception {
        return corpoDe(ler(FIN + "/resultado/detalhamento?" + periodo + "&linha=" + linha + "&tamanho=100", dona())
                .andExpect(status().isOk()));
    }

    private static BigDecimal totalDoDetalhe(JsonNode detalhe) {
        return valorDoTotal(detalhe, "total");
    }

    // --- o caso completo de março ---

    @Test
    void oResultadoDoPeriodoContaOConsignadoLinhaPorLinha() throws Exception {
        Caso c = montar("2294-01");
        acertarEm(c, "2294-01-10", c.nota(), List.of(), 2, "720.00");
        UUID pendencia = fecharAMaleta(c, "2294-01-15");
        pagarACobranca(pendencia, "2294-01-16", "50.00");

        JsonNode dre = resultado(c.periodo());
        moedas(linha(dre, "VENDAS"), "1200.00", "240.00", "1200000");
        moedas(linha(dre, "DEVOLUCOES"), "0.00", "0.00", "0");
        moedas(linha(dre, "RECEITA_LIQUIDA"), "1200.00", "240.00", "1200000");
        moedas(linha(dre, "CUSTO"), "320.00", "64.00", "320000");
        moedas(linha(dre, "LUCRO_BRUTO"), "880.00", "176.00", "880000");
        moedas(linha(dre, "COMISSOES"), "480.00", "96.00", "480000");
        moedas(linha(dre, "PERDAS"), "70.00", "14.00", "70000");
        moedas(linha(dre, "COBRADO"), "120.00", "24.00", "120000");
        moedas(linha(dre, "RESULTADO"), "450.00", "90.00", "450000");
        // O pagamento da cobrança (R$ 50,00) entrou no caixa, mas o resultado só lê o caixa manual: nenhuma linha de caixa.
        assertThat(dre.get("linhas").findValues("chave").stream().filter(k -> k.asString().equals("CAIXA")).count()).isZero();
        assertThat(dre.get("pecasComCustoDoCadastro").asLong()).isEqualTo(8);

        // Os registros que formam cada linha, com a origem no texto.
        JsonNode vendas = detalhe(c.periodo(), "VENDAS");
        assertThat(vendas.get("itens")).hasSize(1);
        assertThat(vendas.get("itens").get(0).get("descricao").asString()).contains("Nota do consignado acertada");
        assertThat(vendas.get("itens").get(0).get("data").asString()).isEqualTo("2294-01-10");
        assertThat(totalDoDetalhe(vendas)).isEqualByComparingTo("1200.00");
        assertThat(detalhe(c.periodo(), "DEVOLUCOES").get("itens")).isEmpty();
        JsonNode custo = detalhe(c.periodo(), "CUSTO");
        assertThat(custo.get("itens")).hasSize(1);
        assertThat(custo.get("itens").get(0).get("quantidade").asInt()).isEqualTo(8);
        assertThat(totalDoDetalhe(custo)).isEqualByComparingTo("320.00");
        JsonNode comissoes = detalhe(c.periodo(), "COMISSOES");
        assertThat(comissoes.get("itens")).hasSize(1);
        assertThat(comissoes.get("itens").get(0).get("descricao").asString()).contains("Comissão da cliente na nota");
        assertThat(totalDoDetalhe(comissoes)).isEqualByComparingTo("480.00");
        JsonNode perdas = detalhe(c.periodo(), "PERDAS");
        assertThat(perdas.get("itens")).hasSize(2);
        assertThat(perdas.get("itens").findValues("descricao").stream().map(JsonNode::asString).toList())
                .anySatisfy(d -> assertThat(d).contains("perda da loja")).anySatisfy(d -> assertThat(d).contains("cobrada do representante"));
        assertThat(totalDoDetalhe(perdas)).isEqualByComparingTo("70.00");
        JsonNode cobrado = detalhe(c.periodo(), "COBRADO");
        assertThat(cobrado.get("itens")).hasSize(1);
        assertThat(cobrado.get("itens").get(0).get("descricao").asString()).contains("Falta da maleta cobrada do representante");
        assertThat(totalDoDetalhe(cobrado)).isEqualByComparingTo("120.00");

        // O Cobrado do resultado é o "a cobrar" do relatório do Fechamento da maleta.
        var rodape = relatorioDoFechamento.montar(c.maleta(), 0, 50, null).totais();
        assertThat(rodape).filteredOn(x -> x.chave().equals("cobrarNestaMaleta")).singleElement()
                .satisfies(x -> assertThat(x.valorEmReais()).isEqualByComparingTo("120.00"));
        // Fora do mês, nada (a venda é do dia do acerto; a perda e o cobrado, do dia do fechamento).
        reais(linha(resultado("de=2294-12-01&ate=2294-12-28"), "VENDAS"), "0.00");
    }

    @Test
    void lucroPorProdutoEPorRepresentanteContamOConsignado() throws Exception {
        Caso c = montar("2294-02");
        acertarEm(c, "2294-02-10", c.nota(), List.of(), 2, "720.00");
        fecharAMaleta(c, "2294-02-15");

        JsonNode produtos = pegar(FIN + "/lucro-por-produto", c.periodo() + "&vendedorId=" + c.v().vendedorId());
        JsonNode colar = daParte(produtos, "produtoId", c.colar());
        assertThat(colar.get("pecas").asLong()).isEqualTo(8);
        assertThat(dec(colar.get("receita"))).isEqualByComparingTo("1200.00");
        assertThat(dec(colar.get("custo"))).isEqualByComparingTo("320.00");
        assertThat(dec(colar.get("lucro"))).isEqualByComparingTo("880.00");
        assertThat(dec(colar.get("margem"))).isEqualByComparingTo("73.33");

        JsonNode vendedores = pegar(FIN + "/lucro-por-vendedor", c.periodo() + "&vendedorId=" + c.v().vendedorId());
        JsonNode ana = daParte(vendedores, "vendedorId", c.v().vendedorId());
        assertThat(dec(ana.get("receita"))).isEqualByComparingTo("1200.00");
        assertThat(dec(ana.get("custo"))).isEqualByComparingTo("320.00");
        assertThat(dec(ana.get("lucroBruto"))).isEqualByComparingTo("880.00");
        assertThat(dec(ana.get("comissao"))).isEqualByComparingTo("480.00");
        assertThat(dec(ana.get("lucro"))).isEqualByComparingTo("400.00");
        assertThat(dec(ana.get("margem"))).isEqualByComparingTo("33.33");
    }

    @Test
    void osRelatoriosDeVendasACurvaAbcEOPainelLeemAMesmaFonte() throws Exception {
        Caso c = montar("2294-03");
        UUID acerto = acertarEm(c, "2294-03-10", c.nota(), List.of(), 2, "720.00");
        String filtro = c.periodo() + "&vendedorId=" + c.v().vendedorId();

        JsonNode feitas = pegar(VENDAS + "/vendas", filtro);
        assertThat(feitas.get("itens")).hasSize(1);
        JsonNode venda = feitas.get("itens").get(0);
        assertThat(venda.get("vendaId").asString()).isEqualTo(acerto.toString());
        assertThat(dec(venda.get("vendido"))).isEqualByComparingTo("1200.00");
        assertThat(venda.get("pecas").asLong()).isEqualTo(8);
        assertThat(venda.get("origem").asString()).isEqualTo("NOTA");
        assertThat(venda.get("documento").asString()).matches("\\d{7}-01");
        assertThat(venda.get("situacao").asString()).isEqualTo("CONCLUIDA");

        JsonNode porProduto = pegar(VENDAS + "/por-produto", filtro);
        JsonNode colar = daParte(porProduto, "chave", c.colar());
        assertThat(dec(colar.get("vendido"))).isEqualByComparingTo("1200.00");
        assertThat(colar.get("pecas").asLong()).isEqualTo(8);

        JsonNode curva = pegar("/api/dona/relatorios/estoque/curva-abc", filtro);
        assertThat(dec(daParte(curva, "produtoId", c.colar()).get("liquido"))).isEqualByComparingTo("1200.00");

        // Uma fórmula só: Vendas do resultado = vendas por produto = curva ABC = bloco Vendas do painel.
        BigDecimal vendas = valorDoTotal(feitas, "liquido");
        assertThat(vendas).isEqualByComparingTo("1200.00");
        assertThat(valorDoTotal(porProduto, "liquido")).isEqualByComparingTo(vendas);
        assertThat(valorDoTotal(curva, "liquido")).isEqualByComparingTo(vendas);
        reais(linha(resultado(c.periodo()), "VENDAS"), "1200.00");

        JsonNode painel = corpoDe(ler("/api/dona/painel-semanal?semana=" + c.semanaDaDona() + "&vendedor=" + c.v().vendedorId(), dona())
                .andExpect(status().isOk()));
        JsonNode bloco = painel.get("totais").get("vendas");
        assertThat(dec(bloco.get("liquido").get("emReais"))).isEqualByComparingTo("1200.00");
        assertThat(dec(bloco.get("vendido").get("emReais"))).isEqualByComparingTo("1200.00");
        // O bloco "Recebido no acerto" é o do acerto antigo e não muda com o recibo da cliente.
        assertThat(dec(painel.get("totais").get("recebidoNoAcerto").get("total").get("emReais"))).isEqualByComparingTo("0.00");
    }

    @Test
    void parcelasAReceberTemODebitoDoAcertoEAFaltaCobradaESemAtraso() throws Exception {
        Caso c = montar("2294-04");
        acertarEm(c, "2294-04-10", c.nota(), List.of(), 2, "720.00");
        UUID pendencia = fecharAMaleta(c, "2294-04-15");
        pagarACobranca(pendencia, "2294-04-16", "50.00");

        JsonNode contas = pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId());
        assertThat(contas.get("itens")).hasSize(2);
        JsonNode rosa = daParte(contas, "origem", "NOTA_CONSIGNADO");
        assertThat(rosa.get("devedorTipo").asString()).isEqualTo("CLIENTE");
        assertThat(dec(rosa.get("valorEmReais"))).isEqualByComparingTo("720.00");
        assertThat(dec(rosa.get("pagoEmReais"))).isEqualByComparingTo("720.00");
        assertThat(dec(rosa.get("emAbertoEmReais"))).isEqualByComparingTo("0.00");
        assertThat(rosa.get("situacao").asString()).isEqualTo("PAGA");
        assertThat(rosa.get("documento").asString()).matches("\\d{7}-01");
        JsonNode ana = daParte(contas, "origem", "FALTA_DA_MALETA");
        assertThat(ana.get("devedorTipo").asString()).isEqualTo("VENDEDOR");
        assertThat(dec(ana.get("valorEmReais"))).isEqualByComparingTo("120.00");
        assertThat(dec(ana.get("pagoEmReais"))).isEqualByComparingTo("50.00");
        assertThat(dec(ana.get("emAbertoEmReais"))).isEqualByComparingTo("70.00");
        assertThat(ana.get("situacao").asString()).isEqualTo("PARCIAL");
        assertThat(ana.get("parcela").asInt()).isEqualTo(1);
        assertThat(ana.get("totalParcelas").asInt()).isEqualTo(1);
        // Nada vencido: sem prazo, o consignado nunca atrasa e a inadimplência não muda.
        assertThat(valorDoTotal(contas, "vencido")).isEqualByComparingTo("0.00");
        assertThat(valorDoTotal(contas, "aberto")).isEqualByComparingTo("70.00");
        assertThat(pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId() + "&situacao=VENCIDA").get("itens")).isEmpty();
        assertThat(pegar(FIN + "/inadimplencia", "vendedorId=" + c.v().vendedorId()).get("itens")).isEmpty();
        // O filtro de origem.
        assertThat(pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId() + "&origem=NOTA_CONSIGNADO").get("itens"))
                .hasSize(1);
        assertThat(pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId() + "&origem=CONTA").get("itens")).isEmpty();
    }

    @Test
    void recebimentosPorFormaSeparamOCaixaDaLojaDoQueFicaComORepresentante() throws Exception {
        Caso c = montar("2294-05");
        acertarEm(c, "2294-05-10", c.nota(), List.of(), 2, "720.00");
        UUID pendencia = fecharAMaleta(c, "2294-05-15");
        pagarACobranca(pendencia, "2294-05-16", "50.00");

        JsonNode r = pegar(FIN + "/recebimentos-por-forma", c.periodo() + "&vendedorId=" + c.v().vendedorId());
        assertThat(r.get("itens")).hasSize(2);
        JsonNode recibo = daParte(r, "origem", "CLIENTE_DO_CONSIGNADO");
        assertThat(recibo.get("forma").asString()).isEqualTo("DINHEIRO");
        assertThat(dec(recibo.get("valorEmReais"))).isEqualByComparingTo("720.00");
        assertThat(recibo.get("estorno").asBoolean()).isFalse();
        JsonNode pagamento = daParte(r, "origem", "COBRANCA_DA_MALETA");
        assertThat(dec(pagamento.get("valorEmReais"))).isEqualByComparingTo("50.00");
        assertThat(valorDoTotal(r, "DINHEIRO")).isEqualByComparingTo("770.00");
        assertThat(valorDoTotal(r, "PIX")).isEqualByComparingTo("0.00");
        assertThat(valorDoTotal(r, "DEBITO")).isEqualByComparingTo("0.00");
        assertThat(valorDoTotal(r, "CREDITO")).isEqualByComparingTo("0.00");
        assertThat(valorDoTotal(r, "entrouNoCaixa")).isEqualByComparingTo("50.00");
        assertThat(valorDoTotal(r, "recebidoPeloRepresentante")).isEqualByComparingTo("720.00");
        assertThat(valorDoTotal(r, "total")).isEqualByComparingTo("770.00");

        // "Entrou no caixa da loja" é o Fluxo de caixa do mesmo período.
        JsonNode fluxo = pegar(FIN + "/fluxo-de-caixa", c.periodo());
        assertThat(valorDoTotal(fluxo, "saldo")).isEqualByComparingTo(valorDoTotal(r, "entrouNoCaixa"));
        assertThat(pegar(FIN + "/recebimentos-por-forma", c.periodo() + "&vendedorId=" + c.v().vendedorId() + "&origem=CLIENTE_DO_CONSIGNADO")
                .get("itens")).hasSize(1);
        // O bloco do painel (acerto antigo) pede só o que o representante entregou e continua em zero.
        assertThat(pegar(FIN + "/recebimentos-por-forma", c.periodo() + "&vendedorId=" + c.v().vendedorId() + "&origem=REPRESENTANTE")
                .get("itens")).isEmpty();
    }

    @Test
    void asConferenciasContinuamSemDiferencaEACadaFechamentoBateComAsFaltasCobradas() throws Exception {
        Caso c = montar("2294-06");
        acertarEm(c, "2294-06-10", c.nota(), List.of(), 2, "720.00");
        UUID pendencia = fecharAMaleta(c, "2294-06-15");
        pagarACobranca(pendencia, "2294-06-16", "50.00");

        var fase7 = new ConciliacoesDaFase7(jdbc);
        for (String chave : List.of("C4", "C5", "C11", "C12")) {
            for (var d : fase7.conferir(chave).conferencias().get(0).divergencias()) {
                assertThat(String.valueOf(d.referencia())).as(chave + " " + d).isNotIn(c.maleta().toString(), pendencia.toString(),
                        c.colar().toString(), c.pulseira().toString());
            }
        }
        var c13 = fase7.conferir("C13").conferencias().get(0);
        assertThat(c13.divergencias()).as("C13").isEmpty();
        assertThat(c13.conferidos()).isPositive();
        var k = new ConciliacoesDoConsignado(jdbc).conferir();
        for (var x : k.conferencias()) {
            assertThat(x.divergencias()).as(x.chave()).isEmpty();
        }
    }

    // --- os estornos ---

    @Test
    void acertoRefeitoNoMesmoMesSomaSoOConferido() throws Exception {
        Caso c = montar("2294-07");
        UUID primeiro = acertarEm(c, "2294-07-10", c.nota(), List.of(), 2, "720.00");
        JsonNode antes = resultado(c.periodo());
        reais(linha(antes, "VENDAS"), "1200.00");

        fazerEm("2294-07-11", () -> acertos.estornar(ctx(c.v()), new EstornoDoAcerto(UUID.randomUUID(), primeiro, "Contei errado")));
        acertarEm(c, "2294-07-12", c.nota(), List.of(volta(c.colar(), c.maleta(), 2)), 3, "540.00");

        JsonNode dre = resultado(c.periodo());
        reais(linha(dre, "VENDAS"), "900.00");
        reais(linha(dre, "CUSTO"), "240.00");
        reais(linha(dre, "COMISSOES"), "360.00");
        reais(linha(dre, "DEVOLUCOES"), "0.00");
        reais(linha(dre, "LUCRO_BRUTO"), "660.00");

        // A linha do estorno aparece em Vendas canceladas, no dia do estorno (issue #378).
        String filtro = c.periodo() + "&vendedorId=" + c.v().vendedorId();
        JsonNode canceladas = pegar(VENDAS + "/canceladas", filtro);
        assertThat(canceladas.get("itens")).hasSize(1);
        assertThat(canceladas.get("itens").get(0).get("vendaId").asString()).isEqualTo(primeiro.toString());
        assertThat(canceladas.get("itens").get(0).get("motivoDoEstorno").asString()).isEqualTo("Contei errado");
        assertThat(dec(canceladas.get("itens").get(0).get("vendido"))).isEqualByComparingTo("-1200.00");
        assertThat(canceladas.get("itens").get(0).get("estorno").asBoolean()).isTrue();
        // Vendas feitas: o acerto (+1.200,00), o estorno (-1.200,00) e o acerto refeito (+900,00), no mesmo mês.
        JsonNode feitas = pegar(VENDAS + "/vendas", filtro);
        assertThat(feitas.get("itens")).hasSize(3);
        assertThat(valorDoTotal(feitas, "liquido")).isEqualByComparingTo("900.00");

        // O recibo do acerto estornado ganhou a linha oposta no dia do estorno; o do acerto novo, uma só.
        JsonNode recebimentos = pegar(FIN + "/recebimentos-por-forma", filtro);
        assertThat(valorDoTotal(recebimentos, "recebidoPeloRepresentante")).isEqualByComparingTo("540.00");
        assertThat(recebimentos.get("itens")).hasSize(3);
        assertThat(pegar(FIN + "/recebimentos-por-forma", "de=2294-07-11&ate=2294-07-11&vendedorId=" + c.v().vendedorId()).get("itens"))
                .hasSize(1);
        // Só o acerto novo é débito da cliente.
        JsonNode contas = pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId());
        assertThat(contas.get("itens")).hasSize(1);
        assertThat(dec(contas.get("itens").get(0).get("valorEmReais"))).isEqualByComparingTo("540.00");
        assertThat(new ConciliacoesDaFase7(jdbc).conferir("C13").conferencias().get(0).divergencias()).isEmpty();
    }

    @Test
    void pagamentoDaCobrancaDesfeitoTemAsDuasLinhasEOCobradoNaoMuda() throws Exception {
        Caso c = montar("2294-08");
        acertarEm(c, "2294-08-10", c.nota(), List.of(), 2, "720.00");
        UUID pendencia = fecharAMaleta(c, "2294-08-15");
        UUID pagamento = pagarACobranca(pendencia, "2294-08-16", "50.00");
        fazerEm("2294-08-18", () -> cobranca.estornar(pagamento, UUID.randomUUID(), "Lancei no dia errado", donaId()));

        String filtro = c.periodo() + "&vendedorId=" + c.v().vendedorId();
        JsonNode r = pegar(FIN + "/recebimentos-por-forma", filtro + "&origem=COBRANCA_DA_MALETA");
        assertThat(r.get("itens")).hasSize(2);
        assertThat(r.get("itens").findValues("valorEmReais").stream().map(n -> new BigDecimal(n.asString())).toList())
                .anySatisfy(v -> assertThat(v).isEqualByComparingTo("50.00")).anySatisfy(v -> assertThat(v).isEqualByComparingTo("-50.00"));
        assertThat(valorDoTotal(r, "entrouNoCaixa")).isEqualByComparingTo("0.00");
        assertThat(pegar(FIN + "/recebimentos-por-forma", "de=2294-08-18&ate=2294-08-18&vendedorId=" + c.v().vendedorId())
                .get("itens")).hasSize(1);
        assertThat(valorDoTotal(pegar(FIN + "/fluxo-de-caixa", c.periodo()), "saldo")).isEqualByComparingTo("0.00");

        // O cobrado é o da falta, não o do pago: continua 120,00. A parcela volta a ficar toda em aberto.
        reais(linha(resultado(c.periodo()), "COBRADO"), "120.00");
        JsonNode falta = daParte(pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId()), "origem", "FALTA_DA_MALETA");
        assertThat(dec(falta.get("pagoEmReais"))).isEqualByComparingTo("0.00");
        assertThat(dec(falta.get("emAbertoEmReais"))).isEqualByComparingTo("120.00");
        assertThat(falta.get("situacao").asString()).isEqualTo("ABERTA");
    }

    @Test
    void reciboEstornadoTemAsDuasLinhasNoDiaDoEstornoESaiDoQueAClienteJaPagou() throws Exception {
        Caso c = montar("2294-09");
        acertarEm(c, "2294-09-10", c.nota(), List.of(), null, null);
        UUID recibo = UUID.randomUUID();
        fazerEm("2294-09-11", () -> recibos.lancar(ctx(c.v()), new NovoPagamento(recibo, c.cliente(), c.semana(), 2,
                List.of(paga("DINHEIRO", "720.00")), null, null)));
        fazerEm("2294-09-12", () -> recibos.estornar(ctx(c.v()), new EstornoDoRecibo(UUID.randomUUID(), recibo, "Lancei na cliente errada")));

        String filtro = "vendedorId=" + c.v().vendedorId();
        JsonNode r = pegar(FIN + "/recebimentos-por-forma", "de=2294-09-01&ate=2294-09-28&" + filtro);
        assertThat(r.get("itens")).hasSize(2);
        assertThat(valorDoTotal(r, "recebidoPeloRepresentante")).isEqualByComparingTo("0.00");
        assertThat(valorDoTotal(r, "DINHEIRO")).isEqualByComparingTo("0.00");
        JsonNode doDia = pegar(FIN + "/recebimentos-por-forma", "de=2294-09-12&ate=2294-09-12&" + filtro);
        assertThat(doDia.get("itens")).hasSize(1);
        assertThat(doDia.get("itens").get(0).get("estorno").asBoolean()).isTrue();
        assertThat(dec(doDia.get("itens").get(0).get("valorEmReais"))).isEqualByComparingTo("-720.00");
        JsonNode contas = pegar(FIN + "/contas-a-receber", filtro);
        assertThat(contas.get("itens")).hasSize(1);
        assertThat(dec(contas.get("itens").get(0).get("pagoEmReais"))).isEqualByComparingTo("0.00");
        assertThat(dec(contas.get("itens").get(0).get("emAbertoEmReais"))).isEqualByComparingTo("720.00");
        // O recibo nunca mexe no resultado: a venda já foi contada no acerto.
        reais(linha(resultado("de=2294-09-01&ate=2294-09-28"), "VENDAS"), "1200.00");
    }

    // --- a C13 acusa o que sai do lugar (defeito plantado numa transação desfeita no fim) ---

    private List<ConciliacoesDaFase7.Diferenca> c13Estragada(String... comandos) throws Exception {
        try (java.sql.Connection con = conectarComoMigracao(); java.sql.Statement s = con.createStatement()) {
            try {
                for (String t : List.of("itens_acerto_nota", "acertos_nota", "pendencias_da_maleta")) {
                    s.execute("ALTER TABLE corona." + t + " DISABLE TRIGGER USER");
                }
                for (String comando : comandos) {
                    s.execute(comando);
                }
                var comoDono = new org.springframework.jdbc.core.JdbcTemplate(
                        new org.springframework.jdbc.datasource.SingleConnectionDataSource(con, true));
                return new ConciliacoesDaFase7(comoDono).conferir("C13").conferencias().get(0).divergencias();
            } finally {
                con.rollback();
            }
        }
    }

    private static boolean tem(List<ConciliacoesDaFase7.Diferenca> achadas, UUID referencia) {
        return achadas.stream().anyMatch(d -> referencia.equals(d.referencia()));
    }

    @Test
    void aC13AcusaOVendidoQueNaoBateComOVdDoAcerto() throws Exception {
        Caso c = montar("2294-10");
        UUID acerto = acertarEm(c, "2294-10-10", c.nota(), List.of(), 2, "720.00");
        fecharAMaleta(c, "2294-10-15");
        assertThat(new ConciliacoesDaFase7(jdbc).conferir("C13").conferencias().get(0).divergencias()).isEmpty();

        // Uma peça a mais no item do acerto: o vendido dos informes deixa de ser o VD gravado.
        var vendido = c13Estragada("UPDATE corona.itens_acerto_nota SET qtd_dv = qtd_dv + 1 WHERE acerto_id = '" + acerto + "'");
        assertThat(tem(vendido, acerto)).as("vendido: " + vendido).isTrue();
        assertThat(vendido).anySatisfy(d -> assertThat(d.unidade()).isEqualTo(ConciliacoesDaFase7.Unidade.PECAS));
    }
}
