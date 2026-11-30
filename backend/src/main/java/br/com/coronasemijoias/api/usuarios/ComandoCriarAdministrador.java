package br.com.coronasemijoias.api.usuarios;

import br.com.coronasemijoias.api.CoronaApiApplication;
import br.com.coronasemijoias.api.usuarios.ServicoDeUsuarios.RecusaDoComando;
import br.com.coronasemijoias.api.usuarios.ServicoDeUsuarios.UsuarioComSenhaTemporaria;
import java.io.PrintStream;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;

/**
 * Comando do servidor que cria uma conta de dono (administrador), por exemplo para o desenvolvedor ter a conta
 * dele (issue #323). Segue o padrão de {@link ComandoRedefinirSenhaDeAdministrador}: roda no contêiner da API,
 * com o mesmo jar, SEM abrir a porta do servidor, e para depois de rodar:
 *
 * <pre>
 * java -jar corona-api.jar criar-admin --login=maria.silva --nome="Maria Silva"
 * </pre>
 *
 * <p>Cria o perfil ADMIN com senha temporária (7 dias) e troca obrigatória no primeiro acesso, mostra a senha no
 * terminal UMA vez (nunca no log) e registra na auditoria com origem "comando" (ator "sistema (comando)").
 * Recusa login repetido ou fora do formato.
 */
@Component
public class ComandoCriarAdministrador {

    /** Primeiro argumento que chama este comando. */
    public static final String NOME = "criar-admin";

    public static final int SAIDA_OK = 0;
    public static final int SAIDA_RECUSADO = 1;
    public static final int SAIDA_USO_ERRADO = 2;

    private static final Logger LOG = LoggerFactory.getLogger(ComandoCriarAdministrador.class);

    /** Horário de Brasília, o que a dona lê (o banco e a API continuam em UTC). */
    private static final DateTimeFormatter HORA_DA_TELA = DateTimeFormatter
            .ofPattern("dd/MM/yyyy 'às' HH:mm").withZone(ZoneId.of("America/Sao_Paulo"));

    private final ServicoDeUsuarios servico;

    public ComandoCriarAdministrador(ServicoDeUsuarios servico) {
        this.servico = servico;
    }

    /** Se os argumentos pedem este comando. */
    public static boolean ehEste(String[] argumentos) {
        return argumentos.length > 0 && NOME.equals(argumentos[0]);
    }

    /** Sobe a aplicação SEM servidor web e executa o comando. Devolve o código de saída do programa. */
    public static int rodar(String[] argumentos, PrintStream terminal) {
        String login = valorDoArgumento(argumentos, "--login=");
        String nome = valorDoArgumento(argumentos, "--nome=");
        if (login == null || login.isBlank() || nome == null || nome.isBlank()) {
            terminal.println("Informe o login e o nome. Exemplo: " + NOME + " --login=maria.silva --nome=\"Maria Silva\"");
            return SAIDA_USO_ERRADO;
        }
        SpringApplication aplicacao = new SpringApplication(CoronaApiApplication.class);
        aplicacao.setWebApplicationType(WebApplicationType.NONE);
        aplicacao.setBannerMode(Banner.Mode.OFF);
        aplicacao.setDefaultProperties(Map.of(
                "spring.main.log-startup-info", "false",
                "logging.level.org.springframework", "WARN",
                "logging.level.org.flywaydb", "WARN",
                "logging.level.com.zaxxer.hikari", "WARN",
                "logging.level.org.hibernate", "WARN"));
        try (ConfigurableApplicationContext contexto = aplicacao.run(argumentos)) {
            return contexto.getBean(ComandoCriarAdministrador.class).executar(login, nome, terminal);
        }
    }

    /** Executa o comando: a senha vai só para {@code terminal}, nunca para o log. */
    public int executar(String loginDigitado, String nomeDigitado, PrintStream terminal) {
        try {
            UsuarioComSenhaTemporaria criado = servico.criarAdministradorPeloServidor(loginDigitado, nomeDigitado);
            terminal.println();
            terminal.println("Administrador \"" + criado.usuario().getLogin() + "\" criado.");
            terminal.println();
            terminal.println("    Usuário: " + criado.usuario().getLogin());
            terminal.println("    Senha temporária: " + criado.senhaTemporaria());
            terminal.println("    Vale até: " + HORA_DA_TELA.format(criado.venceEm()) + " (horário de Brasília)");
            terminal.println();
            terminal.println("Anote esta senha agora: ela não será mostrada de novo.");
            terminal.println("Na primeira entrada, a pessoa usa esta senha e é obrigada a criar uma senha nova.");
            return SAIDA_OK;
        } catch (RecusaDoComando recusa) {
            terminal.println(recusa.getMessage());
            return SAIDA_RECUSADO;
        } catch (RuntimeException erro) {
            // O detalhe técnico vai só para o log (a senha nunca aparece nele).
            LOG.error("Não foi possível criar o administrador pelo servidor", erro);
            terminal.println("Não foi possível criar o administrador agora. Nada foi mostrado nem guardado. "
                    + "Veja o registro (log) do servidor e tente de novo.");
            return SAIDA_RECUSADO;
        }
    }

    /** O texto depois de {@code prefixo} (por exemplo {@code --login=}) no primeiro argumento que o tiver. */
    public static String valorDoArgumento(String[] argumentos, String prefixo) {
        for (String argumento : argumentos) {
            if (argumento.startsWith(prefixo)) {
                return argumento.substring(prefixo.length());
            }
        }
        return null;
    }
}
