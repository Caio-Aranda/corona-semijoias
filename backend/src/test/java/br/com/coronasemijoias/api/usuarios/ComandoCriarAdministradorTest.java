package br.com.coronasemijoias.api.usuarios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste;
import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

/** Comando do servidor {@code criar-admin} (issue #323): conta de dono com senha temporária mostrada uma vez no terminal. */
@ExtendWith(OutputCaptureExtension.class)
class ComandoCriarAdministradorTest extends TesteDeIntegracao {

    private static final Pattern SENHA_NO_TERMINAL = Pattern.compile("Senha temporária: (\\S+)");

    @Autowired
    ComandoCriarAdministrador comando;

    @Autowired
    UsuariosDeTeste usuarios;

    @Autowired
    MockMvc mvc;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcTemplate jdbc;

    private record Resultado(int saida, String terminal) {
    }

    private Resultado executar(String login, String nome) {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        int saida = comando.executar(login, nome, new PrintStream(bytes, true, StandardCharsets.UTF_8));
        return new Resultado(saida, bytes.toString(StandardCharsets.UTF_8));
    }

    private static String loginNovo() {
        return "dono" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    @Test
    void criaOAdministradorMostraASenhaUmaVezENuncaNoLog(CapturedOutput saida) throws Exception {
        String login = loginNovo();
        Resultado resultado = executar("  " + login.toUpperCase() + " ", "  Caio Aranda ");

        assertThat(resultado.saida()).isEqualTo(ComandoCriarAdministrador.SAIDA_OK);
        Matcher achou = SENHA_NO_TERMINAL.matcher(resultado.terminal());
        assertThat(achou.find()).as(resultado.terminal()).isTrue();
        String senha = achou.group(1);
        assertThat(RegrasDaSenha.serve(senha)).isTrue();
        assertThat(resultado.terminal()).containsOnlyOnce(senha).contains("Anote esta senha agora")
                .contains("(horário de Brasília)");
        assertThat(saida.getAll()).doesNotContain(senha);

        Map<String, Object> linha = jdbc.queryForMap(
                "SELECT nome, perfil, ativo, vendedor_id, troca_de_senha_obrigatoria, senha_temporaria_vence_em, senha_hash "
                        + "FROM corona.usuarios WHERE login = ?", login);
        assertThat(linha.get("nome")).isEqualTo("Caio Aranda");
        assertThat(linha.get("perfil")).isEqualTo("ADMIN");
        assertThat(linha.get("ativo")).isEqualTo(true);
        assertThat(linha.get("vendedor_id")).isNull();
        assertThat(linha.get("troca_de_senha_obrigatoria")).isEqualTo(true);
        assertThat(linha.get("senha_temporaria_vence_em")).isNotNull();
        assertThat((String) linha.get("senha_hash")).doesNotContain(senha).startsWith("$2");

        // Entra no Corona Gestão com a senha temporária e a troca é obrigatória.
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("login", login, "senha", senha))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.trocaDeSenhaObrigatoria").value(true));
    }

    @Test
    void registraNaAuditoriaComoSistemaComando() {
        String login = loginNovo();
        executar(login, "Caio Aranda");
        UUID id = jdbc.queryForObject("SELECT id FROM corona.usuarios WHERE login = ?", UUID.class, login);
        List<Map<String, Object>> trilha = jdbc.queryForList(
                "SELECT acao, origem, ator_usuario_id, depois::text AS depois FROM corona.auditoria WHERE registro_id = ?", id);
        assertThat(trilha).hasSize(1);
        assertThat(trilha.get(0).get("acao")).isEqualTo("USUARIO_CRIADO");
        assertThat(trilha.get(0).get("origem")).isEqualTo("COMANDO");
        assertThat(trilha.get(0).get("ator_usuario_id")).isNull();
        assertThat((String) trilha.get(0).get("depois")).doesNotContain("$2");
    }

    @Test
    void recusaLoginRepetidoSemDiferenciarMaiusculas() {
        String login = loginNovo();
        assertThat(executar(login, "Primeiro").saida()).isEqualTo(ComandoCriarAdministrador.SAIDA_OK);
        Resultado repetido = executar(login.toUpperCase(), "Segundo");
        assertThat(repetido.saida()).isEqualTo(ComandoCriarAdministrador.SAIDA_RECUSADO);
        assertThat(repetido.terminal()).contains("já existe").doesNotContain("Senha temporária:");
        assertThat(jdbc.queryForObject("SELECT nome FROM corona.usuarios WHERE login = ?", String.class, login))
                .isEqualTo("Primeiro");
    }

    @Test
    void recusaLoginForaDoFormatoENomeVazio() {
        int antes = jdbc.queryForObject("SELECT count(*) FROM corona.usuarios", Integer.class);
        for (String ruim : new String[] {"ab", "com espaço", "joão", "x".repeat(41), ""}) {
            Resultado resultado = executar(ruim, "Caio");
            assertThat(resultado.saida()).as(ruim).isEqualTo(ComandoCriarAdministrador.SAIDA_RECUSADO);
            assertThat(resultado.terminal()).doesNotContain("Senha temporária:");
        }
        Resultado semNome = executar(loginNovo(), "   ");
        assertThat(semNome.saida()).isEqualTo(ComandoCriarAdministrador.SAIDA_RECUSADO);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.usuarios", Integer.class)).isEqualTo(antes);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.auditoria WHERE acao = 'USUARIO_CRIADO' AND origem = 'COMANDO' AND depois::text LIKE '%\"login\": \"ab\"%'",
                Integer.class)).isZero();
    }

    @Test
    void osArgumentosSaoLidosDoJeitoCerto() {
        assertThat(ComandoCriarAdministrador.ehEste(new String[] {"criar-admin", "--login=x"})).isTrue();
        assertThat(ComandoCriarAdministrador.ehEste(new String[] {"redefinir-senha-admin"})).isFalse();
        assertThat(ComandoCriarAdministrador.valorDoArgumento(new String[] {"criar-admin", "--login=a.b", "--nome=Caio Aranda"}, "--nome="))
                .isEqualTo("Caio Aranda");
        assertThat(ComandoCriarAdministrador.valorDoArgumento(new String[] {"criar-admin"}, "--nome=")).isNull();
    }
}
