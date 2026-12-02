package br.com.coronasemijoias.api.relatorios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.conciliacoes.ConciliacoesDaFase7;
import br.com.coronasemijoias.api.consignado.ApoioDoConsignado;
import br.com.coronasemijoias.api.consignado.ConciliacoesDoConsignado;
import br.com.coronasemijoias.api.consignado.ServicoDeAcertosDaNota.Devolvido;
import br.com.coronasemijoias.api.consignado.ServicoDeAcertosDaNota.EstornoDoAcerto;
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
import tools.jackson.databind.JsonNode;

/**
 * O acerto da nota desfeito entra como estorno no dia do estorno (issue #378; adendo de 02/12/2026 do ADR-0017; §12 "Acerto da
 * nota desfeito"; C13 da §13). PostgreSQL de verdade; escritos antes do código. Cada caso mora no seu par de meses de 2295 (o
 * resultado do período não separa vendedores). Cotação: US$ 1 = R$ 5,00 e Gs. 1 = R$ 0,001 desde 2294; no segundo mês de cada
 * caso, US$ 1 = R$ 4,00 e Gs. 1 = R$ 0,0008.
 *
 * <pre>
 * Nota de 8 colares (R$ 150,00; custo 40,00). Acerto no dia 10 do 1º mês: VD 1.200,00, comissão 40% = 480,00, recibo de 720,00.
 * Caso A: estorno no dia 05 do 2º mês, sem acerto novo. O 1º mês não muda; o 2º tem tudo negativo, pela cotação do acerto.
 * Caso B: estorno no dia 05 e acerto novo no dia 06 do 2º mês, com 2 colares devolvidos (VD 900,00; comissão 360,00; recibo 540,00).
 * </pre>
 */
class EstornoDaNotaNoDiaDoEstornoTest extends ApoioDoConsignado {

    private static final String FIN = "/api/dona/relatorios/financeiro";
    private static final String VENDAS = "/api/dona/relatorios/vendas";
    private static final String CURVA = "/api/dona/relatorios/estoque/curva-abc";
    private static final AtomicInteger SEMANA_DA_DONA = new AtomicInteger(95_300);

    @AfterEach
    void semCotacao() throws SQLException {
        try (var con = conectarComoMigracao()) {
            CotacoesDaMassa.tirar(con);
        }
    }

    // --- a massa ---

    private record Caso(UsuarioDeTeste v, UUID cliente, UUID colar, UUID maleta, UUID semana, UUID nota, UUID semanaDaDona1,
            UUID semanaDaDona2, String m1, String m2) {

        String filtro(String mes) {
            return periodo(mes) + "&vendedorId=" + v.vendedorId();
        }
    }

