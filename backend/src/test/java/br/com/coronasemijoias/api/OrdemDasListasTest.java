package br.com.coronasemijoias.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Ordem das listas (pedido de 01/12/2026): quem tem código vem do menor para o maior, em ordem numérica; quem não tem
 * vem do último cadastrado para o primeiro.
 */
class OrdemDasListasTest extends TesteDeIntegracao {

    @Autowired
    MockMvc mvc;

    @Autowired
    UsuariosDeTeste usuarios;

    @Autowired
    JsonMapper json;

    private final String marca = "Ordem" + UUID.randomUUID().toString().substring(0, 8);

    private static Map<String, Object> mapa(Object... pares) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        for (int i = 0; i < pares.length; i += 2) {
            corpo.put((String) pares[i], pares[i + 1]);
        }
        return corpo;
    }

    private JsonNode ler(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private JsonNode enviar(MockHttpServletRequestBuilder pedido, Object corpo) throws Exception {
        ResultActions r = mvc.perform(pedido.with(usuarios.comoDona()).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(corpo)));
        var resposta = r.andReturn().getResponse();
        assertThat(resposta.getStatus()).as(resposta.getContentAsString(StandardCharsets.UTF_8)).isBetween(200, 299);
        return ler(r);
    }

    private JsonNode criar(String caminho, Map<String, Object> corpo) throws Exception {
        return enviar(post(caminho), corpo);
    }

    private JsonNode listar(String caminho, String... parametros) throws Exception {
        MockHttpServletRequestBuilder pedido = get(caminho).with(usuarios.comoDona());
        for (int i = 0; i < parametros.length; i += 2) {
            pedido.param(parametros[i], parametros[i + 1]);
        }
        return ler(mvc.perform(pedido));
    }

    private static List<String> campo(JsonNode itens, String nome) {
        List<String> valores = new ArrayList<>();
        itens.forEach(i -> valores.add(i.get(nome).asString()));
        return valores;
    }

    /** Cria "Ana", depois "Carla", depois "Bia": nem a ordem alfabética nem a de criação passam por acaso. */
    private void ultimoCadastradoVemPrimeiro(String caminho, String campoDoNome, Object... extras) throws Exception {
        for (String nome : List.of("Ana", "Carla", "Bia")) {
            Map<String, Object> corpo = mapa(campoDoNome, nome + " " + marca);
            corpo.putAll(mapa(extras));
            criar(caminho, corpo);
        }
        assertThat(campo(listar(caminho, "busca", marca).get("itens"), campoDoNome))
                .as(caminho).containsExactly("Bia " + marca, "Carla " + marca, "Ana " + marca);
    }

    @Test
    void cadastrosSemCodigoVemDoUltimoCadastradoParaOPrimeiro() throws Exception {
        ultimoCadastradoVemPrimeiro("/api/dona/clientes", "nome");
        ultimoCadastradoVemPrimeiro("/api/dona/fornecedores", "razaoSocial");
        ultimoCadastradoVemPrimeiro("/api/dona/categorias", "nome");
        ultimoCadastradoVemPrimeiro("/api/dona/pracas", "nome");
    }

    @Test
    void relatoriosDeCadastroSeguemAMesmaRegra() throws Exception {
        for (String nome : List.of("Carla", "Ana")) {
            criar("/api/dona/vendedores", mapa("nome", nome + " " + marca, "semLimite", true));
        }
        for (String nome : List.of("Ana", "Carla", "Bia")) {
            criar("/api/dona/clientes", mapa("nome", nome + " " + marca));
            criar("/api/dona/fornecedores", mapa("razaoSocial", nome + " " + marca));
        }
        String base = "/api/dona/relatorios/cadastros/";
        assertThat(campo(listar(base + "vendedores", "busca", marca).get("itens"), "nome"))
                .containsExactly("Carla " + marca, "Ana " + marca);
        assertThat(campo(listar(base + "clientes", "busca", marca).get("itens"), "nome"))
                .containsExactly("Bia " + marca, "Carla " + marca, "Ana " + marca);
        assertThat(campo(listar(base + "fornecedores", "busca", marca).get("itens"), "razaoSocial"))
                .containsExactly("Bia " + marca, "Carla " + marca, "Ana " + marca);
    }

    @Test
    void usuariosVemDoUltimoCriadoParaOPrimeiro() throws Exception {
        for (String nome : List.of("Ana", "Carla", "Bia")) {
            criar("/api/dona/usuarios", mapa("nome", nome + " " + marca, "perfil", "ADMIN",
                    "login", nome.toLowerCase() + "." + marca.toLowerCase()));
        }
        assertThat(campo(listar("/api/dona/usuarios", "busca", marca).get("itens"), "nome"))
                .containsExactly("Bia " + marca, "Carla " + marca, "Ana " + marca);
    }

    @Test
    void restricoesVemPeloCodigoEmOrdemNumerica() throws Exception {
        for (String sufixo : List.of("-10", "-9", "-2")) {
            criar("/api/dona/restricoes", mapa("codigo", marca + sufixo, "descricao", "Atraso", "bloqueiaRemessa", false));
        }
        assertThat(campo(listar("/api/dona/restricoes", "busca", marca).get("itens"), "codigo"))
                .containsExactly(marca + "-2", marca + "-9", marca + "-10");
    }

    private UUID categoria() throws Exception {
        return UUID.fromString(criar("/api/dona/categorias", mapa("nome", "Cat " + marca)).get("id").asString());
    }

    private void peca(UUID categoria, String nome, String codigo) throws Exception {
        criar("/api/dona/produtos", mapa("nome", nome + " " + marca, "categoriaId", categoria, "precoVenda", "70.00",
                "precoCusto", "10.00", "estoqueMinimo", 0,
                "codigos", List.of(mapa("codigo", codigo, "tipo", "LOJA", "principal", true))));
    }

    @Test
    void pecasVemPeloCodigoPrincipalEmOrdemNumericaNaListaENoRelatorio() throws Exception {
        UUID categoria = categoria();
        peca(categoria, "Argola", marca + "-10");
        peca(categoria, "Brinco", marca + "-9");
        peca(categoria, "Colar", marca + "-2");

        List<String> esperado = List.of("Colar " + marca, "Brinco " + marca, "Argola " + marca);
        assertThat(campo(listar("/api/dona/produtos", "busca", marca).get("itens"), "nome")).isEqualTo(esperado);
        assertThat(campo(listar("/api/dona/relatorios/cadastros/produtos", "busca", marca).get("itens"), "nome"))
                .isEqualTo(esperado);
        assertThat(campo(listar("/api/dona/produtos/sem-foto", "busca", marca).get("itens"), "nome"))
                .isEqualTo(esperado);
        String contagem = UUID.randomUUID().toString();
        criar("/api/dona/inventarios", mapa("id", contagem, "escopo", "CATEGORIA", "escopoId", categoria));
        assertThat(listar("/api/dona/inventarios/" + contagem + "/itens").get("itens"))
                .extracting(i -> i.get("produto").get("nome").asString()).containsExactlyElementsOf(esperado);
        // A paginação segue a mesma ordem.
        assertThat(campo(listar("/api/dona/produtos", "busca", marca, "tamanho", "2", "pagina", "1").get("itens"), "nome"))
                .containsExactly("Argola " + marca);
    }

    @Test
    void maletasVemPeloCodigoDoMenorParaOMaior() throws Exception {
        String vendedor = criar("/api/dona/vendedores", mapa("nome", "Rep " + marca, "semLimite", true))
                .get("id").asString();
        int numero = ThreadLocalRandom.current().nextInt(60_000, 99_000);
        LocalDate inicio = LocalDate.of(2400, 1, 1).plusDays(numero - 60_000L);
        String semana = criar("/api/dona/semanas", mapa("numero", numero, "inicio", inicio.toString(),
                "fim", inicio.plusDays(6).toString())).get("id").asString();
        List<String> codigos = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            codigos.add(criar("/api/dona/remessas", mapa("id", UUID.randomUUID(), "vendedorId", vendedor,
                    "semanaId", semana, "tipo", "NOVA")).get("codigo").asString());
        }
        assertThat(campo(listar("/api/dona/remessas", "vendedorId", vendedor).get("itens"), "codigo"))
                .isEqualTo(codigos);
    }

    @Test
    void referenciasDoRepresentanteVemDaMaisNovaParaAMaisAntiga() throws Exception {
        String vendedor = criar("/api/dona/vendedores", mapa("nome", "Rep " + marca, "semLimite", true))
                .get("id").asString();
        String caminho = "/api/dona/vendedores/" + vendedor + "/referencias";
        for (String nome : List.of("Ana", "Carla", "Bia")) {
            criar(caminho, mapa("nome", nome, "parentesco", "Vizinha", "telefone", "67 3000-4444"));
        }
        assertThat(campo(listar(caminho), "nome")).containsExactly("Bia", "Carla", "Ana");
    }
}
