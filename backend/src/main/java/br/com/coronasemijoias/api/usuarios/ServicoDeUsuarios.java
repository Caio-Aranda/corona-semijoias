package br.com.coronasemijoias.api.usuarios;

import br.com.coronasemijoias.api.acessos.ControleDeTentativas;
import br.com.coronasemijoias.api.auditoria.ServicoDeAuditoria;
import br.com.coronasemijoias.api.auditoria.ServicoDeAuditoria.Ator;
import br.com.coronasemijoias.api.comum.erros.CampoInvalido;
import br.com.coronasemijoias.api.sessoes.MotivoDaRevogacao;
import br.com.coronasemijoias.api.sessoes.ServicoDeSessoes;
import br.com.coronasemijoias.api.comum.erros.CodigoErro;
import br.com.coronasemijoias.api.comum.erros.ErroDaApi;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Criação de usuários e redefinição de senha (ADR-0004, itens 6 e 8). A senha temporária é gerada
 * aqui, gravada só como hash BCrypt e devolvida UMA vez a quem chamou: nunca vai para log. A
 * redefinição grava a hora da troca de credencial, que invalida os tokens anteriores.
 */
@Service
public class ServicoDeUsuarios {

    private static final Logger LOG = LoggerFactory.getLogger(ServicoDeUsuarios.class);

    static final String PERFIL_ADMIN = "ADMIN";
    static final String PERFIL_VENDEDOR = "VENDEDOR";

    /** Tamanho máximo do nome do usuário (o mesmo limite do cadastro de usuário). */
    static final int TAMANHO_DO_NOME = 120;

    /** Um usuário e a senha temporária que acabou de ganhar (a única vez em que ela existe em texto). */
    public record UsuarioComSenhaTemporaria(Usuario usuario, String senhaTemporaria, Instant venceEm) {

        @Override
        public String toString() {
            return "UsuarioComSenhaTemporaria[usuario=" + usuario + ", senhaTemporaria=(oculta), venceEm=" + venceEm + "]";
        }
    }

    /** Recusa do comando do servidor: a mensagem já está em português, para o terminal. */
    public static class RecusaDoComando extends RuntimeException {

        private static final long serialVersionUID = 1L;

        RecusaDoComando(String mensagem) {
            super(mensagem);
        }
    }

    private final UsuarioRepositorio usuarios;
    private final ConferenciaDeSenha conferencia;
    private final GeradorDeSenhaTemporaria gerador;
    private final PropriedadesDaSenhaTemporaria propriedades;
    private final Clock relogio;
    private final JdbcTemplate jdbc;
    private final ServicoDeSessoes sessoes;
    private final ControleDeTentativas tentativas;
    private final ServicoDeAuditoria auditoria;

    public ServicoDeUsuarios(UsuarioRepositorio usuarios, ConferenciaDeSenha conferencia,
            GeradorDeSenhaTemporaria gerador, PropriedadesDaSenhaTemporaria propriedades, Clock relogio,
            JdbcTemplate jdbc, ServicoDeSessoes sessoes, ControleDeTentativas tentativas,
            ServicoDeAuditoria auditoria) {
        this.usuarios = usuarios;
        this.conferencia = conferencia;
        this.gerador = gerador;
        this.propriedades = propriedades;
        this.relogio = relogio;
        this.jdbc = jdbc;
        this.sessoes = sessoes;
        this.tentativas = tentativas;
        this.auditoria = auditoria;
    }

    @Transactional
    public UsuarioComSenhaTemporaria criar(String nome, String loginDigitado, String perfil, UUID vendedorId,
            UUID quemCriou) {
        return criar(nome, loginDigitado, perfil, vendedorId, Ator.usuario(quemCriou));
    }

