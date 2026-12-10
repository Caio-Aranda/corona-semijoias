package br.com.coronasemijoias.api.remessas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.consignado.ApoioDoConsignado;
import br.com.coronasemijoias.api.testes.SemanasDeTeste;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste.UsuarioDeTeste;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;

/**
 * Escolher a semana da maleta (ESPECIFICACAO §7.1, issue #414): ao enviar o rascunho e, depois do envio, trocar a semana da
 * maleta sem movimento (cancela e reenvia para o mesmo representante). Escritos antes do código.
 */
class SemanaDaMaletaTest extends ApoioDoConsignado {

    private UUID rascunho(UsuarioDeTeste v, UUID semana, UUID peca, int qtd) throws Exception {
        JsonNode r = corpoDe(postar(REMESSAS, dona(), mapa("id", UUID.randomUUID(), "vendedorId", v.vendedorId(), "semanaId", semana,
                "tipo", "NOVA")).andExpect(status().isCreated()));
        r = corpoDe(mvc.perform(put(REMESSAS + "/" + r.get("id").asString() + "/itens/" + peca).with(dona())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(mapa("quantidade", qtd, "version", r.get("version").asInt()))))
                .andExpect(status().isOk()));
        return UUID.fromString(r.get("id").asString());
    }

    private ResultActions trocar(UUID maleta, UUID nova, UUID semana, String motivo) throws Exception {
        return postar(REMESSAS + "/" + maleta + "/trocar-semana", dona(), mapa("novaRemessaId", nova, "semanaId", semana, "motivo", motivo));
    }

    private ResultActions enviarNaSemana(UUID maleta, UUID semana) throws Exception {
        return postar(REMESSAS + "/" + maleta + "/enviar", dona(), mapa("semanaId", semana));
    }

    private UUID semanaDa(UUID maleta) {
        return jdbc.queryForObject("SELECT semana_id FROM corona.remessas WHERE id = ?", UUID.class, maleta);
    }

    private String statusDa(UUID maleta) {
        return jdbc.queryForObject("SELECT status FROM corona.remessas WHERE id = ?", String.class, maleta);
    }

    private int central(UUID produto) {
        return contar("SELECT estoque_atual FROM corona.produtos WHERE id = ?", produto);
    }

    // --- escolher a semana ao enviar ---

    @Test
    void enviarComOutraSemanaAbertaGravaOEnvioNaSemanaEscolhida() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID montada = semana();
        UUID entrega = semana();
        UUID maleta = rascunho(v, montada, a, 2);

        JsonNode r = corpoDe(enviarNaSemana(maleta, entrega).andExpect(status().isCreated()));

        assertThat(r.get("status").asString()).isEqualTo("ENVIADA");
        assertThat(r.get("semanaId").asString()).isEqualTo(entrega.toString());
        assertThat(semanaDa(maleta)).isEqualTo(entrega);
        assertThat(central(a)).isEqualTo(3);
    }

    @Test
    void enviarSemEscolherSemanaOuComAMesmaMantemASemanaDoRascunho() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID semana = semana();
        UUID sem = rascunho(v, semana, a, 1);
        postar(REMESSAS + "/" + sem + "/enviar", dona(), null).andExpect(status().isCreated());
        assertThat(semanaDa(sem)).isEqualTo(semana);

        UUID igual = rascunho(v, semana, a, 1);
        enviarNaSemana(igual, semana).andExpect(status().isCreated());
        assertThat(semanaDa(igual)).isEqualTo(semana);
    }

    @Test
    void enviarEmSemanaFechadaOuInexistenteERecusadoSemMexerEmNada() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID montada = semana();
        UUID fechada = semana();
        SemanasDeTeste.fecharNoBanco(jdbc, fechada, usuarios.dona().id());
        UUID maleta = rascunho(v, montada, a, 2);

        ResultActions r = enviarNaSemana(maleta, fechada).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("SEMANA_FECHADA");
        enviarNaSemana(maleta, UUID.randomUUID()).andExpect(status().isBadRequest());

        assertThat(statusDa(maleta)).isEqualTo("RASCUNHO");
        assertThat(semanaDa(maleta)).isEqualTo(montada);
        assertThat(central(a)).isEqualTo(5);
    }

    @Test
    void depoisDoEnvioReenviarComOutraSemanaNaoMudaNada() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID montada = semana();
        UUID maleta = rascunho(v, montada, a, 2);
        postar(REMESSAS + "/" + maleta + "/enviar", dona(), null).andExpect(status().isCreated());

        enviarNaSemana(maleta, semana()).andExpect(status().isOk());
        assertThat(semanaDa(maleta)).isEqualTo(montada);
    }

    // --- trocar a semana da maleta enviada ---

    @Test
    void trocaASemanaCancelandoAOriginalEEnviandoUmaNovaComAsMesmasPecas() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("100.00", 10);
        UUID b = peca("50.00", 4);
        UUID original = maletaEnviada(v, a, 3, b, 4);
        UUID atual = semanaDa(original);
        UUID entrega = semana();
        int centralA = central(a);
        int centralB = central(b);

        UUID nova = UUID.randomUUID();
        JsonNode r = corpoDe(trocar(original, nova, entrega, "A entrega mudou").andExpect(status().isCreated()));

        assertThat(r.get("id").asString()).isEqualTo(nova.toString());
        assertThat(r.get("status").asString()).isEqualTo("ENVIADA");
        assertThat(r.get("vendedorId").asString()).isEqualTo(v.vendedorId().toString());
        assertThat(r.get("semanaId").asString()).isEqualTo(entrega.toString());
        assertThat(r.get("totalPecas").asInt()).isEqualTo(7);
        assertThat(dec(r.get("totalValor"))).isEqualByComparingTo("500.00");
        assertThat(r.get("vemDaMaleta").get("id").asString()).isEqualTo(original.toString());
        assertThat(r.get("passadaPara").isNull()).isTrue();

        JsonNode velha = corpoDe(ler(REMESSAS + "/" + original, dona()).andExpect(status().isOk()));
        assertThat(velha.get("status").asString()).isEqualTo("CANCELADA");
        assertThat(velha.get("semanaId").asString()).isEqualTo(atual.toString());
        assertThat(velha.get("passadaPara").get("id").asString()).isEqualTo(nova.toString());
        assertThat(velha.get("passadaPara").get("semanaTrocada").asBoolean()).isTrue();
        assertThat(jdbc.queryForObject("SELECT motivo_cancelamento FROM corona.remessas WHERE id = ?", String.class, original))
                .startsWith("Cambio de semana a la semana ").endsWith(": A entrega mudou");

        assertThat(central(a)).isEqualTo(centralA);
        assertThat(central(b)).isEqualTo(centralB);
        assertThat(saldo(nova, a)).isEqualTo(3);
        assertThat(saldo(nova, b)).isEqualTo(4);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE acao = 'MALETA_SEMANA_TROCADA' AND registro_id = ?", original))
                .isEqualTo(1);

        Set<UUID> referencias = new HashSet<>(List.of(a, b, original, nova));
        assertThat(estoque.conciliar().divergencias()).extracting(d -> d.produtoId()).doesNotContainAnyElementsOf(referencias);
        assertThat(estoque.conciliar().diferencasComMaletas()).extracting(d -> d.produtoId()).doesNotContainAnyElementsOf(referencias);
    }

    @Test
    void semMotivoOMotivoDoCancelamentoDizSoDaSemana() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID original = maletaEnviada(v, peca("10.00", 2), 1);
        trocar(original, UUID.randomUUID(), semana(), "  ").andExpect(status().isCreated());
        assertThat(jdbc.queryForObject("SELECT motivo_cancelamento FROM corona.remessas WHERE id = ?", String.class, original))
                .startsWith("Cambio de semana a la semana ").doesNotContain(":");
    }

    @Test
    void mesmaSemanaESemanaFechadaESemanaInexistenteSaoRecusadasSemMexerEmNada() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(v, a, 2);
        UUID fechada = semana();
        SemanasDeTeste.fecharNoBanco(jdbc, fechada, usuarios.dona().id());
        int central = central(a);

        UUID nova = UUID.randomUUID();
        ResultActions r = trocar(original, nova, semanaDa(original), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_MESMA_SEMANA");
        r = trocar(original, nova, fechada, null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("SEMANA_FECHADA");
        trocar(original, nova, UUID.randomUUID(), null).andExpect(status().isBadRequest());
        trocar(original, nova, null, null).andExpect(status().isBadRequest());
        trocar(original, null, semana(), null).andExpect(status().isBadRequest());
        trocar(original, nova, semana(), "x".repeat(201)).andExpect(status().isBadRequest());

        assertThat(statusDa(original)).isEqualTo("ENVIADA");
        assertThat(contar("SELECT count(*) FROM corona.remessas WHERE id = ?", nova)).isZero();
        assertThat(central(a)).isEqualTo(central);
    }

    @Test
    void maletaComMovimentoNaoTrocaDeSemana() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(v, a, 3);
        postar(REMESSAS + "/" + original + "/devolucoes", dona(),
                mapa("itens", List.of(mapa("id", UUID.randomUUID(), "produtoId", a, "quantidade", 1)))).andExpect(status().isCreated());
        int central = central(a);

        UUID nova = UUID.randomUUID();
        ResultActions r = trocar(original, nova, semana(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_COM_MOVIMENTO_NAO_PASSA");
        assertThat(statusDa(original)).isEqualTo("ENVIADA");
        assertThat(contar("SELECT count(*) FROM corona.remessas WHERE id = ?", nova)).isZero();
        assertThat(central(a)).isEqualTo(central);
    }

    @Test
    void rascunhoECanceladaNaoTrocamDeSemana() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID rascunho = rascunho(v, semana(), a, 1);
        ResultActions r = trocar(rascunho, UUID.randomUUID(), semana(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_NAO_ENVIADA_NAO_PASSA");

        UUID cancelada = maletaEnviada(v, a, 1);
        postar(REMESSAS + "/" + cancelada + "/cancelar", dona(), mapa("motivo", "Engano")).andExpect(status().isOk());
        r = trocar(cancelada, UUID.randomUUID(), semana(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("MALETA_NAO_ENVIADA_NAO_PASSA");
        assertThat(central(a)).isEqualTo(5);
    }

    @Test
    void repetirOMesmoPedidoDevolve200SemFazerNadaDeNovo() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID a = peca("10.00", 5);
        UUID original = maletaEnviada(v, a, 2);
        UUID entrega = semana();
        UUID nova = UUID.randomUUID();
        JsonNode primeira = corpoDe(trocar(original, nova, entrega, "Troca").andExpect(status().isCreated()));
        int movimentos = contar("SELECT count(*) FROM corona.movimentacoes_estoque WHERE produto_id = ?", a);

        JsonNode segunda = corpoDe(trocar(original, nova, entrega, "Troca").andExpect(status().isOk()));
        assertThat(segunda.get("id").asString()).isEqualTo(nova.toString());
        assertThat(segunda.get("codigo").asString()).isEqualTo(primeira.get("codigo").asString());
        assertThat(contar("SELECT count(*) FROM corona.movimentacoes_estoque WHERE produto_id = ?", a)).isEqualTo(movimentos);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE acao = 'MALETA_SEMANA_TROCADA' AND registro_id = ?", original))
                .isEqualTo(1);

        // O mesmo id para outra semana é recusado.
        ResultActions r = trocar(original, nova, semana(), null).andExpect(status().isConflict());
        assertThat(codigoDe(r)).isEqualTo("REMESSA_JA_REGISTRADA_DIFERENTE");
    }

    @Test
    void soADonaPodeTrocarASemana() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID original = maletaEnviada(v, peca("10.00", 2), 1);
        String corpo = json.writeValueAsString(mapa("novaRemessaId", UUID.randomUUID(), "semanaId", semana()));
        mvc.perform(post(REMESSAS + "/" + original + "/trocar-semana").with(como(v)).contentType(MediaType.APPLICATION_JSON)
                .content(corpo)).andExpect(status().isForbidden());
        mvc.perform(post(REMESSAS + "/" + original + "/trocar-semana").contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isUnauthorized());
        assertThat(statusDa(original)).isEqualTo("ENVIADA");
    }
}
