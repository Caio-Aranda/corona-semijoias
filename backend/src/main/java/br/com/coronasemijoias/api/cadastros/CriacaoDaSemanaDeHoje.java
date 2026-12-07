package br.com.coronasemijoias.api.cadastros;

import br.com.coronasemijoias.api.auditoria.ServicoDeAuditoria;
import br.com.coronasemijoias.api.auditoria.ServicoDeAuditoria.Ator;
import br.com.coronasemijoias.api.cadastros.PlanoDaSemanaDeHoje.SemanaNova;
import br.com.coronasemijoias.api.comum.identificadores.UuidV7;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cria as semanas que faltam até a de hoje (issue #405; §7.4), numa transação só dela: quem precisa da semana chama
 * {@link SemanaDeHoje#garantir()} antes da própria leitura, e nunca se cria semana dentro da transação de outro.
 *
 * <p>Uma por vez: a trava de transação {@link #TRAVA} (a mesma do cadastro à mão de semana) e, depois dela, tudo é lido de novo. O
 * banco ainda recusa número repetido e dias em duas semanas. Só insere: semana que já existe (aberta ou fechada) não muda.
 */
@Service
public class CriacaoDaSemanaDeHoje {

    /** A trava de quem escolhe número e datas de semana: esta criação e o cadastro à mão. */
    static final String TRAVA = "corona.semanas.criar";

    private static final ZoneId BRASILIA = ZoneId.of("America/Sao_Paulo");

    private final JdbcTemplate jdbc;
    private final Clock relogio;
    private final ServicoDeAuditoria auditoria;

    public CriacaoDaSemanaDeHoje(JdbcTemplate jdbc, Clock relogio, ServicoDeAuditoria auditoria) {
        this.jdbc = jdbc;
        this.relogio = relogio;
        this.auditoria = auditoria;
    }

    /** As semanas criadas agora, em ordem de data (vazia quando hoje já tinha semana). */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public List<UUID> criarAsQueFaltam() {
        LocalDate hoje = LocalDate.ofInstant(relogio.instant(), BRASILIA);
        // Caminho rápido, sem trava: quase sempre a semana de hoje já existe.
        if (hojeTemSemana(hoje)) {
            return List.of();
        }
        travar(jdbc);
        if (hojeTemSemana(hoje)) {
            return List.of();
        }
        LocalDate fimDaAnterior = jdbc.queryForObject(
                "SELECT max(fim) FROM corona.semanas WHERE deleted_at IS NULL AND fim < ?", LocalDate.class, hoje);
        LocalDate inicioDaProxima = jdbc.queryForObject(
                "SELECT min(inicio) FROM corona.semanas WHERE deleted_at IS NULL AND inicio > ?", LocalDate.class, hoje);
        Integer maior = jdbc.queryForObject("SELECT coalesce(max(numero), 0) FROM corona.semanas WHERE deleted_at IS NULL", Integer.class);

        List<SemanaNova> plano = PlanoDaSemanaDeHoje.planejar(hoje, false, fimDaAnterior, inicioDaProxima, maior == null ? 0 : maior);
        List<UUID> criadas = new ArrayList<>(plano.size());
        for (SemanaNova s : plano) {
            UUID id = UuidV7.gerar();
            jdbc.update("INSERT INTO corona.semanas (id, numero, inicio, fim) VALUES (?, ?, ?, ?)", id, s.numero(), s.inicio(), s.fim());
            Map<String, Object> depois = new LinkedHashMap<>();
            depois.put("numero", s.numero());
            depois.put("inicio", s.inicio().toString());
            depois.put("fim", s.fim().toString());
            depois.put("situacao", "ABERTA");
            auditoria.registrar(Ator.PELO_SERVIDOR, "SEMANA_CRIADA_SOZINHA", "semanas", id, null, depois);
            criadas.add(id);
        }
        return List.copyOf(criadas);
    }

    private boolean hojeTemSemana(LocalDate hoje) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM corona.semanas WHERE deleted_at IS NULL AND ? BETWEEN inicio AND fim)", Boolean.class, hoje));
    }

    /** A trava de transação de quem escolhe número e datas de semana (solta sozinha no fim da transação). */
    static void travar(JdbcTemplate jdbc) {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))", rs -> {
        }, TRAVA);
    }
}
