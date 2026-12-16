package br.com.coronasemijoias.api.remessas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.conciliacoes.ConciliacoesDaFase7;
import br.com.coronasemijoias.api.consignado.ApoioDoConsignado;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste.UsuarioDeTeste;
import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

/**
 * Passar a maleta enviada e sem movimento para outro representante (ESPECIFICACAO §7.1; ADR-0010, adendo de 30/11/2026):
 * cancela a original e envia uma nova com as mesmas peças, numa transação só. Escritos antes do código.
 */
class PassarMaletaTest extends ApoioDoConsignado {

    private ResultActions passar(UUID maleta, UUID nova, UUID vendedor, String motivo) throws Exception {
        return postar(REMESSAS + "/" + maleta + "/passar", dona(), mapa("novaRemessaId", nova, "vendedorId", vendedor, "motivo", motivo));
    }

    private String statusDa(UUID maleta) {
        return jdbc.queryForObject("SELECT status FROM corona.remessas WHERE id = ?", String.class, maleta);
    }

    private String codigoDaMaleta(UUID maleta) {
        return jdbc.queryForObject("SELECT codigo FROM corona.remessas WHERE id = ?", String.class, maleta);
    }

    private String nomeDo(UsuarioDeTeste v) {
        return jdbc.queryForObject("SELECT nome FROM corona.vendedores WHERE id = ?", String.class, v.vendedorId());
    }

    private int central(UUID produto) {
        return contar("SELECT estoque_atual FROM corona.produtos WHERE id = ?", produto);
    }

    private int existe(UUID maleta) {
        return contar("SELECT count(*) FROM corona.remessas WHERE id = ?", maleta);
    }

    private int movimentosDeEstoque(UUID produto) {
        return contar("SELECT count(*) FROM corona.movimentacoes_estoque WHERE produto_id = ?", produto);
    }

    private void conferirQueNadaMudou(UUID maleta, UUID nova, UUID peca, int centralAntes, int movimentosAntes) {
        assertThat(statusDa(maleta)).isEqualTo("ENVIADA");
        assertThat(existe(nova)).isZero();
        assertThat(central(peca)).isEqualTo(centralAntes);
        assertThat(movimentosDeEstoque(peca)).isEqualTo(movimentosAntes);
    }

    private void conferirConciliacoes(Set<UUID> referencias) {
        assertThat(estoque.conciliar().divergencias()).extracting(d -> d.produtoId()).doesNotContainAnyElementsOf(referencias);
        assertThat(estoque.conciliar().diferencasComMaletas()).extracting(d -> d.produtoId()).doesNotContainAnyElementsOf(referencias);
        ConciliacoesDaFase7 conciliacoes = new ConciliacoesDaFase7(jdbc);
        for (String chave : List.of("C7", "C11", "C12")) {
            assertThat(conciliacoes.conferir(chave).conferencias().get(0).divergencias())
                    .as(chave).filteredOn(d -> d.referencia() != null && referencias.contains(d.referencia())).isEmpty();
        }
    }

    @Test
    void passaAMaletaCancelandoAOriginalEEnviandoUmaNovaComAsMesmasPecas() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UsuarioDeTeste novo = usuarios.criarVendedor();
        UUID a = peca("100.00", 10);
        UUID b = peca("50.00", 4);
        UUID original = maletaEnviada(antigo, a, 3, b, 4);
        int centralA = central(a);
        int centralB = central(b);
        // O preço mudou depois do envio: a maleta nova congela o preço de agora.
        jdbc.update("UPDATE corona.produtos SET preco_venda = 120.00 WHERE id = ?", a);

        UUID nova = UUID.randomUUID();
        JsonNode r = corpoDe(passar(original, nova, novo.vendedorId(), "A representante desistiu").andExpect(status().isCreated()));

        assertThat(r.get("id").asString()).isEqualTo(nova.toString());
        assertThat(r.get("status").asString()).isEqualTo("ENVIADA");
        assertThat(r.get("vendedorId").asString()).isEqualTo(novo.vendedorId().toString());
        assertThat(r.get("totalPecas").asInt()).isEqualTo(7);
        assertThat(dec(r.get("totalValor"))).isEqualByComparingTo("560.00");
        assertThat(r.get("codigo").asString()).isNotEqualTo(codigoDaMaleta(original));
        assertThat(r.get("vemDaMaleta").get("id").asString()).isEqualTo(original.toString());
        assertThat(r.get("vemDaMaleta").get("codigo").asString()).isEqualTo(codigoDaMaleta(original));
        assertThat(r.get("passadaPara").isNull()).isTrue();