    private UsuarioComSenhaTemporaria criar(String nome, String loginDigitado, String perfil, UUID vendedorId,
            Ator ator) {
        String login = Logins.normalizar(loginDigitado);
        if (!Logins.temFormatoParaCriar(login)) {
            throw new ErroDaApi(HttpStatus.BAD_REQUEST, CodigoErro.LOGIN_FORA_DO_FORMATO);
        }
        if (!perfilExiste(perfil)) {
            throw dadosInvalidos("perfil");
        }
        if (PERFIL_ADMIN.equals(perfil) && vendedorId != null) {
            throw dadosInvalidos("vendedorId");
        }
        if (usuarios.findByLogin(login).isPresent()) {
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.LOGIN_JA_USADO);
        }
        conferirVendedor(perfil, vendedorId);
        String senha = gerador.gerar();
        Instant venceEm = venceEm(agora());
        Usuario usuario = Usuario.novoComSenhaTemporaria(
                nome.strip(), login, conferencia.gerarHash(senha), perfil, vendedorId, venceEm);
        try {
            usuarios.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException e) {
            // Dois pedidos com o mesmo login ao mesmo tempo: o banco (login único) decide.
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.LOGIN_JA_USADO);
        }
        auditoria.registrar(ator, "USUARIO_CRIADO", "usuarios", usuario.getId(),
                null, instantaneo(usuario));
        LOG.info("Usuário criado com senha temporária: login {}, perfil {}, vence em {}", login, perfil, venceEm);
        return new UsuarioComSenhaTemporaria(usuario, senha, venceEm);
    }

    /**
     * Acesso ao Corona Vendas que nasce com o cadastro do representante (issue #323): usuário VENDEDOR ligado a ele,
     * na transação de quem chamou. Sem {@code loginDigitado}, usa o login sugerido pelo nome (com número se já
     * existir); com ele, vale o que a dona escreveu e, se já for de outra pessoa, recusa com 409.
     */
    @Transactional
    public UsuarioComSenhaTemporaria criarAcessoDoRepresentante(UUID vendedorId, String nomeDoRepresentante,
            String loginDigitado, UUID quemCriou) {
        String login = loginDigitado == null || loginDigitado.isBlank()
                ? sugerirLoginLivre(nomeDoRepresentante) : loginDigitado;
        String nome = nomeDoRepresentante.strip();
        if (nome.length() > TAMANHO_DO_NOME) {
            nome = nome.substring(0, TAMANHO_DO_NOME).strip();
        }
        return criar(nome, login, PERFIL_VENDEDOR, vendedorId, Ator.usuario(quemCriou));
    }

    /** Se o representante já tem um usuário (ativo ou não): no máximo um por representante. */
    @Transactional(readOnly = true)
    public boolean representanteTemAcesso(UUID vendedorId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM corona.usuarios WHERE vendedor_id = ?)", Boolean.class, vendedorId));
    }

    /** O usuário do representante, se houver. */
    @Transactional(readOnly = true)
    public java.util.Optional<Usuario> acessoDoRepresentante(UUID vendedorId) {
        return usuarios.findFirstByVendedorIdOrderByCreatedAt(vendedorId);
    }

    /**
     * Login sugerido para um nome que ainda não está em uso: {@code primeiro.sobrenome} e, se já existir,
     * {@code primeiro.sobrenome2}, {@code 3}... Nome que não dá login parte de "representante".
     */
    @Transactional(readOnly = true)
    public String sugerirLoginLivre(String nome) {
        String base = Logins.sugerir(nome);
        if (base.isEmpty()) {
            base = "representante";
        }
        String candidato = base;
        for (int numero = 2; usuarios.findByLogin(candidato).isPresent(); numero++) {
            String sufixo = Integer.toString(numero);
            int cabe = Math.min(base.length(), 40 - sufixo.length());
            String inicio = base.substring(0, cabe);
            while (inicio.endsWith(".")) {
                inicio = inicio.substring(0, inicio.length() - 1);
            }
            candidato = inicio + sufixo;
        }
        return candidato;
    }

    /**
     * Comando do servidor {@code criar-admin} (issue #323): administrador novo, com senha temporária e troca
     * obrigatória. Quem chama mostra a senha no terminal; aqui só o log, sem a senha.
     */
    @Transactional
    public UsuarioComSenhaTemporaria criarAdministradorPeloServidor(String loginDigitado, String nomeDigitado) {
        String login = Logins.normalizar(loginDigitado);
        if (!Logins.temFormatoParaCriar(login)) {
            throw new RecusaDoComando("O login \"" + login + "\" não serve. Use de 3 a 40 letras sem acento, números "
                    + "e ponto (por exemplo, maria.silva). Nada foi criado.");
        }
        if (nomeDigitado == null || nomeDigitado.isBlank()) {
            throw new RecusaDoComando("Informe o nome da pessoa. Exemplo: --nome=\"Maria Silva\". Nada foi criado.");
        }
        if (usuarios.findByLogin(login).isPresent()) {
            throw new RecusaDoComando("O login \"" + login + "\" já existe. Escolha outro. Nada foi criado.");
        }
        String nome = nomeDigitado.strip();
        if (nome.length() > TAMANHO_DO_NOME) {
            throw new RecusaDoComando("O nome tem mais de " + TAMANHO_DO_NOME + " letras. Use um nome mais curto. "
                    + "Nada foi criado.");
        }
        UsuarioComSenhaTemporaria criado = criar(nome, login, PERFIL_ADMIN, null, Ator.PELO_SERVIDOR);
        LOG.info("Administrador {} criado pelo servidor; a senha temporária vence em {}", login, criado.venceEm());
        return criado;
    }

    /** Redefinição pela dona (rota). Ela não redefine a própria senha por aqui, para não se trancar fora. */
    @Transactional
    public UsuarioComSenhaTemporaria redefinirSenha(UUID id, UUID quemPediu) {
        if (id.equals(quemPediu)) {
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.NAO_REDEFINIR_A_PROPRIA_SENHA);
        }
        Usuario usuario = usuarios.findById(id)
                .orElseThrow(() -> new ErroDaApi(HttpStatus.NOT_FOUND, CodigoErro.USUARIO_NAO_ENCONTRADO));
        UsuarioComSenhaTemporaria redefinido = redefinir(usuario, MotivoDaRevogacao.SENHA_REDEFINIDA);
        auditoria.registrar(Ator.usuario(quemPediu), "SENHA_REDEFINIDA", "usuarios", usuario.getId(), null, null);
        LOG.info("Senha temporária redefinida: login {}, vence em {}", usuario.getLogin(), redefinido.venceEm());
        return redefinido;
    }

    /**
     * Comando do servidor ({@code redefinir-senha-admin}, ADR-0004, item 8): só para administrador
     * ativo. Quem chama mostra a senha no terminal; aqui só o log, sem a senha.
     */
    @Transactional
    public UsuarioComSenhaTemporaria redefinirSenhaDeAdministradorPeloServidor(String loginDigitado) {
        String login = Logins.normalizar(loginDigitado);
        Usuario usuario = usuarios.findByLogin(login)
                .filter(u -> PERFIL_ADMIN.equals(u.getPerfil()))
                .orElseThrow(() -> new RecusaDoComando("Não existe nenhum administrador com o login \"" + login
                        + "\". Confira o login e rode de novo."));
        if (!usuario.isAtivo()) {
            throw new RecusaDoComando("O administrador \"" + login + "\" está inativo. "
                    + "Este comando não reativa ninguém: nada foi alterado.");
        }
        UsuarioComSenhaTemporaria redefinido = redefinir(usuario, MotivoDaRevogacao.SENHA_REDEFINIDA_PELO_SERVIDOR);
        auditoria.registrar(Ator.PELO_SERVIDOR, "SENHA_REDEFINIDA", "usuarios", usuario.getId(), null, null);
        LOG.info("Senha temporária do administrador {} redefinida pelo servidor; vence em {}",
                login, redefinido.venceEm());
        return redefinido;
    }

    /**
     * Senha temporária nova, na mesma transação: revoga todas as sessões do usuário (nenhum token de
     * antes vale depois, nem o do mesmo segundo, nem o restrito) e retira o bloqueio por tentativas
     * daquele login (ADR-0004, itens 2, 7 e 8): quem errou 5 vezes não fica preso mais 15 minutos.
     */
    private UsuarioComSenhaTemporaria redefinir(Usuario usuario, MotivoDaRevogacao motivo) {
        String senha = gerador.gerar();
        Instant agora = agora();
        Instant venceEm = venceEm(agora);
        usuario.redefinirSenha(conferencia.gerarHash(senha), venceEm, agora);
        usuarios.saveAndFlush(usuario);
        sessoes.revogarTodasDoUsuario(usuario.getId(), motivo);
        tentativas.limparBloqueio(usuario.getLogin(), relogio.instant().truncatedTo(ChronoUnit.MICROS));
        return new UsuarioComSenhaTemporaria(usuario, senha, venceEm);
    }

    /** Segundos inteiros: é a precisão do {@code iat} do token, com que a hora da troca é comparada. */
    private Instant agora() {
        return relogio.instant().truncatedTo(ChronoUnit.SECONDS);
    }

    private Instant venceEm(Instant agora) {
        return agora.plus(propriedades.validade());
    }

    /** Usuário VENDEDOR precisa estar ligado a um cadastro de vendedor que existe (e não foi excluído). */
    void conferirVendedor(String perfil, UUID vendedorId) {
        if (!PERFIL_VENDEDOR.equals(perfil)) {
            return;
        }
        if (vendedorId == null) {
            throw campoInvalido("vendedorId", "Escolha o vendedor deste acesso.");
        }
        Boolean existe = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM corona.vendedores WHERE id = ? AND deleted_at IS NULL)", Boolean.class, vendedorId);
        if (!Boolean.TRUE.equals(existe)) {
            throw campoInvalido("vendedorId", "Esta opção não existe mais. Atualize a tela e escolha de novo.");
        }
    }

    static ErroDaApi campoInvalido(String campo, String mensagem) {
        return new ErroDaApi(HttpStatus.BAD_REQUEST, CodigoErro.DADOS_INVALIDOS, List.of(new CampoInvalido(campo, mensagem)));
    }

    boolean perfilExiste(String perfil) {
        Integer total = jdbc.queryForObject("SELECT count(*) FROM corona.perfis WHERE codigo = ?", Integer.class, perfil);
        return total != null && total > 0;
    }

    static ErroDaApi dadosInvalidos(String campo) {
        return new ErroDaApi(HttpStatus.BAD_REQUEST, CodigoErro.DADOS_INVALIDOS,
                List.of(new CampoInvalido(campo, "Confira este campo e tente de novo.")));
    }

    /**
     * Os campos do usuário que a auditoria guarda. Nunca o hash nem a senha: só o que a dona vê e
     * decide (nome, login, tipo de acesso, vendedor e se está ativo).
     */
    static Map<String, Object> instantaneo(Usuario u) {
        Map<String, Object> campos = new LinkedHashMap<>();
        campos.put("nome", u.getNome());
        campos.put("login", u.getLogin());
        campos.put("perfil", u.getPerfil());
        campos.put("vendedorId", u.getVendedorId() == null ? null : u.getVendedorId().toString());
        campos.put("ativo", u.isAtivo());
        return campos;
    }
}
