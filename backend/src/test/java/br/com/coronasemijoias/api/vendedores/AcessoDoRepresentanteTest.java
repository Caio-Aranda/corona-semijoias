package br.com.coronasemijoias.api.vendedores;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * O acesso ao Corona Vendas nasce junto com o cadastro do representante, quando ele tem telefone e documento
 * (issue #323, ESPECIFICACAO §11): mesma transação, senha temporária mostrada uma vez, login sugerido e editável.
 */
class AcessoDoRepresentanteTest extends TesteDeIntegracao {

    private static final String BASE = "/api/dona/vendedores";

    @Autowired
    MockMvc mvc;

    @Autowired
    UsuariosDeTeste usuarios;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcTemplate jdbc;

    private RequestPostProcessor dona() {
        return usuarios.comoDona();
    }

    /** Sobrenome único (letras e números): o login sugerido não esbarra no de outro teste. */
    private static String sobrenome() {
        return "sobre" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    /** Um CPF com os dígitos certos que nenhum outro teste usa (o CPF é único no cadastro). */
    private static String cpfValidoNovo() {
        java.util.Random sorteio = new java.util.Random();
        int[] d = new int[11];
        for (int i = 0; i < 9; i++) {
            d[i] = sorteio.nextInt(10);
        }
        for (int posicao = 9; posicao < 11; posicao++) {
            int soma = 0;
            for (int i = 0; i < posicao; i++) {
                soma += d[i] * (posicao + 1 - i);
            }
            int resto = (soma * 10) % 11;
            d[posicao] = resto == 10 ? 0 : resto;
        }
        StringBuilder cpf = new StringBuilder();
        for (int digito : d) {
            cpf.append(digito);
        }
        return cpf.toString();
    }

    private static Map<String, Object> pedido(String nome, Object... extras) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("nome", nome);
        corpo.put("semLimite", true);
        for (int i = 0; i < extras.length; i += 2) {
            corpo.put((String) extras[i], extras[i + 1]);
        }
        return corpo;
    }

    private ResultActions enviar(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder base,
            RequestPostProcessor quem, Object corpo) throws Exception {
        base.with(quem);
        if (corpo != null) {
            base.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo));
        }
        return mvc.perform(base);
    }

    private JsonNode ler(ResultActions resposta) throws Exception {
        return json.readTree(resposta.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    private JsonNode criar(Map<String, Object> corpo) throws Exception {
        return ler(enviar(post(BASE), dona(), corpo).andExpect(status().isCreated()));
    }

    private static boolean semAcesso(JsonNode resposta) {
        return resposta.get("acesso") == null || resposta.get("acesso").isNull();
    }

    private List<Map<String, Object>> usuariosDo(String vendedorId) {
        return jdbc.queryForList("SELECT * FROM corona.usuarios WHERE vendedor_id = ?", UUID.fromString(vendedorId));
    }

    private ResultActions entrar(String login, String senha) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(usuarios.corpoDoLogin(login, senha))));
    }

    // --- nasce com o cadastro ---

    @Test
    void comTelefoneEDocumentoOAcessoNasceNaMesmaHora() throws Exception {
        String sobrenome = sobrenome();
        JsonNode resposta = criar(pedido("Olga " + sobrenome + " Ríos", "telefone1", "0981 123 456", "rgIe", "1.234.567"));

        JsonNode acesso = resposta.get("acesso");
        assertThat(acesso).isNotNull();
        assertThat(acesso.get("login").asString()).isEqualTo("olga." + sobrenome);
        String senha = acesso.get("senhaTemporaria").asString();
        assertThat(senha).isNotBlank();
        Instant vence = Instant.parse(acesso.get("venceEm").asString());
        assertThat(Duration.between(Instant.now(), vence)).isBetween(Duration.ofDays(6), Duration.ofDays(8));

        // Um usuário VENDEDOR ligado ao representante, só com o hash e com troca obrigatória.
        List<Map<String, Object>> doVendedor = usuariosDo(resposta.get("id").asString());
        assertThat(doVendedor).hasSize(1);
        Map<String, Object> usuario = doVendedor.get(0);
        assertThat(usuario.get("perfil")).isEqualTo("VENDEDOR");
        assertThat(usuario.get("login")).isEqualTo("olga." + sobrenome);
        assertThat(usuario.get("ativo")).isEqualTo(true);
        assertThat(usuario.get("troca_de_senha_obrigatoria")).isEqualTo(true);
        assertThat((String) usuario.get("senha_hash")).doesNotContain(senha).startsWith("$2");

        // O login do Corona Vendas funciona com a senha temporária e pede a troca.
        entrar("olga." + sobrenome, senha).andExpect(status().isOk())
                .andExpect(jsonPath("$.trocaDeSenhaObrigatoria").value(true));
    }

    @Test
    void whatsappEcpfTambemServem() throws Exception {
        String sobrenome = sobrenome();
        JsonNode resposta = criar(pedido("Rosa " + sobrenome, "whatsapp", "+595 981 111 222", "cpfCnpj", cpfValidoNovo()));
        assertThat(semAcesso(resposta)).isFalse();
        assertThat(resposta.get("acesso").get("login").asString()).isEqualTo("rosa." + sobrenome);
    }

    @Test
    void semTelefoneOuSemDocumentoNaoNasceAcesso() throws Exception {
        JsonNode semTelefone = criar(pedido("Ana " + sobrenome(), "rgIe", "123456"));
        JsonNode semDocumento = criar(pedido("Eva " + sobrenome(), "telefone1", "0981 000 000"));
        JsonNode semNada = criar(pedido("Maletas listas " + sobrenome()));
        for (JsonNode resposta : List.of(semTelefone, semDocumento, semNada)) {
            assertThat(semAcesso(resposta)).isTrue();
            assertThat(usuariosDo(resposta.get("id").asString())).isEmpty();
        }
        // Telefone2 e e-mail não contam como telefone.
        JsonNode soTelefone2 = criar(pedido("Lia " + sobrenome(), "telefone2", "0981 222 333", "rgIe", "999"));
        assertThat(semAcesso(soTelefone2)).isTrue();
        // Texto só com espaços não conta.
        JsonNode embranco = criar(pedido("Zoe " + sobrenome(), "telefone1", "   ", "rgIe", "  "));
        assertThat(semAcesso(embranco)).isTrue();
    }

    @Test
    void completarDepoisCriaOAcessoUmaVezSo() throws Exception {
        String sobrenome = sobrenome();
        JsonNode criado = criar(pedido("Nora " + sobrenome, "rgIe", "555"));
        assertThat(semAcesso(criado)).isTrue();
        String id = criado.get("id").asString();

        Map<String, Object> completo = pedido("Nora " + sobrenome, "rgIe", "555", "telefone1", "0981 555 000");
        completo.put("version", criado.get("version").asInt());
        JsonNode editado = ler(enviar(put(BASE + "/" + id), dona(), completo).andExpect(status().isOk()));
        assertThat(editado.get("acesso").get("login").asString()).isEqualTo("nora." + sobrenome);
        assertThat(usuariosDo(id)).hasSize(1);

        // Salvar de novo não cria outro acesso nem mostra senha.
        completo.put("version", editado.get("version").asInt());
        JsonNode denovo = ler(enviar(put(BASE + "/" + id), dona(), completo).andExpect(status().isOk()));
        assertThat(semAcesso(denovo)).isTrue();
        assertThat(usuariosDo(id)).hasSize(1);
    }

    @Test
    void representanteQueJaTemUsuarioNaoGanhaOutro() throws Exception {
        JsonNode criado = criar(pedido("Teresa " + sobrenome()));
        String id = criado.get("id").asString();
        // Um acesso já existente, mesmo desativado, conta: no máximo um usuário por representante.
        usuarios.criar("VENDEDOR", UUID.fromString(id), false, "senha-qualquer-1",
                new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(4));

        Map<String, Object> completo = pedido("Teresa " + sobrenome(), "rgIe", "1", "telefone1", "1");
        completo.put("version", criado.get("version").asInt());
        JsonNode editado = ler(enviar(put(BASE + "/" + id), dona(), completo).andExpect(status().isOk()));
        assertThat(semAcesso(editado)).isTrue();
        assertThat(usuariosDo(id)).hasSize(1);
    }

    @Test
    void representanteInativoNaoGanhaAcesso() throws Exception {
        JsonNode criado = criar(pedido("Inês " + sobrenome()));
        String id = criado.get("id").asString();
        JsonNode inativo = ler(enviar(post(BASE + "/" + id + "/inativar"), dona(), null).andExpect(status().isOk()));

        Map<String, Object> completo = pedido("Inês " + sobrenome(), "rgIe", "1", "telefone1", "1");
        completo.put("version", inativo.get("version").asInt());
        JsonNode editado = ler(enviar(put(BASE + "/" + id), dona(), completo).andExpect(status().isOk()));
        assertThat(semAcesso(editado)).isTrue();
        assertThat(usuariosDo(id)).isEmpty();
    }

    // --- login ---

    @Test
    void loginRepetidoGanhaONumeroNoFim() throws Exception {
        String sobrenome = sobrenome();
        JsonNode primeira = criar(pedido("Olga " + sobrenome, "rgIe", "1", "telefone1", "1"));
        JsonNode segunda = criar(pedido("Olga " + sobrenome, "rgIe", "2", "telefone1", "2"));
        JsonNode terceira = criar(pedido("OLGA " + sobrenome.toUpperCase(), "rgIe", "3", "telefone1", "3"));
        assertThat(primeira.get("acesso").get("login").asString()).isEqualTo("olga." + sobrenome);
        assertThat(segunda.get("acesso").get("login").asString()).isEqualTo("olga." + sobrenome + "2");
        assertThat(terceira.get("acesso").get("login").asString()).isEqualTo("olga." + sobrenome + "3");
    }

    @Test
    void loginComAcentoEhNormalizado() throws Exception {
        JsonNode resposta = criar(pedido("Ángela Muñoz", "rgIe", "1", "telefone1", "1"));
        assertThat(resposta.get("acesso").get("login").asString()).matches("angela\\.munoz[0-9]*");
    }

    @Test
    void asugestaoDaTelaEhAMesmaDoServidor() throws Exception {
        String sobrenome = sobrenome();
        enviar(get(BASE + "/login-sugerido").param("nome", "Olga " + sobrenome + " Ríos"), dona(), null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.login").value("olga." + sobrenome));
        criar(pedido("Olga " + sobrenome, "rgIe", "1", "telefone1", "1"));
        enviar(get(BASE + "/login-sugerido").param("nome", "Olga " + sobrenome), dona(), null)
                .andExpect(jsonPath("$.login").value("olga." + sobrenome + "2"));
        // Nome curto demais para formar um login: o servidor ainda sugere algo válido.
        enviar(get(BASE + "/login-sugerido").param("nome", "Jo"), dona(), null)
                .andExpect(jsonPath("$.login").value(org.hamcrest.Matchers.startsWith("representante")));
    }

    @Test
    void oLoginEditadoPelaDonaValeEEhNormalizado() throws Exception {
        String sobrenome = sobrenome();
        String escolhido = "olguita" + sobrenome;
        JsonNode resposta = criar(pedido("Olga " + sobrenome, "rgIe", "1", "telefone1", "1",
                "loginDoAcesso", "  " + escolhido.toUpperCase() + " "));
        assertThat(resposta.get("acesso").get("login").asString()).isEqualTo(escolhido);
    }

    @Test
    void loginEditadoRepetidoOuForaDoFormatoRecusaETudoVoltaAtras() throws Exception {
        String existente = "existente" + sobrenome();
        criar(pedido("Primeira " + sobrenome(), "rgIe", "1", "telefone1", "1", "loginDoAcesso", existente));

        String nome = "Repetida " + sobrenome();
        enviar(post(BASE), dona(), pedido(nome, "rgIe", "1", "telefone1", "1", "loginDoAcesso", existente.toUpperCase()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.codigo").value("LOGIN_JA_USADO"));
        enviar(post(BASE), dona(), pedido(nome, "rgIe", "1", "telefone1", "1", "loginDoAcesso", "com espaço"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.codigo").value("LOGIN_FORA_DO_FORMATO"));
        // O representante também não foi salvo: é uma transação só.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.vendedores WHERE nome = ?", Integer.class, nome))
                .isZero();
    }

    // --- senha ---

    @Test
    void asenhaNuncaApareceNumaSegundaLeitura() throws Exception {
        JsonNode criado = criar(pedido("Dora " + sobrenome(), "rgIe", "1", "telefone1", "1"));
        String id = criado.get("id").asString();
        String senha = criado.get("acesso").get("senhaTemporaria").asString();
        String ficha = enviar(get(BASE + "/" + id), dona(), null).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString(StandardCharsets.UTF_8);
        String acesso = enviar(get(BASE + "/" + id + "/acesso"), dona(), null).andExpect(status().isOk()).andReturn()
                .getResponse().getContentAsString(StandardCharsets.UTF_8);
        String lista = enviar(get(BASE), dona(), null).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(ficha).doesNotContain(senha).doesNotContain("senhaTemporaria\"");
        assertThat(acesso).doesNotContain(senha).doesNotContain("senhaTemporaria\"").doesNotContain("$2");
        assertThat(lista).doesNotContain(senha);
        // Nem na auditoria.
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.auditoria WHERE registro_id = ? AND (depois::text LIKE ? OR antes::text LIKE ?)",
                Integer.class, UUID.fromString(usuariosDo(id).get(0).get("id").toString()), "%" + senha + "%",
                "%" + senha + "%")).isZero();
    }

    @Test
    void aFichaMostraOAcessoESemAcessoDizQueNaoExiste() throws Exception {
        JsonNode com = criar(pedido("Clara " + sobrenome(), "rgIe", "1", "telefone1", "1"));
        enviar(get(BASE + "/" + com.get("id").asString() + "/acesso"), dona(), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(true))
                .andExpect(jsonPath("$.login").value(com.get("acesso").get("login").asString()))
                .andExpect(jsonPath("$.ativo").value(true))
                .andExpect(jsonPath("$.trocaDeSenhaObrigatoria").value(true))
                .andExpect(jsonPath("$.senhaTemporariaVenceEm").isNotEmpty())
                .andExpect(jsonPath("$.usuarioId").isNotEmpty());
        JsonNode sem = criar(pedido("Dina " + sobrenome()));
        enviar(get(BASE + "/" + sem.get("id").asString() + "/acesso"), dona(), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.existe").value(false));
        enviar(get(BASE + "/" + UUID.randomUUID() + "/acesso"), dona(), null).andExpect(status().isNotFound());
    }

    @Test
    void novaSenhaTemporariaFuncionaEAAntigaNao() throws Exception {
        JsonNode criado = criar(pedido("Elsa " + sobrenome(), "rgIe", "1", "telefone1", "1"));
        String login = criado.get("acesso").get("login").asString();
        String antiga = criado.get("acesso").get("senhaTemporaria").asString();
        String usuarioId = ler(enviar(get(BASE + "/" + criado.get("id").asString() + "/acesso"), dona(), null))
                .get("usuarioId").asString();

        JsonNode nova = ler(enviar(post("/api/dona/usuarios/" + usuarioId + "/redefinir-senha"), dona(), null)
                .andExpect(status().isOk()));
        String senhaNova = nova.get("senhaTemporaria").asString();
        assertThat(senhaNova).isNotEqualTo(antiga);

        entrar(login, antiga).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.codigo").value("LOGIN_INVALIDO"));
        entrar(login, senhaNova).andExpect(status().isOk()).andExpect(jsonPath("$.trocaDeSenhaObrigatoria").value(true));
    }

    // --- permissão e auditoria ---

    @Test
    void soAdminVeOAcessoESugereLogin() throws Exception {
        RequestPostProcessor vendedor = usuarios.comoVendedor();
        enviar(get(BASE + "/" + UUID.randomUUID() + "/acesso"), vendedor, null).andExpect(status().isForbidden());
        enviar(get(BASE + "/login-sugerido").param("nome", "Ana Silva"), vendedor, null)
                .andExpect(status().isForbidden());
        enviar(post(BASE), vendedor, pedido("Ana", "rgIe", "1", "telefone1", "1")).andExpect(status().isForbidden());
    }

    @Test
    void acriacaoDoAcessoVaiParaAAuditoriaComADonaComoAutora() throws Exception {
        JsonNode criado = criar(pedido("Flora " + sobrenome(), "rgIe", "1", "telefone1", "1"));
        UUID usuarioId = UUID.fromString(usuariosDo(criado.get("id").asString()).get(0).get("id").toString());
        List<Map<String, Object>> trilha = jdbc.queryForList(
                "SELECT acao, ator_usuario_id, origem FROM corona.auditoria WHERE registro_id = ?", usuarioId);
        assertThat(trilha).hasSize(1);
        assertThat(trilha.get(0).get("acao")).isEqualTo("USUARIO_CRIADO");
        assertThat(trilha.get(0).get("origem")).isEqualTo("API");
        assertThat(trilha.get(0).get("ator_usuario_id")).isEqualTo(usuarios.dona().id());
    }
}
