package br.com.coronasemijoias.api.cadastros;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * Cria a semana de hoje antes de alguém precisar dela (issue #405; §7.4): todo dia às 00:05 de Brasília e quando a API sobe. Na
 * hora do uso a criação também acontece (painel, lista de semanas e começar acerto sem maleta); esta agenda só adianta, para o
 * Corona Vendas receber a semana nova pelo pull mesmo antes de a dona abrir o Corona Gestão. Os testes desligam a agenda. A
 * garantia nunca lança: se falhar, registra no log e a próxima rodada (ou o próximo uso) tenta de novo.
 */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "corona.semanas.agendada", havingValue = "true", matchIfMissing = true)
public class AgendaDaSemanaDeHoje {

    private final SemanaDeHoje semanaDeHoje;

    public AgendaDaSemanaDeHoje(SemanaDeHoje semanaDeHoje) {
        this.semanaDeHoje = semanaDeHoje;
    }

    @Scheduled(cron = "0 5 0 * * *", zone = "America/Sao_Paulo")
    void todoDia() {
        semanaDeHoje.garantir();
    }

    @EventListener(ApplicationReadyEvent.class)
    void aoSubir() {
        semanaDeHoje.garantir();
    }
}
