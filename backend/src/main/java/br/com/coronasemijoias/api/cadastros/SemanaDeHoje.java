package br.com.coronasemijoias.api.cadastros;

import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * A semana de hoje existe sempre (issue #405; §7.4): quem precisa dela chama {@link #garantir()} antes de ler, fora da própria
 * transação. Nunca lança: se a criação falhar, tenta uma vez de novo (lendo tudo outra vez) e, se falhar de novo, só registra no
 * log; quem chamou segue com o que existe (a lista de semanas responde normalmente e o painel avisa com
 * {@code SEMANA_DE_HOJE_NAO_CADASTRADA}).
 *
 * <p>{@code corona.semanas.criar-sozinha} (padrão: ligada) liga e desliga. A base dos testes de integração a desliga, porque o
 * banco é de todos os testes; os testes da semana de hoje a ligam com {@link #definirLigada(boolean)}.
 */
@Service
public class SemanaDeHoje {

    private static final Logger LOG = LoggerFactory.getLogger(SemanaDeHoje.class);

    private final CriacaoDaSemanaDeHoje criacao;
    private volatile boolean ligada;

    @Autowired
    public SemanaDeHoje(CriacaoDaSemanaDeHoje criacao, @Value("${corona.semanas.criar-sozinha:true}") boolean ligada) {
        this.criacao = criacao;
        this.ligada = ligada;
    }

    /** As semanas criadas agora (vazia quando já existiam, quando está desligada ou quando a criação falhou). */
    public List<UUID> garantir() {
        if (!ligada) {
            return List.of();
        }
        for (int tentativa = 1; ; tentativa++) {
            try {
                List<UUID> criadas = criacao.criarAsQueFaltam();
                if (!criadas.isEmpty()) {
                    LOG.info("Semana de hoje: {} semana(s) criada(s) pelo servidor.", criadas.size());
                }
                return criadas;
            } catch (RuntimeException e) {
                if (tentativa >= 2) {
                    LOG.error("Semana de hoje: não foi possível criar a semana; a tela avisa a dona para cadastrar.", e);
                    return List.of();
                }
                LOG.warn("Semana de hoje: a criação falhou ({}); tentando de novo.", e.getMessage());
            }
        }
    }

    /** Liga ou desliga a criação (o padrão vem de {@code corona.semanas.criar-sozinha}). */
    public void definirLigada(boolean ligada) {
        this.ligada = ligada;
    }
}