    private static String periodo(String mes) {
        return "de=" + mes + "-01&ate=" + mes + "-28";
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

    private UUID semanaDaDona(String inicio, String fim) throws Exception {
        return UUID.fromString(corpoDe(postar("/api/dona/semanas", dona(), mapa("numero", SEMANA_DA_DONA.incrementAndGet(),
                "inicio", inicio, "fim", fim)).andExpect(status().isCreated())).get("id").asString());
    }

    /** Vendedor, cliente, colar, maleta com 9 colares, as duas semanas da dona, a segunda cotação e a nota de 8 colares no dia 05. */
    private Caso montar(String m1, String m2) throws Exception {
        CotacoesDaMassa.gravar(jdbc, "2294-01-01", "5.00000000", "0.00100000");
        CotacoesDaMassa.gravar(jdbc, m2 + "-01", "4.00000000", "0.00080000");
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID cliente = cliente(v);
        UUID colar = peca("150.00", 20);
        jdbc.update("UPDATE corona.produtos_custos SET preco_custo = 40.00 WHERE produto_id = ?", colar);
        UUID maleta = maletaEnviada(v, colar, 9);
        UUID semanaDaDona1 = semanaDaDona(m1 + "-07", m1 + "-13");
        UUID semanaDaDona2 = semanaDaDona(m2 + "-03", m2 + "-09");
        UUID semana = obterEm(m1 + "-05", () -> abrirSemana(v));
        UUID nota = obterEm(m1 + "-05", () -> {
            try {
                return criarNota(v, semana, 1, cliente, item(colar, maleta, 8, "150.00"));
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
        return new Caso(v, cliente, colar, maleta, semana, nota, semanaDaDona1, semanaDaDona2, m1, m2);
    }

    private UUID acertarEm(Caso c, String dia, List<Devolvido> voltas, int sequenciaDoRecibo, String pago) {
        return obterEm(dia, () -> acertar(c.v(), c.nota(), c.semana(), "40", voltas, sequenciaDoRecibo, paga("DINHEIRO", pago)));
    }

    private void estornarEm(Caso c, String dia, UUID acerto) {
        fazerEm(dia, () -> acertos.estornar(ctx(c.v()), new EstornoDoAcerto(UUID.randomUUID(), acerto, "Contei errado")));
    }

    // --- leitura ---

    private JsonNode pegar(String rota, String consulta) throws Exception {
        return corpoDe(ler(rota + "?" + consulta + "&tamanho=100", dona()).andExpect(status().isOk()));
    }

    private JsonNode resultado(String periodo) throws Exception {
        return corpoDe(ler(FIN + "/resultado?" + periodo, dona()).andExpect(status().isOk()));
    }

    private JsonNode detalhe(String periodo, String linha) throws Exception {
        return corpoDe(ler(FIN + "/resultado/detalhamento?" + periodo + "&linha=" + linha + "&tamanho=100", dona())
                .andExpect(status().isOk()));
    }

    private JsonNode painel(UUID semanaDaDona, Caso c) throws Exception {
        return corpoDe(ler("/api/dona/painel-semanal?semana=" + semanaDaDona + "&vendedor=" + c.v().vendedorId(), dona())
                .andExpect(status().isOk()));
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

    /** As linhas do resultado, de Vendas a Resultado: [vendas, custo, comissões, resultado] nas três moedas, e o resto zero. */
    private static void dre(JsonNode dre, String[] vendas, String[] custo, String[] comissoes, String[] resultado) {
        moedas(linha(dre, "VENDAS"), vendas[0], vendas[1], vendas[2]);
        moedas(linha(dre, "DEVOLUCOES"), "0", "0", "0");
        moedas(linha(dre, "RECEITA_LIQUIDA"), vendas[0], vendas[1], vendas[2]);
        moedas(linha(dre, "CUSTO"), custo[0], custo[1], custo[2]);
        moedas(linha(dre, "LUCRO_BRUTO"), menos(vendas[0], custo[0]), menos(vendas[1], custo[1]), menos(vendas[2], custo[2]));
        moedas(linha(dre, "COMISSOES"), comissoes[0], comissoes[1], comissoes[2]);
        moedas(linha(dre, "PERDAS"), "0", "0", "0");
        moedas(linha(dre, "COBRADO"), "0", "0", "0");
        moedas(linha(dre, "RESULTADO"), resultado[0], resultado[1], resultado[2]);
        assertThat(dre.get("linhas").findValues("chave").stream().filter(k -> k.asString().equals("CAIXA")).count()).isZero();
    }

    private static String menos(String a, String b) {
        return new BigDecimal(a).subtract(new BigDecimal(b)).toPlainString();
    }

    private static String[] tres(String reais, String dolar, String guarani) {
        return new String[] {reais, dolar, guarani};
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

    private static boolean vazio(JsonNode no) {
        return no == null || no.isNull();
    }

    /** Uma fórmula só, no mês: Receita líquida = Vendas feitas = vendas por produto = curva ABC = bloco Vendas do painel. */
    private void umaFormulaSo(Caso c, String mes, UUID semanaDaDona, String esperado) throws Exception {
        String filtro = c.filtro(mes);
        BigDecimal receita = dec(linha(resultado(periodo(mes)), "RECEITA_LIQUIDA").get("valorEmReais"));
        assertThat(receita).as("receita de " + mes).isEqualByComparingTo(esperado);
        assertThat(valorDoTotal(pegar(VENDAS + "/vendas", filtro), "liquido")).as("feitas de " + mes).isEqualByComparingTo(receita);
        assertThat(valorDoTotal(pegar(VENDAS + "/por-produto", filtro), "liquido")).as("por produto de " + mes)
                .isEqualByComparingTo(receita);
        assertThat(valorDoTotal(pegar(CURVA, filtro), "liquido")).as("curva de " + mes).isEqualByComparingTo(receita);
        assertThat(dec(painel(semanaDaDona, c).get("totais").get("vendas").get("liquido").get("emReais"))).as("painel de " + mes)
                .isEqualByComparingTo(receita);
    }

    /** O caixa de cada mês: nada entrou (o recibo fica com o representante) e o fluxo de caixa é o "Entrou no caixa". */
    private void caixaZerado(Caso c, String mes) throws Exception {
        JsonNode r = pegar(FIN + "/recebimentos-por-forma", c.filtro(mes));
        assertThat(valorDoTotal(r, "entrouNoCaixa")).as("entrou no caixa em " + mes).isEqualByComparingTo("0.00");
        BigDecimal saldo = valorDoTotal(pegar(FIN + "/fluxo-de-caixa", periodo(mes)), "saldo");
        assertThat(saldo).as("fluxo de caixa em " + mes).isEqualByComparingTo("0.00");
        assertThat(saldo).isEqualByComparingTo(valorDoTotal(r, "entrouNoCaixa"));
    }

    private void conferenciasSemDiferenca() {
        var c13 = new ConciliacoesDaFase7(jdbc).conferir("C13").conferencias().get(0);
        assertThat(c13.divergencias()).as("C13").isEmpty();
        assertThat(c13.conferidos()).isPositive();
        for (var x : new ConciliacoesDoConsignado(jdbc).conferir().conferencias()) {
            assertThat(x.divergencias()).as(x.chave()).isEmpty();
        }
    }

    // --- caso A: acerto em janeiro, estorno em fevereiro, sem acerto novo ---

    @Test
    void casoAJaneiroNaoMudaEFevereiroTemOEstornoNegativoPelaCotacaoDoAcerto() throws Exception {
        Caso c = montar("2295-01", "2295-02");
        UUID acerto = acertarEm(c, "2295-01-10", List.of(), 2, "720.00");
        String[] vendas = tres("1200.00", "240.00", "1200000");
        String[] custo = tres("320.00", "64.00", "320000");
        String[] comissoes = tres("480.00", "96.00", "480000");
        String[] resultado = tres("400.00", "80.00", "400000");
        JsonNode janeiroAntes = resultado(periodo("2295-01"));
        dre(janeiroAntes, vendas, custo, comissoes, resultado);

        estornarEm(c, "2295-02-05", acerto);

        // O teste central: janeiro continua igual depois do estorno.
        JsonNode janeiro = resultado(periodo("2295-01"));
        dre(janeiro, vendas, custo, comissoes, resultado);
        assertThat(janeiro.get("linhas")).isEqualTo(janeiroAntes.get("linhas"));
        assertThat(janeiro.get("pecasComCustoDoCadastro").asLong()).isEqualTo(8);
        JsonNode fevereiro = resultado(periodo("2295-02"));
        dre(fevereiro, tres("-1200.00", "-240.00", "-1200000"), tres("-320.00", "-64.00", "-320000"),
                tres("-480.00", "-96.00", "-480000"), tres("-400.00", "-80.00", "-400000"));
        assertThat(fevereiro.get("pecasComCustoDoCadastro").asLong()).isZero();
        JsonNode juntos = resultado("de=2295-01-01&ate=2295-02-28");
        dre(juntos, tres("0", "0", "0"), tres("0", "0", "0"), tres("0", "0", "0"), tres("0", "0", "0"));
        assertThat(juntos.get("pecasComCustoDoCadastro").asLong()).isEqualTo(8);

        // Os registros de fevereiro.
        String fev = periodo("2295-02");
        JsonNode vendasDeFevereiro = detalhe(fev, "VENDAS");
        assertThat(vendasDeFevereiro.get("itens")).hasSize(1);
        JsonNode desfeito = vendasDeFevereiro.get("itens").get(0);
        assertThat(desfeito.get("descricao").asString()).isEqualTo("Acerto da nota desfeito");
        assertThat(desfeito.get("data").asString()).isEqualTo("2295-02-05");
        assertThat(desfeito.get("quantidade").asInt()).isEqualTo(-8);
        assertThat(dec(desfeito.get("valorEmReais"))).isEqualByComparingTo("-1200.00");
        JsonNode custoDeFevereiro = detalhe(fev, "CUSTO");
        assertThat(custoDeFevereiro.get("itens")).hasSize(1);
        assertThat(custoDeFevereiro.get("itens").get(0).get("descricao").asString()).isEqualTo("Custo da peça (acerto da nota desfeito)");
        assertThat(custoDeFevereiro.get("itens").get(0).get("quantidade").asInt()).isEqualTo(-8);
        assertThat(valorDoTotal(custoDeFevereiro, "total")).isEqualByComparingTo("-320.00");
        JsonNode comissoesDeFevereiro = detalhe(fev, "COMISSOES");
        assertThat(comissoesDeFevereiro.get("itens")).hasSize(1);
        assertThat(comissoesDeFevereiro.get("itens").get(0).get("descricao").asString())
                .startsWith("Estorno da comissão da cliente na nota ");
        assertThat(valorDoTotal(comissoesDeFevereiro, "total")).isEqualByComparingTo("-480.00");
        assertThat(detalhe(fev, "DEVOLUCOES").get("itens")).isEmpty();

        // Lucro por produto e por representante.
        JsonNode colarJan = daParte(pegar(FIN + "/lucro-por-produto", c.filtro("2295-01")), "produtoId", c.colar());
        assertThat(colarJan.get("pecas").asLong()).isEqualTo(8);
        assertThat(dec(colarJan.get("receita"))).isEqualByComparingTo("1200.00");
        assertThat(dec(colarJan.get("custo"))).isEqualByComparingTo("320.00");
        assertThat(dec(colarJan.get("lucro"))).isEqualByComparingTo("880.00");
        assertThat(dec(colarJan.get("margem"))).isEqualByComparingTo("73.33");
        JsonNode colarFev = daParte(pegar(FIN + "/lucro-por-produto", c.filtro("2295-02")), "produtoId", c.colar());
        assertThat(colarFev.get("pecas").asLong()).isEqualTo(-8);
        assertThat(dec(colarFev.get("receita"))).isEqualByComparingTo("-1200.00");
        assertThat(dec(colarFev.get("custo"))).isEqualByComparingTo("-320.00");
        assertThat(dec(colarFev.get("lucro"))).isEqualByComparingTo("-880.00");
        assertThat(vazio(colarFev.get("margem"))).isTrue();
        JsonNode repJan = daParte(pegar(FIN + "/lucro-por-vendedor", c.filtro("2295-01")), "vendedorId", c.v().vendedorId());
        assertThat(dec(repJan.get("receita"))).isEqualByComparingTo("1200.00");
        assertThat(dec(repJan.get("custo"))).isEqualByComparingTo("320.00");
        assertThat(dec(repJan.get("lucroBruto"))).isEqualByComparingTo("880.00");
        assertThat(dec(repJan.get("comissao"))).isEqualByComparingTo("480.00");
        assertThat(dec(repJan.get("lucro"))).isEqualByComparingTo("400.00");
        assertThat(dec(repJan.get("margem"))).isEqualByComparingTo("33.33");
        JsonNode repFev = daParte(pegar(FIN + "/lucro-por-vendedor", c.filtro("2295-02")), "vendedorId", c.v().vendedorId());
        assertThat(dec(repFev.get("receita"))).isEqualByComparingTo("-1200.00");
        assertThat(dec(repFev.get("custo"))).isEqualByComparingTo("-320.00");
        assertThat(dec(repFev.get("lucroBruto"))).isEqualByComparingTo("-880.00");
        assertThat(dec(repFev.get("comissao"))).isEqualByComparingTo("-480.00");
        assertThat(dec(repFev.get("lucro"))).isEqualByComparingTo("-400.00");
        assertThat(vazio(repFev.get("margem"))).isTrue();

        // Vendas feitas.
        JsonNode feitasJan = pegar(VENDAS + "/vendas", c.filtro("2295-01"));
        assertThat(feitasJan.get("itens")).hasSize(1);
        JsonNode feita = feitasJan.get("itens").get(0);
        assertThat(feita.get("vendaId").asString()).isEqualTo(acerto.toString());
        assertThat(feita.get("estorno").asBoolean()).isFalse();
        assertThat(feita.get("situacao").asString()).isEqualTo("CONCLUIDA");
        assertThat(dec(feita.get("vendido"))).isEqualByComparingTo("1200.00");
        assertThat(vazio(feita.get("estornadaEm"))).isFalse();
        JsonNode feitasFev = pegar(VENDAS + "/vendas", c.filtro("2295-02"));
        assertThat(feitasFev.get("itens")).hasSize(1);
        JsonNode estorno = feitasFev.get("itens").get(0);
        assertThat(estorno.get("vendaId").asString()).isEqualTo(acerto.toString());
        assertThat(estorno.get("estorno").asBoolean()).isTrue();
        assertThat(dec(estorno.get("vendido"))).isEqualByComparingTo("-1200.00");
        assertThat(estorno.get("pecas").asLong()).isEqualTo(-8);
        assertThat(estorno.get("motivoDoEstorno").asString()).isEqualTo("Contei errado");
        assertThat(valorDoTotal(feitasFev, "liquido")).isEqualByComparingTo("-1200.00");
        assertThat(valorDoTotal(feitasFev, "acertosDesfeitos")).isEqualByComparingTo("-1200.00");

        // Vendas canceladas: o acerto desfeito aparece no dia do estorno, não no do acerto.
        assertThat(pegar(VENDAS + "/canceladas", c.filtro("2295-01")).get("itens")).isEmpty();
        JsonNode canceladasFev = pegar(VENDAS + "/canceladas", c.filtro("2295-02"));
        assertThat(canceladasFev.get("itens")).hasSize(1);
        assertThat(canceladasFev.get("itens").get(0).get("estorno").asBoolean()).isTrue();
        assertThat(valorDoTotal(canceladasFev, "acertosDesfeitos")).isEqualByComparingTo("-1200.00");
        assertThat(valorDoTotal(canceladasFev, "canceladas")).isEqualByComparingTo("0.00");

        // Por produto e ticket médio: a linha do estorno não conta como venda.
        JsonNode porProdutoFev = daParte(pegar(VENDAS + "/por-produto", c.filtro("2295-02")), "chave", c.colar());
        assertThat(dec(porProdutoFev.get("vendido"))).isEqualByComparingTo("-1200.00");
        assertThat(porProdutoFev.get("pecas").asLong()).isEqualTo(-8);
        assertThat(porProdutoFev.get("vendas").asLong()).isZero();
        JsonNode ticket = daParte(pegar(VENDAS + "/ticket-medio", c.filtro("2295-02")), "chave", c.v().vendedorId());
        assertThat(vazio(ticket.get("ticketMedio"))).isTrue();

        // Curva ABC: a peça negativa fica fora da curva, e o total continua igual à receita.
        JsonNode curvaJan = daParte(pegar(CURVA, c.filtro("2295-01")), "produtoId", c.colar());
        assertThat(curvaJan.get("classe").asString()).isEqualTo("A");
        assertThat(dec(curvaJan.get("liquido"))).isEqualByComparingTo("1200.00");
        JsonNode curvaFev = pegar(CURVA, c.filtro("2295-02"));
        assertThat(curvaFev.get("itens")).hasSize(1);
        JsonNode fora = curvaFev.get("itens").get(0);
        assertThat(fora.get("produtoId").asString()).isEqualTo(c.colar().toString());
        assertThat(dec(fora.get("liquido"))).isEqualByComparingTo("-1200.00");
        assertThat(vazio(fora.get("classe"))).isTrue();
        assertThat(vazio(fora.get("percentual"))).isTrue();
        assertThat(vazio(fora.get("percentualAcumulado"))).isTrue();
        assertThat(valorDoTotal(curvaFev, "liquido")).isEqualByComparingTo("-1200.00");
        assertThat(valorDoTotal(curvaFev, "fora-da-curva")).isEqualByComparingTo("-1200.00");
        assertThat(valorDoTotal(curvaFev, "classe-a")).isEqualByComparingTo("0.00");

        // Painel da semana.
        JsonNode blocoJan = painel(c.semanaDaDona1(), c).get("totais").get("vendas");
        assertThat(dec(blocoJan.get("liquido").get("emReais"))).isEqualByComparingTo("1200.00");
        assertThat(dec(blocoJan.get("vendido").get("emReais"))).isEqualByComparingTo("1200.00");
        assertThat(blocoJan.get("quantidade").asLong()).isEqualTo(1);
        JsonNode painelFev = painel(c.semanaDaDona2(), c);
        JsonNode blocoFev = painelFev.get("totais").get("vendas");
        assertThat(dec(blocoFev.get("liquido").get("emReais"))).isEqualByComparingTo("-1200.00");
        assertThat(dec(blocoFev.get("vendido").get("emReais"))).isEqualByComparingTo("-1200.00");
        assertThat(blocoFev.get("quantidade").asLong()).isZero();
        assertThat(dec(painelFev.get("totais").get("recebidoNoAcerto").get("total").get("emReais"))).isEqualByComparingTo("0.00");

        // Recebimentos (não muda): o recibo estornado tem a linha oposta pela cotação do momento do estorno.
        JsonNode recJan = pegar(FIN + "/recebimentos-por-forma", c.filtro("2295-01"));
        assertThat(recJan.get("itens")).hasSize(1);
        JsonNode recibo = daParte(recJan, "origem", "CLIENTE_DO_CONSIGNADO");
        assertThat(dec(recibo.get("valorEmReais"))).isEqualByComparingTo("720.00");
        assertThat(dec(recibo.get("valorEmDolar"))).isEqualByComparingTo("144.00");
        assertThat(dec(recibo.get("valorEmGuarani"))).isEqualByComparingTo("720000");
        assertThat(valorDoTotal(recJan, "recebidoPeloRepresentante")).isEqualByComparingTo("720.00");
        JsonNode recFev = pegar(FIN + "/recebimentos-por-forma", c.filtro("2295-02"));
        assertThat(recFev.get("itens")).hasSize(1);
        JsonNode reciboDesfeito = recFev.get("itens").get(0);
        assertThat(reciboDesfeito.get("estorno").asBoolean()).isTrue();
        assertThat(dec(reciboDesfeito.get("valorEmReais"))).isEqualByComparingTo("-720.00");
        assertThat(dec(reciboDesfeito.get("valorEmDolar"))).isEqualByComparingTo("-180.00");
        assertThat(dec(reciboDesfeito.get("valorEmGuarani"))).isEqualByComparingTo("-900000");
        assertThat(valorDoTotal(recFev, "recebidoPeloRepresentante")).isEqualByComparingTo("-720.00");

        // Parcelas a receber (posição de hoje): o débito do acerto desfeito deixou de existir.
        assertThat(pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId()).get("itens")).isEmpty();

        caixaZerado(c, "2295-01");
        caixaZerado(c, "2295-02");
        umaFormulaSo(c, "2295-01", c.semanaDaDona1(), "1200.00");
        umaFormulaSo(c, "2295-02", c.semanaDaDona2(), "-1200.00");
        conferenciasSemDiferenca();
    }

    // --- caso B: acerto em março, estorno em 05/04 e acerto novo em 06/04 com 2 colares devolvidos ---

    @Test
    void casoBAcertoRefeitoNoMesSeguinteDeixaSoADiferencaNoMesDoEstorno() throws Exception {
        Caso c = montar("2295-03", "2295-04");
        UUID primeiro = acertarEm(c, "2295-03-10", List.of(), 2, "720.00");
        estornarEm(c, "2295-04-05", primeiro);
        UUID segundo = acertarEm(c, "2295-04-06", List.of(volta(c.colar(), c.maleta(), 2)), 3, "540.00");

        JsonNode marco = resultado(periodo("2295-03"));
        dre(marco, tres("1200.00", "240.00", "1200000"), tres("320.00", "64.00", "320000"), tres("480.00", "96.00", "480000"),
                tres("400.00", "80.00", "400000"));
        assertThat(marco.get("pecasComCustoDoCadastro").asLong()).isEqualTo(8);
        JsonNode abril = resultado(periodo("2295-04"));
        dre(abril, tres("-300.00", "-15.00", "-75000"), tres("-80.00", "-4.00", "-20000"), tres("-120.00", "-6.00", "-30000"),
                tres("-100.00", "-5.00", "-25000"));
        assertThat(abril.get("pecasComCustoDoCadastro").asLong()).isEqualTo(6);
        JsonNode juntos = resultado("de=2295-03-01&ate=2295-04-28");
        dre(juntos, tres("900.00", "225.00", "1125000"), tres("240.00", "60.00", "300000"), tres("360.00", "90.00", "450000"),
                tres("300.00", "75.00", "375000"));
        assertThat(juntos.get("pecasComCustoDoCadastro").asLong()).isEqualTo(14);

        // Os registros de Vendas em abril: o estorno e o acerto novo.
        JsonNode vendasDeAbril = detalhe(periodo("2295-04"), "VENDAS");
        assertThat(vendasDeAbril.get("itens")).hasSize(2);
        assertThat(vendasDeAbril.get("itens").findValues("valorEmReais").stream().map(n -> new BigDecimal(n.asString())).toList())
                .anySatisfy(v -> assertThat(v).isEqualByComparingTo("-1200.00")).anySatisfy(v -> assertThat(v).isEqualByComparingTo("900.00"));
        assertThat(valorDoTotal(vendasDeAbril, "total")).isEqualByComparingTo("-300.00");

        JsonNode colar = daParte(pegar(FIN + "/lucro-por-produto", c.filtro("2295-04")), "produtoId", c.colar());
        assertThat(colar.get("pecas").asLong()).isEqualTo(-2);
        assertThat(dec(colar.get("receita"))).isEqualByComparingTo("-300.00");
        assertThat(dec(colar.get("custo"))).isEqualByComparingTo("-80.00");
        assertThat(dec(colar.get("lucro"))).isEqualByComparingTo("-220.00");
        assertThat(vazio(colar.get("margem"))).isTrue();
        JsonNode rep = daParte(pegar(FIN + "/lucro-por-vendedor", c.filtro("2295-04")), "vendedorId", c.v().vendedorId());
        assertThat(dec(rep.get("receita"))).isEqualByComparingTo("-300.00");
        assertThat(dec(rep.get("custo"))).isEqualByComparingTo("-80.00");
        assertThat(dec(rep.get("lucroBruto"))).isEqualByComparingTo("-220.00");
        assertThat(dec(rep.get("comissao"))).isEqualByComparingTo("-120.00");
        assertThat(dec(rep.get("lucro"))).isEqualByComparingTo("-100.00");

        JsonNode feitas = pegar(VENDAS + "/vendas", c.filtro("2295-04"));
        assertThat(feitas.get("itens")).hasSize(2);
        assertThat(valorDoTotal(feitas, "liquido")).isEqualByComparingTo("-300.00");
        assertThat(valorDoTotal(feitas, "acertosDesfeitos")).isEqualByComparingTo("-1200.00");
        assertThat(pegar(VENDAS + "/canceladas", c.filtro("2295-03")).get("itens")).isEmpty();
        JsonNode canceladas = pegar(VENDAS + "/canceladas", c.filtro("2295-04"));
        assertThat(canceladas.get("itens")).hasSize(1);
        assertThat(canceladas.get("itens").get(0).get("vendaId").asString()).isEqualTo(primeiro.toString());
        assertThat(canceladas.get("itens").get(0).get("motivoDoEstorno").asString()).isEqualTo("Contei errado");
        JsonNode porProduto = daParte(pegar(VENDAS + "/por-produto", c.filtro("2295-04")), "chave", c.colar());
        assertThat(porProduto.get("vendas").asLong()).isEqualTo(1);
        assertThat(porProduto.get("pecas").asLong()).isEqualTo(-2);
        assertThat(dec(porProduto.get("liquido"))).isEqualByComparingTo("-300.00");
        JsonNode curva = pegar(CURVA, c.filtro("2295-04"));
        assertThat(vazio(daParte(curva, "produtoId", c.colar()).get("classe"))).isTrue();
        assertThat(valorDoTotal(curva, "liquido")).isEqualByComparingTo("-300.00");
        JsonNode bloco = painel(c.semanaDaDona2(), c).get("totais").get("vendas");
        assertThat(dec(bloco.get("liquido").get("emReais"))).isEqualByComparingTo("-300.00");
        assertThat(bloco.get("quantidade").asLong()).isEqualTo(1);

        // Recebimentos: o recibo desfeito pela cotação do momento e o recibo novo pela de abril.
        JsonNode recAbril = pegar(FIN + "/recebimentos-por-forma", c.filtro("2295-04"));
        assertThat(recAbril.get("itens")).hasSize(2);
        assertThat(recAbril.get("itens").findValues("valorEmDolar").stream().map(n -> new BigDecimal(n.asString())).toList())
                .anySatisfy(v -> assertThat(v).isEqualByComparingTo("-180.00")).anySatisfy(v -> assertThat(v).isEqualByComparingTo("135.00"));
        assertThat(recAbril.get("itens").findValues("valorEmGuarani").stream().map(n -> new BigDecimal(n.asString())).toList())
                .anySatisfy(v -> assertThat(v).isEqualByComparingTo("675000"));
        assertThat(valorDoTotal(recAbril, "recebidoPeloRepresentante")).isEqualByComparingTo("-180.00");
        assertThat(valorDoTotal(pegar(FIN + "/recebimentos-por-forma", c.filtro("2295-03")), "recebidoPeloRepresentante"))
                .isEqualByComparingTo("720.00");
        JsonNode contas = pegar(FIN + "/contas-a-receber", "vendedorId=" + c.v().vendedorId());
        assertThat(contas.get("itens")).hasSize(1);
        JsonNode debito = contas.get("itens").get(0);
        assertThat(dec(debito.get("valorEmReais"))).isEqualByComparingTo("540.00");
        assertThat(dec(debito.get("pagoEmReais"))).isEqualByComparingTo("540.00");
        assertThat(debito.get("situacao").asString()).isEqualTo("PAGA");
        assertThat(segundo).isNotNull();

        caixaZerado(c, "2295-03");
        caixaZerado(c, "2295-04");
        umaFormulaSo(c, "2295-03", c.semanaDaDona1(), "1200.00");
        umaFormulaSo(c, "2295-04", c.semanaDaDona2(), "-300.00");
        conferenciasSemDiferenca();
    }

    // --- caso C: a C13 acusa o acerto estornado que não bate ---

    private List<ConciliacoesDaFase7.Diferenca> c13Estragada(String... comandos) throws Exception {
        try (java.sql.Connection con = conectarComoMigracao(); java.sql.Statement s = con.createStatement()) {
            try {
                for (String t : List.of("itens_acerto_nota", "acertos_nota")) {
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

    @Test
    void casoCAC13ConfereOAcertoEstornadoEAcusaODefeito() throws Exception {
        Caso c = montar("2295-05", "2295-06");
        UUID acerto = acertarEm(c, "2295-05-10", List.of(), 2, "720.00");
        estornarEm(c, "2295-06-05", acerto);
        assertThat(new ConciliacoesDaFase7(jdbc).conferir("C13").conferencias().get(0).divergencias()).isEmpty();

        // Uma peça a menos no item do acerto desfeito: o vendido dos informes deixa de ser o VD gravado.
        var achadas = c13Estragada("UPDATE corona.itens_acerto_nota SET qtd_dv = qtd_dv + 1 WHERE acerto_id = '" + acerto + "'");
        assertThat(achadas).as("C13: " + achadas).anySatisfy(d -> {
            assertThat(d.referencia()).isEqualTo(acerto);
            assertThat(d.unidade()).isEqualTo(ConciliacoesDaFase7.Unidade.PECAS);
        });
        assertThat(achadas).anySatisfy(d -> {
            assertThat(d.referencia()).isEqualTo(acerto);
            assertThat(d.unidade()).isEqualTo(ConciliacoesDaFase7.Unidade.REAIS);
        });
    }
}