        JsonNode velha = corpoDe(ler(REMESSAS + "/" + original, dona()).andExpect(status().isOk()));
        assertThat(velha.get("status").asString()).isEqualTo("CANCELADA");
        assertThat(velha.get("vendedorId").asString()).isEqualTo(antigo.vendedorId().toString());
        assertThat(velha.get("vemDaMaleta").isNull()).isTrue();
        assertThat(velha.get("passadaPara").get("id").asString()).isEqualTo(nova.toString());
        assertThat(velha.get("passadaPara").get("codigo").asString()).isEqualTo(r.get("codigo").asString());
        assertThat(velha.get("passadaPara").get("vendedorNome").asString()).isEqualTo(nomeDo(novo));
        assertThat(jdbc.queryForObject("SELECT motivo_cancelamento FROM corona.remessas WHERE id = ?", String.class, original))
                .isEqualTo("Pasada a " + nomeDo(novo) + ": A representante desistiu");

        // As peças voltaram e saíram de novo: o estoque da loja fica como antes e a maleta nova tem o saldo inteiro.
        assertThat(central(a)).isEqualTo(centralA);
        assertThat(central(b)).isEqualTo(centralB);
        assertThat(saldo(nova, a)).isEqualTo(3);
        assertThat(saldo(nova, b)).isEqualTo(4);
        assertThat(contar("SELECT count(*) FROM corona.movimentos_remessa WHERE remessa_id IN (?, ?)", original, nova)).isZero();
        // As baixas do envio da original foram estornadas (o mesmo caminho do cancelamento).
        assertThat(contar("""
                SELECT count(*) FROM corona.movimentacoes_estoque e JOIN corona.movimentacoes_estoque o ON o.id = e.estorna_id
                 WHERE o.origem_tipo = 'MALETA' AND o.origem_id = ?""", original)).isEqualTo(2);
        assertThat(contar("""
                SELECT count(*) FROM corona.movimentacoes_estoque
                 WHERE origem_tipo = 'MALETA' AND origem_id = ? AND tipo = 'REMESSA'""", nova)).isEqualTo(2);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE acao = 'MALETA_PASSADA' AND registro_id = ?", original))
                .isEqualTo(1);

        // A nota da maleta nova sai com o nome do novo representante.
        JsonNode nota = corpoDe(ler(REMESSAS + "/" + nova + "/nota", dona()).andExpect(status().isOk()));
        assertThat(nota.get("vendedor").get("nome").asString()).isEqualTo(nomeDo(novo));
        assertThat(nota.get("totalPecas").asInt()).isEqualTo(7);
        assertThat(nota.get("cancelada").asBoolean()).isFalse();

