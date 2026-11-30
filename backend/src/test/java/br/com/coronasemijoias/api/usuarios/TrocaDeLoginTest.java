package br.com.coronasemijoias.api.usuarios;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.coronasemijoias.api.testes.IpsDeTeste;
import br.com.coronasemijoias.api.testes.TesteDeIntegracao;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste;
import br.com.coronasemijoias.api.testes.UsuariosDeTeste.UsuarioDeTeste;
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
import tools.jackson.databind.json.JsonMapper;

/** A dona troca o login de um usuário (issue #322): só ADMIN, login normalizado e único, senha e sessões intactas. */
class TrocaDeLoginTest extends TesteDeIntegracao {

    @Autowired
    MockMvc mvc;

    @Autowired
    UsuariosDeTeste usuarios;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcTemplate jdbc;

    private static String loginNovo() {
        return "novo" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    private int versao(UsuarioDeTeste usuario) {
        return jdbc.queryForObject("SELECT version FROM corona.usuarios WHERE id = ?", Integer.class, usuario.id());
    }

    private ResultActions trocar(UsuarioDeTeste usuario, Object login, Object version, RequestPostProcessor quem)
            throws Exception {
        Map<String, Object> corpo = new java.util.LinkedHashMap<>();
        corpo.put("login", login);
        corpo.put("version", version);
        return mvc.perform(put("/api/dona/usuarios/" + usuario.id() + "/login").with(quem)
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(corpo)));
    }

