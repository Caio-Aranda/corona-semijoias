package br.com.coronasemijoias.api.relatorios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Busca de telefone, WhatsApp e documento compara só os dígitos (a tela mostra "0981 123 456", gravado "0981123456"). */
class BuscaPorDigitosTest extends TesteDeIntegracao {

    @Autowired
    MockMvc mvc;

    @Autowired
    UsuariosDeTeste usuarios;

    @Autowired
    JsonMapper json;

    private static Map<String, Object> mapa(Object... pares) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i < pares.length; i += 2) {
            m.put((String) pares[i], pares[i + 1]);
        }
        return m;
    }

    private static String marca() {
        return "Zd" + UUID.randomUUID().toString().substring(0, 8).replaceAll("[0-9]", "x");
    }

    /** Sete dígitos que nenhum outro teste usa (o banco é compartilhado). */
    private static String digitos() {
        return String.valueOf(java.util.concurrent.ThreadLocalRandom.current().nextInt(1_000_000, 9_999_999));
    }

    private JsonNode ler(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private String criar(String caminho, Map<String, Object> corpo) throws Exception {
        MockHttpServletRequestBuilder pedido = post(caminho).with(usuarios.comoDona())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo));
        return ler(mvc.perform(pedido).andExpect(status().isCreated())).get("id").asString();
    }

    private String buscar(String caminho, String busca) throws Exception {
        return mvc.perform(get(caminho).param("busca", busca).param("tamanho", "100").with(usuarios.comoDona()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }

    private static String comEspacos(String d) {
        return "0981 " + d.substring(1, 4) + " " + d.substring(4);
    }

    @Test
    void clienteEhAchadoPeloTelefoneEPeloDocumentoComOuSemSeparadores() throws Exception {
        String fone = digitos();
        String zap = digitos();
        String cedula = digitos();
        String nome = marca();
        String id = criar("/api/dona/clientes", mapa("nome", nome, "telefone", "0981" + fone.substring(1),
                "whatsapp", "0982-" + zap.substring(1), "documentoTipo", "CI",
                "documento", cedula.substring(0, 1) + "." + cedula.substring(1, 4) + "." + cedula.substring(4)));
        String[] acha = {comEspacos(fone), "0982" + zap.substring(1), cedula,
                "(0981) " + fone.substring(1)};
        for (String rota : new String[] {"/api/dona/clientes", "/api/dona/relatorios/cadastros/clientes"}) {
            for (String busca : acha) {
                assertThat(buscar(rota, busca)).as(rota + " busca " + busca).contains(id);
            }
            // Com letra, ou sem nenhum número, a busca segue só pelo texto (e não traz todo mundo).
            assertThat(buscar(rota, "abc " + comEspacos(fone))).doesNotContain(id);
            assertThat(buscar(rota, ".-()")).doesNotContain(id);
        }
    }

    @Test
    void representanteEhAchadoPeloTelefoneEOCodigoContinuaSendoCodigo() throws Exception {
        String fone = digitos();
        String id = criar("/api/dona/vendedores", mapa("nome", marca(), "semLimite", true,
                "telefone1", comEspacos(fone), "whatsapp", "0983-" + fone.substring(1)));
        for (String rota : new String[] {"/api/dona/vendedores", "/api/dona/relatorios/cadastros/vendedores"}) {
            assertThat(buscar(rota, "0981" + fone.substring(1))).as(rota).contains(id);
            assertThat(buscar(rota, "0983" + fone.substring(1))).as(rota).contains(id);
            assertThat(buscar(rota, "abc 0981" + fone.substring(1))).as(rota).doesNotContain(id);
        }
        // Até 6 dígitos na lista é o código do representante: não procura no telefone.
        assertThat(buscar("/api/dona/vendedores", "81" + fone.substring(1, 4))).doesNotContain(id);
    }

    @Test
    void fornecedorEAniversarianteSaoAchadosPelosDigitosDoTelefone() throws Exception {
        String fone = digitos();
        String nome = marca();
        String fornecedor = criar("/api/dona/fornecedores",
                mapa("razaoSocial", nome, "telefone", comEspacos(fone)));
        assertThat(buscar("/api/dona/relatorios/cadastros/fornecedores", "0981" + fone.substring(1))).contains(fornecedor);
        String cliente = criar("/api/dona/clientes", mapa("nome", marca(), "telefone", comEspacos(fone),
                "dataNascimento", "1990-05-20"));
        assertThat(mvc.perform(get("/api/dona/relatorios/cadastros/aniversariantes").param("mes", "5")
                .param("busca", "0981" + fone.substring(1)).with(usuarios.comoDona()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).contains(cliente);
    }
}
