package br.com.coronasemijoias.api.cadastros;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;

/**
 * A conta de quais semanas o servidor cria quando hoje não cai em nenhuma semana cadastrada (issue #405; §7.4). Só a conta, sem
 * banco: quem chama lê as semanas e grava o resultado.
 *
 * <p>Regras: de segunda a domingo; o número é o maior já usado + 1, em ordem de data; as semanas que faltam entre a última
 * cadastrada (a que termina antes de hoje) e hoje nascem junto, até {@link #LIMITE} de uma vez (acima disso, só a de hoje); a semana
 * da dona manda, então a automática começa no dia seguinte ao fim da anterior e termina na véspera da próxima, mesmo que fique
 * mais curta.
 */
public final class PlanoDaSemanaDeHoje {

    /** O máximo de semanas criadas de uma vez (um ano). */
    public static final int LIMITE = 53;

    public record SemanaNova(int numero, LocalDate inicio, LocalDate fim) {
    }

    private PlanoDaSemanaDeHoje() {
    }

    /**
     * @param hoje            o dia de hoje em Brasília
     * @param hojeJaTemSemana alguma semana cadastrada (não excluída) contém hoje
     * @param fimDaAnterior   o último dia da semana cadastrada mais recente que termina antes de hoje (ou {@code null})
     * @param inicioDaProxima o primeiro dia da semana cadastrada mais próxima que começa depois de hoje (ou {@code null})
     * @param maiorNumero     o maior número entre as semanas não excluídas (0 sem nenhuma)
     * @return as semanas a criar, em ordem de data (vazia quando hoje já tem semana)
     */
    public static List<SemanaNova> planejar(LocalDate hoje, boolean hojeJaTemSemana, LocalDate fimDaAnterior, LocalDate inicioDaProxima,
            int maiorNumero) {
        if (hojeJaTemSemana) {
            return List.of();
        }
        LocalDate segunda = hoje.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate domingo = hoje.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
        LocalDate fimDeHoje = inicioDaProxima != null && !inicioDaProxima.isAfter(domingo) ? inicioDaProxima.minusDays(1) : domingo;
        LocalDate inicioDeHoje = fimDaAnterior != null && !fimDaAnterior.isBefore(segunda) ? fimDaAnterior.plusDays(1) : segunda;

        List<LocalDate[]> pedacos = new ArrayList<>();
        if (fimDaAnterior != null) {
            LocalDate cursor = fimDaAnterior.plusDays(1);
            while (cursor.isBefore(inicioDeHoje) && pedacos.size() <= LIMITE) {
                LocalDate fim = cursor.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
                pedacos.add(new LocalDate[] {cursor, fim});
                cursor = fim.plusDays(1);
            }
        }
        if (pedacos.size() + 1 > LIMITE) {
            pedacos.clear();
        }
        pedacos.add(new LocalDate[] {inicioDeHoje, fimDeHoje});

        List<SemanaNova> plano = new ArrayList<>(pedacos.size());
        int numero = maiorNumero;
        for (LocalDate[] p : pedacos) {
            plano.add(new SemanaNova(++numero, p[0], p[1]));
        }
        return List.copyOf(plano);
    }
}