    private ResultActions entrar(String login, String senha) throws Exception {
        return mvc.perform(post("/api/auth/login").with(IpsDeTeste.de(IpsDeTeste.aleatorio()))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(usuarios.corpoDoLogin(login, senha))));
    }

    @Test
    void caminhoFelizEntraComOLoginNovoENaoComOAntigo() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        String novo = loginNovo();
        trocar(vendedor, novo, versao(vendedor), usuarios.comoDona()).andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value(novo)).andExpect(jsonPath("$.id").value(vendedor.id().toString()));

        // O Corona Vendas: o login do servidor vale; o antigo vira "senha errada".
        entrar(novo, vendedor.senha()).andExpect(status().isOk());
        entrar(vendedor.login(), vendedor.senha()).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("LOGIN_INVALIDO"));
    }

    @Test
    void oLoginNovoEhNormalizado() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        String novo = loginNovo();
        trocar(vendedor, "  " + novo.toUpperCase() + " ", versao(vendedor), usuarios.comoDona()).andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value(novo));
    }

    @Test
    void loginDeOutroUsuarioRecebe409ComOuSemMaiusculaOuEspaco() throws Exception {
        UsuarioDeTeste a = usuarios.criarVendedor();
        UsuarioDeTeste b = usuarios.criarVendedor();
        for (String igual : new String[] {b.login(), b.login().toUpperCase(), " " + b.login() + " "}) {
            trocar(a, igual, versao(a), usuarios.comoDona()).andExpect(status().isConflict())
                    .andExpect(jsonPath("$.codigo").value("LOGIN_JA_USADO"));
        }
        assertThat(jdbc.queryForObject("SELECT login FROM corona.usuarios WHERE id = ?", String.class, a.id()))
                .isEqualTo(a.login());
    }

    @Test
    void formatoInvalidoRecebe400() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        for (String ruim : new String[] {"ab", "com espaço", "joão", "x".repeat(41), "maria_silva", ".maria", ""}) {
            trocar(vendedor, ruim, versao(vendedor), usuarios.comoDona()).andExpect(status().isBadRequest());
        }
        trocar(vendedor, null, versao(vendedor), usuarios.comoDona()).andExpect(status().isBadRequest());
        trocar(vendedor, "maria!", versao(vendedor), usuarios.comoDona()).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("LOGIN_FORA_DO_FORMATO"));
    }

    @Test
    void versaoVelhaRecebe409() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        int lida = versao(vendedor);
        trocar(vendedor, loginNovo(), lida, usuarios.comoDona()).andExpect(status().isOk());
        trocar(vendedor, loginNovo(), lida, usuarios.comoDona()).andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CADASTRO_ALTERADO"));
        trocar(vendedor, loginNovo(), null, usuarios.comoDona()).andExpect(status().isBadRequest());
    }

    @Test
    void soAdminTroca() throws Exception {
        UsuarioDeTeste alvo = usuarios.criarVendedor();
        trocar(alvo, loginNovo(), versao(alvo), usuarios.comoVendedor()).andExpect(status().isForbidden());
        mvc.perform(put("/api/dona/usuarios/" + alvo.id() + "/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"login\":\"qualquer.um\",\"version\":0}")).andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForObject("SELECT login FROM corona.usuarios WHERE id = ?", String.class, alvo.id()))
                .isEqualTo(alvo.login());
    }

    @Test
    void usuarioQueNaoExisteRecebe404() throws Exception {
        mvc.perform(put("/api/dona/usuarios/" + UUID.randomUUID() + "/login").with(usuarios.comoDona())
                .contentType(MediaType.APPLICATION_JSON).content("{\"login\":\"qualquer.um\",\"version\":0}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void aDonaTrocaOProprioLoginESuaSessaoContinuaValendo() throws Exception {
        UsuarioDeTeste dona = usuarios.criarDona();
        String token = usuarios.token(dona);
        String novo = loginNovo();
        trocar(dona, novo, versao(dona), UsuariosDeTeste.comToken(token)).andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value(novo));

        // O mesmo token continua entrando e já mostra o login novo.
        mvc.perform(get("/api/auth/eu").with(UsuariosDeTeste.comToken(token))).andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value(novo));
        entrar(novo, dona.senha()).andExpect(status().isOk());
        entrar(dona.login(), dona.senha()).andExpect(status().isUnauthorized());
    }

    @Test
    void aSenhaENasSessoesAbertasNaoMudam() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        String token = usuarios.token(vendedor);
        String hashAntes = usuarios.senhaHash(vendedor);
        Object credencialAntes = jdbc.queryForObject("SELECT credencial_alterada_em FROM corona.usuarios WHERE id = ?",
                Object.class, vendedor.id());

        trocar(vendedor, loginNovo(), versao(vendedor), usuarios.comoDona()).andExpect(status().isOk());

        assertThat(usuarios.senhaHash(vendedor)).isEqualTo(hashAntes);
        assertThat(jdbc.queryForObject("SELECT credencial_alterada_em FROM corona.usuarios WHERE id = ?", Object.class,
                vendedor.id())).isEqualTo(credencialAntes);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.sessoes WHERE usuario_id = ? AND revogada_em IS NOT NULL",
                Integer.class, vendedor.id())).isZero();
        mvc.perform(get("/api/auth/eu").with(UsuariosDeTeste.comToken(token))).andExpect(status().isOk());
    }

    @Test
    void registraNaAuditoriaOLoginAntigoEONovo() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        String novo = loginNovo();
        trocar(vendedor, novo, versao(vendedor), usuarios.comoDona()).andExpect(status().isOk());
        List<Map<String, Object>> trilha = jdbc.queryForList(
                "SELECT acao, origem, ator_usuario_id, antes::text AS antes, depois::text AS depois "
                        + "FROM corona.auditoria WHERE registro_id = ?", vendedor.id());
        assertThat(trilha).hasSize(1);
        assertThat(trilha.get(0).get("acao")).isEqualTo("USUARIO_LOGIN_TROCADO");
        assertThat(trilha.get(0).get("origem")).isEqualTo("API");
        assertThat(trilha.get(0).get("ator_usuario_id")).isEqualTo(usuarios.dona().id());
        assertThat((String) trilha.get(0).get("antes")).contains(vendedor.login());
        assertThat((String) trilha.get(0).get("depois")).contains(novo).doesNotContain("$2");
    }

    @Test
    void trocaParaOMesmoLoginNaoMudaNadaENaoAudita() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        trocar(vendedor, vendedor.login().toUpperCase(), versao(vendedor), usuarios.comoDona()).andExpect(status().isOk())
                .andExpect(jsonPath("$.login").value(vendedor.login()));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.auditoria WHERE registro_id = ?", Integer.class,
                vendedor.id())).isZero();
    }

    @Test
    void oBloqueioPorTentativasEOHistoricoSeguemFuncionando() throws Exception {
        UsuarioDeTeste vendedor = usuarios.criarVendedor();
        String ip = IpsDeTeste.aleatorio();
        String novo = loginNovo();
        // Erros no login antigo antes da troca ficam no histórico e não trancam o login novo.
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").with(IpsDeTeste.de(ip)).contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(usuarios.corpoDoLogin(vendedor.login(), "senha-errada-1"))))
                    .andExpect(status().isUnauthorized());
        }
        trocar(vendedor, novo, versao(vendedor), usuarios.comoDona()).andExpect(status().isOk());
        mvc.perform(post("/api/auth/login").with(IpsDeTeste.de(ip)).contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(usuarios.corpoDoLogin(novo, vendedor.senha()))))
                .andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM corona.tentativas_login WHERE login = ?", Integer.class,
                vendedor.login())).isEqualTo(5);
    }
}
