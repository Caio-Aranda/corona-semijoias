package br.com.coronasemijoias.api.consignado;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste.UsuarioDeTeste;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import tools.jackson.databind.JsonNode;

/**
 * A dona cadastra e corrige a cliente do consignado de um representante (§23.5, cadastro pela dona, 30/11/2026): as mesmas
 * regras do representante, as três fotos junto, edição otimista, auditoria e a cliente só no pull de quem a atende.
 * Escritos antes do código.
 */
class ClientesDaDonaNoConsignadoTest extends ApoioDoConsignado {

    private static final String ROTA = "/api/dona/consignado/clientes";

    private static byte[] jpeg(String conteudo) {
        byte[] resto = conteudo.getBytes(StandardCharsets.UTF_8);
        byte[] b = new byte[resto.length + 3];
        b[0] = (byte) 0xFF;
        b[1] = (byte) 0xD8;
        b[2] = (byte) 0xFF;
        System.arraycopy(resto, 0, b, 3, resto.length);
        return b;
    }

    private static String sha(byte[] b) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b));
    }

    private static String base64(byte[] b) {
        return Base64.getEncoder().encodeToString(b);
    }

    private static Map<String, Object> dados() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nome", "Rosa Benítez");
        m.put("documento", "CI " + UUID.randomUUID().toString().substring(0, 8));
        m.put("documentoTipo", "CI");
        m.put("telefone", "0983111222");
        m.put("whatsapp", "0983111222");
        m.put("enderecoLogradouro", "Calle Palma");
        m.put("enderecoNumero", "123");
        m.put("enderecoBairro", "Centro");
        m.put("enderecoCidade", "Pedro Juan");
        m.put("enderecoUf", "Amambay");
        m.put("comissaoPercentual", "35");
        return m;
    }

    private static Map<String, Object> pedido(UUID id, UsuarioDeTeste v) {
        Map<String, Object> m = dados();
        m.put("id", id);
        m.put("vendedorId", v.vendedorId());
        m.put("foto", base64(jpeg("rosto " + id)));
        m.put("fotoDocumentoFrente", base64(jpeg("frente " + id)));
        m.put("fotoDocumentoVerso", base64(jpeg("verso " + id)));
        return m;
    }

    private UUID registrar(UsuarioDeTeste v) throws Exception {
        UUID id = UUID.randomUUID();
        postar(ROTA, dona(), pedido(id, v)).andExpect(status().isCreated());
        return id;
    }

    private JsonNode cadastro(UUID id) throws Exception {
        return corpoDe(mvc.perform(get("/api/dona/clientes/" + id).with(dona())).andExpect(status().isOk()));
    }

    private org.springframework.test.web.servlet.ResultActions alterar(UUID id, Map<String, Object> corpo) throws Exception {
        return mvc.perform(put(ROTA + "/" + id).with(dona()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo)));
    }

    private Map<String, Object> alteracao(UUID id) throws Exception {
        Map<String, Object> m = dados();
        m.put("version", cadastro(id).get("version").asInt());
        return m;
    }

    private boolean vemNoPull(UsuarioDeTeste v, UUID cliente) throws Exception {
        String cursor = null;
        for (int i = 0; i < 100; i++) {
            JsonNode lote = corpoDe(mvc.perform(get("/api/vendedor/sync/pull?formato=2&limite=500"
                    + (cursor == null ? "" : "&cursor=" + cursor)).with(como(v)).header("X-App-Tipo", "vendas")
                    .header("X-App-Versao", TesteDeIntegracao.VERSAO_MINIMA_VENDAS)).andExpect(status().isOk()));
            for (JsonNode l : lote.get("linhas")) {
                if ("clientes".equals(l.get("tabela").asString()) && cliente.toString().equals(l.get("id").asString())) {
                    return true;
                }
            }
            if (!lote.get("temMais").asBoolean()) {
                return false;
            }
            cursor = lote.get("cursor").asString();
        }
        throw new AssertionError("O pull não terminou.");
    }

    @Test
    void aDonaRegistraAClienteComAsTresFotosEORepresentanteEscolhido() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = UUID.randomUUID();
        Map<String, Object> pedido = pedido(id, v);
        postar(ROTA, dona(), pedido).andExpect(status().isCreated());

        assertThat(contar("SELECT count(*) FROM corona.clientes WHERE id = ? AND vendedor_responsavel_id = ? AND documento = ? "
                + "AND comissao_percentual = 30.00", id, v.vendedorId(), pedido.get("documento"))).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT foto_hash FROM corona.clientes WHERE id = ?", String.class, id))
                .isEqualTo(sha(jpeg("rosto " + id)));
        assertThat(contar("SELECT count(*) FROM corona.fotos_de_cliente WHERE cliente_id = ?", id)).isEqualTo(3);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE registro_id = ? AND acao = 'CLIENTE_CRIADO_PELA_DONA'", id))
                .isEqualTo(1);
        byte[] volta = mvc.perform(get("/api/vendedor/clientes/" + id + "/fotos/documento-verso").with(como(v)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(volta).isEqualTo(jpeg("verso " + id));
    }

    @Test
    void aClienteChegaPeloPullSoAoRepresentanteEscolhido() throws Exception {
        UsuarioDeTeste escolhido = usuarios.criarVendedor();
        UsuarioDeTeste outro = usuarios.criarVendedor();
        UUID id = registrar(escolhido);

        assertThat(vemNoPull(escolhido, id)).isTrue();
        assertThat(vemNoPull(outro, id)).isFalse();
        mvc.perform(get("/api/vendedor/clientes/" + id + "/fotos/cliente").with(como(outro))).andExpect(status().isNotFound());
    }

    @Test
    void repetirOMesmoPedidoEInofensivoEOutroDadoNoMesmoIdERecusado() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = UUID.randomUUID();
        Map<String, Object> pedido = pedido(id, v);
        postar(ROTA, dona(), pedido).andExpect(status().isCreated());
        postar(ROTA, dona(), pedido).andExpect(status().isOk());
        assertThat(contar("SELECT count(*) FROM corona.clientes WHERE id = ?", id)).isEqualTo(1);
        assertThat(contar("SELECT count(*) FROM corona.fotos_de_cliente WHERE cliente_id = ?", id)).isEqualTo(3);

        pedido.put("nome", "Outra pessoa");
        postar(ROTA, dona(), pedido).andExpect(status().isConflict());
    }

    @Test
    void valemOsObrigatoriosEAsTresFotos() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        for (String campo : new String[] { "vendedorId", "nome", "enderecoLogradouro", "enderecoNumero", "enderecoBairro",
                "enderecoCidade", "enderecoUf", "foto", "fotoDocumentoFrente", "fotoDocumentoVerso" }) {
            UUID id = UUID.randomUUID();
            Map<String, Object> pedido = pedido(id, v);
            pedido.remove(campo);
            postar(ROTA, dona(), pedido).andExpect(status().isBadRequest());
            assertThat(contar("SELECT count(*) FROM corona.clientes WHERE id = ?", id)).as(campo).isZero();
        }
        Map<String, Object> semContato = pedido(UUID.randomUUID(), v);
        semContato.remove("telefone");
        semContato.remove("whatsapp");
        postar(ROTA, dona(), semContato).andExpect(status().isBadRequest());

        // Comissao do cliente nao existe mais (issue 283): o campo, se vier (app antigo), e aceito e ignorado, mesmo fora de 0 a 40.
        Map<String, Object> comissao = pedido(UUID.randomUUID(), v);
        comissao.put("comissaoPercentual", "41");
        postar(ROTA, dona(), comissao).andExpect(status().is2xxSuccessful());
        assertThat(contar("SELECT count(*) FROM corona.clientes WHERE id = ? AND comissao_percentual = 30", comissao.get("id"))).isEqualTo(1);
    }

    @Test
    void fotoQueNaoEImagemNaoGravaNada() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = UUID.randomUUID();
        Map<String, Object> pedido = pedido(id, v);
        pedido.put("fotoDocumentoVerso", base64("isto não é imagem".getBytes(StandardCharsets.UTF_8)));
        postar(ROTA, dona(), pedido).andExpect(status().isBadRequest());
        assertThat(contar("SELECT count(*) FROM corona.clientes WHERE id = ?", id)).isZero();
        assertThat(contar("SELECT count(*) FROM corona.fotos_de_cliente WHERE cliente_id = ?", id)).isZero();
    }

    @Test
    void soRepresentanteAtivoPodeSerEscolhido() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        jdbc.update("UPDATE corona.vendedores SET ativo = false WHERE id = ?", v.vendedorId());
        postar(ROTA, dona(), pedido(UUID.randomUUID(), v)).andExpect(status().isBadRequest());
        Map<String, Object> inexistente = pedido(UUID.randomUUID(), v);
        inexistente.put("vendedorId", UUID.randomUUID());
        postar(ROTA, dona(), inexistente).andExpect(status().isBadRequest());
    }

    @Test
    void documentoRepetidoNaListaDoRepresentanteEAceitoComAlerta() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        Map<String, Object> primeira = pedido(UUID.randomUUID(), v);
        primeira.put("documento", "CI 5.555");
        postar(ROTA, dona(), primeira).andExpect(status().isCreated());
        UUID segunda = UUID.randomUUID();
        Map<String, Object> outra = pedido(segunda, v);
        outra.put("documento", "ci 5.555");
        postar(ROTA, dona(), outra).andExpect(status().isCreated());
        assertThat(contar("SELECT count(*) FROM corona.alertas_consignado WHERE tipo = 'DOCUMENTO_REPETIDO' AND registro_id = ?",
                segunda)).isEqualTo(1);
    }

    @Test
    void cedulaRepetidaEReconhecidaComOuSemPontos() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        Map<String, Object> primeira = pedido(UUID.randomUUID(), v);
        primeira.put("documento", "6.666.666");
        postar(ROTA, dona(), primeira).andExpect(status().isCreated());
        UUID segunda = UUID.randomUUID();
        Map<String, Object> outra = pedido(segunda, v);
        outra.put("documento", "6666666");
        postar(ROTA, dona(), outra).andExpect(status().isCreated());
        assertThat(contar("SELECT count(*) FROM corona.alertas_consignado WHERE tipo = 'DOCUMENTO_REPETIDO' AND registro_id = ?",
                segunda)).isEqualTo(1);
        // Documento só de pontuação não é "igual" a outro só de pontuação.
        for (int i = 0; i < 2; i++) {
            UUID semNumero = UUID.randomUUID();
            Map<String, Object> pedido = pedido(semNumero, v);
            pedido.put("documento", "---");
            postar(ROTA, dona(), pedido).andExpect(status().isCreated());
            assertThat(contar("SELECT count(*) FROM corona.alertas_consignado WHERE tipo = 'DOCUMENTO_REPETIDO' AND registro_id = ?",
                    semNumero)).isZero();
        }
    }

    @Test
    void aListaDeClientesDoRepresentanteTrazNomeEDocumento() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UsuarioDeTeste outro = usuarios.criarVendedor();
        UUID minha = registrar(v);
        registrar(outro);
        JsonNode lista = corpoDe(mvc.perform(get("/api/dona/consignado/representantes/" + v.vendedorId() + "/clientes").with(dona()))
                .andExpect(status().isOk()));
        assertThat(lista.size()).isEqualTo(1);
        assertThat(lista.get(0).get("id").asString()).isEqualTo(minha.toString());
        assertThat(lista.get(0).get("nome").asString()).isEqualTo("Rosa Benítez");
        assertThat(lista.get(0).get("documento").asString()).startsWith("CI ");
    }

    @Test
    void aDonaCorrigeOCadastroComAVersaoQueLeuENaoTrocaORepresentante() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = registrar(v);
        jdbc.update("UPDATE corona.clientes SET data_nascimento = DATE '1990-05-02' WHERE id = ?", id);
        Map<String, Object> m = alteracao(id);
        m.put("nome", "Rosa Benítez de López");
        m.put("enderecoNumero", "456");
        m.put("comissaoPercentual", "40");
        alterar(id, m).andExpect(status().isOk());

        assertThat(contar("SELECT count(*) FROM corona.clientes WHERE id = ? AND nome = 'Rosa Benítez de López' "
                + "AND endereco_numero = '456' AND comissao_percentual = 30 AND vendedor_responsavel_id = ? "
                + "AND data_nascimento = DATE '1990-05-02' AND foto_hash IS NOT NULL", id, v.vendedorId())).isEqualTo(1);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE registro_id = ? AND acao = 'CLIENTE_ALTERADO_PELA_DONA'", id))
                .isEqualTo(1);
        // A versão antiga já não vale: nada muda.
        m.put("nome", "Não pode");
        alterar(id, m).andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("CADASTRO_ALTERADO"));
        assertThat(cadastro(id).get("nome").asString()).isEqualTo("Rosa Benítez de López");
    }

    @Test
    void naCorrecaoValemOsMesmosObrigatorios() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = registrar(v);
        for (String campo : new String[] { "nome", "enderecoLogradouro", "enderecoNumero", "enderecoBairro", "enderecoCidade",
                "enderecoUf", "version" }) {
            Map<String, Object> m = alteracao(id);
            m.remove(campo);
            alterar(id, m).andExpect(status().isBadRequest());
        }
        Map<String, Object> m = alteracao(id);
        m.put("comissaoPercentual", "40.5");
        alterar(id, m).andExpect(status().isOk());
        Map<String, Object> dela = alteracao(id);
        dela.put("indicadoPorClienteId", id);
        alterar(id, dela).andExpect(status().isBadRequest());
    }

    @Test
    void clienteSemRepresentanteOuQueNaoExisteNaoSeCorrigePorAqui() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID semDono = UUID.fromString(corpoDe(postar("/api/dona/clientes", dona(), mapa("nome", "Sem representante"))
                .andExpect(status().isCreated())).get("id").asString());
        Map<String, Object> m = dados();
        m.put("version", cadastro(semDono).get("version").asInt());
        alterar(semDono, m).andExpect(status().isNotFound());
        Map<String, Object> n = dados();
        n.put("version", 1);
        alterar(UUID.randomUUID(), n).andExpect(status().isNotFound());
        mvc.perform(put(ROTA + "/" + semDono + "/fotos/cliente").with(dona()).contentType(MediaType.APPLICATION_OCTET_STREAM)
                .content(jpeg("x"))).andExpect(status().isNotFound());
        assertThat(v).isNotNull();
    }

    @Test
    void aDonaTrocaUmaFotoEORepresentanteRecebeONovoHash() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = registrar(v);
        byte[] nova = jpeg("documento mais legível");
        mvc.perform(put(ROTA + "/" + id + "/fotos/documento-frente").with(dona()).contentType(MediaType.APPLICATION_OCTET_STREAM)
                .content(nova)).andExpect(status().isNoContent());

        assertThat(jdbc.queryForObject("SELECT foto_documento_frente_hash FROM corona.clientes WHERE id = ?", String.class, id))
                .isEqualTo(sha(nova));
        // A foto antiga continua guardada (nada é apagado).
        assertThat(contar("SELECT count(*) FROM corona.fotos_de_cliente WHERE cliente_id = ?", id)).isEqualTo(4);
        assertThat(contar("SELECT count(*) FROM corona.auditoria WHERE registro_id = ? AND acao = 'FOTO_DO_CLIENTE_TROCADA_PELA_DONA'",
                id)).isEqualTo(1);
        byte[] volta = mvc.perform(get("/api/vendedor/clientes/" + id + "/fotos/documento-frente").with(como(v)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(volta).isEqualTo(nova);
        // O que não é imagem é recusado e a foto continua a mesma.
        mvc.perform(put(ROTA + "/" + id + "/fotos/documento-frente").with(dona()).contentType(MediaType.APPLICATION_OCTET_STREAM)
                .content("texto".getBytes(StandardCharsets.UTF_8))).andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT foto_documento_frente_hash FROM corona.clientes WHERE id = ?", String.class, id))
                .isEqualTo(sha(nova));
    }

    @Test
    void oRepresentanteNaoUsaAsRotasDaDona() throws Exception {
        UsuarioDeTeste v = usuarios.criarVendedor();
        UUID id = registrar(v);
        postar(ROTA, como(v), pedido(UUID.randomUUID(), v)).andExpect(status().isForbidden());
        mvc.perform(put(ROTA + "/" + id).with(como(v)).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(alteracao(id)))).andExpect(status().isForbidden());
        mvc.perform(put(ROTA + "/" + id + "/fotos/cliente").with(como(v)).contentType(MediaType.APPLICATION_OCTET_STREAM)
                .content(jpeg("x"))).andExpect(status().isForbidden());
        mvc.perform(get("/api/dona/consignado/representantes/" + v.vendedorId() + "/clientes").with(como(v)))
                .andExpect(status().isForbidden());
    }
}