        conferirConciliacoes(new HashSet<>(List.of(a, b, original, nova)));
    }

    /** A janela de passar mostra, antes de confirmar, quanto a maleta vale com os preços de hoje: o cálculo é do servidor. */
    @Test
    void aMaletaDizQuantoValeComOsPrecosDeHojeSemMostrarCusto() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UUID a = peca("100.00", 10);
        UUID b = peca("50.00", 4);
        UUID original = maletaEnviada(antigo, a, 3, b, 4);

        JsonNode antes = corpoDe(ler(REMESSAS + "/" + original + "/maleta", dona()).andExpect(status().isOk()));
        assertThat(dec(antes.get("valorComPrecosDeHoje"))).isEqualByComparingTo("500.00");

        jdbc.update("UPDATE corona.produtos SET preco_venda = 120.00 WHERE id = ?", a);
        JsonNode depois = corpoDe(ler(REMESSAS + "/" + original + "/maleta", dona()).andExpect(status().isOk()));
        assertThat(dec(depois.get("valorEmAberto"))).isEqualByComparingTo("500.00");
        assertThat(dec(depois.get("valorComPrecosDeHoje"))).isEqualByComparingTo("560.00");
        assertThat(depois.toString()).doesNotContainIgnoringCase("custo");

        // É o mesmo valor com que a maleta nova sai.
        JsonNode nova = corpoDe(passar(original, UUID.randomUUID(), usuarios.criarVendedor().vendedorId(), null)
                .andExpect(status().isCreated()));
        assertThat(dec(nova.get("totalValor"))).isEqualByComparingTo("560.00");
        ler(REMESSAS + "/" + original + "/maleta", usuarios.comoVendedor()).andExpect(status().isForbidden());
    }

    @Test
    void semMotivoOMotivoDoCancelamentoDizSoParaQuemFoi() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UsuarioDeTeste novo = usuarios.criarVendedor();
        UUID original = maletaEnviada(antigo, peca("10.00", 2), 1);
        passar(original, UUID.randomUUID(), novo.vendedorId(), "  ").andExpect(status().isCreated());
        assertThat(jdbc.queryForObject("SELECT motivo_cancelamento FROM corona.remessas WHERE id = ?", String.class, original))
                .isEqualTo("Pasada a " + nomeDo(novo));
    }

    /** Movimento é movimento, mesmo desfeito: a maleta cancelada não pode ter nenhum (conferência C12). */
    @Test
    void devolucaoDesfeitaTambemContaComoMovimento() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(antigo, a, 3);
        UUID devolucao = UUID.randomUUID();
        postar(REMESSAS + "/" + original + "/devolucoes", dona(),
                mapa("itens", List.of(mapa("id", devolucao, "produtoId", a, "quantidade", 1)))).andExpect(status().isCreated());
        postar(REMESSAS + "/" + original + "/devolucoes/" + devolucao + "/estorno", dona(),
                mapa("id", UUID.randomUUID(), "motivo", "Contei errado")).andExpect(status().isCreated());
        assertThat(saldo(original, a)).isEqualTo(3);

        recusaPorMovimento(original, a, usuarios.criarVendedor());
    }

    private void recusaPorMovimento(UUID maleta, UUID peca, UsuarioDeTeste novo) throws Exception {
        int central = central(peca);
        int movimentos = movimentosDeEstoque(peca);
        String antes = statusDa(maleta);
        UUID nova = UUID.randomUUID();
        ResultActions r = passar(maleta, nova, novo.vendedorId(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_COM_MOVIMENTO_NAO_PASSA");
        assertThat(statusDa(maleta)).isEqualTo(antes);
        assertThat(existe(nova)).isZero();
        assertThat(central(peca)).isEqualTo(central);
        assertThat(movimentosDeEstoque(peca)).isEqualTo(movimentos);
    }

    @Test
    void maletaComDevolucaoADonaNaoPassa() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(antigo, a, 3);
        postar(REMESSAS + "/" + original + "/devolucoes", dona(),
                mapa("itens", List.of(mapa("id", UUID.randomUUID(), "produtoId", a, "quantidade", 1)))).andExpect(status().isCreated());
        recusaPorMovimento(original, a, usuarios.criarVendedor());
    }

    @Test
    void maletaComPecaComClienteEmNotaNaoPassa() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UUID a = peca("100.00", 5);
        UUID original = maletaEnviada(antigo, a, 3);
        criarNota(antigo, abrirSemana(antigo), 1, cliente(antigo), item(a, original, 1, "100.00"));
        recusaPorMovimento(original, a, usuarios.criarVendedor());
    }

    @Test
    void maletaConferidaOuComFechamentoIniciadoNaoPassa() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UsuarioDeTeste novo = usuarios.criarVendedor();
        UUID a = peca("10.00", 9);
        recusaPorMovimento(maleta(antigo, a, 2), a, novo);

        UUID emFechamento = maletaEnviada(antigo, a, 2);
        postar("/api/maletas/" + emFechamento + "/fechamento", dona(), null).andExpect(status().is2xxSuccessful());
        recusaPorMovimento(emFechamento, a, novo);
    }

    @Test
    void rascunhoECanceladaNaoPassam() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UsuarioDeTeste novo = usuarios.criarVendedor();
        UUID rascunho = UUID.randomUUID();
        postar(REMESSAS, dona(), mapa("id", rascunho, "vendedorId", antigo.vendedorId(), "semanaId", semana(), "tipo", "NOVA"))
                .andExpect(status().isCreated());
        ResultActions r = passar(rascunho, UUID.randomUUID(), novo.vendedorId(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_NAO_ENVIADA_NAO_PASSA");
        assertThat(statusDa(rascunho)).isEqualTo("RASCUNHO");

        UUID a = peca("10.00", 5);
        UUID cancelada = maletaEnviada(antigo, a, 1);
        postar(REMESSAS + "/" + cancelada + "/cancelar", dona(), mapa("motivo", "Engano")).andExpect(status().isOk());
        r = passar(cancelada, UUID.randomUUID(), novo.vendedorId(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_NAO_ENVIADA_NAO_PASSA");
        assertThat(central(a)).isEqualTo(5);

        r = passar(UUID.randomUUID(), UUID.randomUUID(), novo.vendedorId(), null).andExpect(status().isNotFound());
        assertThat(codigoDe(r)).isEqualTo("REMESSA_NAO_ENCONTRADA");
    }

    @Test
    void mesmoRepresentanteInativoEAcimaDoLimiteSaoRecusadosSemMexerEmNada() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UsuarioDeTeste inativo = usuarios.criarVendedor();
        UsuarioDeTeste semFolga = usuarios.criarVendedor();
        jdbc.update("UPDATE corona.vendedores SET ativo = false WHERE id = ?", inativo.vendedorId());
        jdbc.update("UPDATE corona.vendedores SET limite_consignacao_ilimitado = false, limite_consignacao = ? WHERE id = ?",
                new BigDecimal("199.99"), semFolga.vendedorId());
        UUID a = peca("100.00", 5);
        UUID original = maletaEnviada(antigo, a, 2);
        int central = central(a);
        int movimentos = movimentosDeEstoque(a);

        for (var caso : List.of(Map.entry(antigo, "MALETA_MESMO_REPRESENTANTE"),
                Map.entry(inativo, "VENDEDOR_NAO_RECEBE_MALETA"), Map.entry(semFolga, "LIMITE_DE_CONSIGNACAO_EXCEDIDO"))) {
            UUID nova = UUID.randomUUID();
            ResultActions r = passar(original, nova, caso.getKey().vendedorId(), null).andExpect(status().isConflict());
            assertThat(codigoDe(r)).isEqualTo(caso.getValue());
            conferirQueNadaMudou(original, nova, a, central, movimentos);
        }

        passar(original, null, semFolga.vendedorId(), null).andExpect(status().isBadRequest());
        passar(original, UUID.randomUUID(), null, null).andExpect(status().isBadRequest());
        passar(original, UUID.randomUUID(), usuarios.criarVendedor().vendedorId(), "x".repeat(201)).andExpect(status().isBadRequest());
        conferirQueNadaMudou(original, UUID.randomUUID(), a, central, movimentos);
    }

    @Test
    void repetirOMesmoPedidoDevolve200SemFazerNadaDeNovo() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UsuarioDeTeste novo = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(antigo, a, 2);
        UUID nova = UUID.randomUUID();
        JsonNode primeira = corpoDe(passar(original, nova, novo.vendedorId(), "Troca").andExpect(status().isCreated()));
        int movimentos = movimentosDeEstoque(a);

        JsonNode segunda = corpoDe(passar(original, nova, novo.vendedorId(), "Troca").andExpect(status().isOk()));
        assertThat(segunda.get("id").asString()).isEqualTo(nova.toString());
        assertThat(segunda.get("codigo").asString()).isEqualTo(primeira.get("codigo").asString());
        assertThat(movimentosDeEstoque(a)).isEqualTo(movimentos);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE acao = 'MALETA_PASSADA' AND registro_id = ?", original))
                .isEqualTo(1);

        // O mesmo id para outro representante, ou o id de uma maleta qualquer, é recusado.
        ResultActions r = passar(original, nova, usuarios.criarVendedor().vendedorId(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("REMESSA_JA_REGISTRADA_DIFERENTE");
        r = passar(nova, original, usuarios.criarVendedor().vendedorId(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("REMESSA_JA_REGISTRADA_DIFERENTE");
        // A original, já cancelada, não passa de novo com outro id.
        r = passar(original, UUID.randomUUID(), usuarios.criarVendedor().vendedorId(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_NAO_ENVIADA_NAO_PASSA");
    }

    @Test
    void soADonaPodePassar() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UUID original = maletaEnviada(antigo, peca("10.00", 2), 1);
        String corpo = json.writeValueAsString(mapa("novaRemessaId", UUID.randomUUID(), "vendedorId", usuarios.criarVendedor().vendedorId()));
        mvc.perform(post(REMESSAS + "/" + original + "/passar").with(como(antigo)).contentType(MediaType.APPLICATION_JSON)
                .content(corpo)).andExpect(status().isForbidden());
        mvc.perform(post(REMESSAS + "/" + original + "/passar").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isUnauthorized());
        assertThat(statusDa(original)).isEqualTo("ENVIADA");
    }

    @Test
    void oBancoNaoDeixaMudarDeOndeAMaletaVeio() throws Exception {
        UsuarioDeTeste antigo = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(antigo, a, 1);
        UUID outra = maletaEnviada(antigo, a, 1);
        UUID nova = UUID.randomUUID();
        passar(original, nova, usuarios.criarVendedor().vendedorId(), null).andExpect(status().isCreated());

        assertThatThrownBy(() -> jdbc.update("UPDATE corona.remessas SET passada_de_id = ? WHERE id = ?", outra, nova))
                .hasMessageContaining("não pode");
        assertThatThrownBy(() -> jdbc.update("UPDATE corona.remessas SET passada_de_id = ? WHERE id = ?", nova, outra))
                .hasMessageContaining("não pode");
    }
}
