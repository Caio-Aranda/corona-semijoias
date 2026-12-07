package br.com.coronasemijoias.api.cadastros;

import static org.assertj.core.api.Assertions.assertThat;

import br.com.coronasemijoias.api.cadastros.PlanoDaSemanaDeHoje.SemanaNova;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * A conta da semana de hoje (issue #405; §7.4), sem banco: de segunda a domingo, maior número + 1, buracos preenchidos desde a
 * última semana cadastrada (até 53), e a semana da dona manda (a automática nunca sobrepõe outra). Datas inventadas: 07/01/2030
 * é uma segunda-feira.
 */
class PlanoDaSemanaDeHojeTest {

    private static final LocalDate SEGUNDA = LocalDate.of(2030, 1, 7);
    private static final LocalDate DOMINGO = LocalDate.of(2030, 1, 13);

    private static SemanaNova semana(int numero, LocalDate inicio, LocalDate fim) {
        return new SemanaNova(numero, inicio, fim);
    }

    @Test
    void semNenhumaSemanaCriaADeHojeComONumero1() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(2), false, null, null, 0))
                .containsExactly(semana(1, SEGUNDA, DOMINGO));
    }

    @Test
    void numeroEOMaiorMaisUm() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(2), false, null, null, 48))
                .containsExactly(semana(49, SEGUNDA, DOMINGO));
    }

    @Test
    void hojeJaTemSemanaNaoCriaNada() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(2), true, SEGUNDA.minusDays(1), null, 48)).isEmpty();
    }

    @Test
    void domingoESegundaCaemNaMesmaSemana() {
        assertThat(PlanoDaSemanaDeHoje.planejar(DOMINGO, false, null, null, 0)).containsExactly(semana(1, SEGUNDA, DOMINGO));
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA, false, null, null, 0)).containsExactly(semana(1, SEGUNDA, DOMINGO));
    }

    @Test
    void preencheOsBuracosEmOrdemDeData() {
        // A última cadastrada terminou no domingo duas semanas antes da de hoje.
        List<SemanaNova> plano = PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(2), false, SEGUNDA.minusDays(15), null, 40);
        assertThat(plano).containsExactly(
                semana(41, SEGUNDA.minusDays(14), SEGUNDA.minusDays(8)),
                semana(42, SEGUNDA.minusDays(7), SEGUNDA.minusDays(1)),
                semana(43, SEGUNDA, DOMINGO));
    }

    @Test
    void anteriorTerminouNaSemanaPassadaSemBuraco() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(3), false, SEGUNDA.minusDays(1), null, 7))
                .containsExactly(semana(8, SEGUNDA, DOMINGO));
    }

    @Test
    void semanaDaDonaQueTerminaNaQuartaFazAAutomaticaComecarNaQuinta() {
        // A dona cadastrou uma semana que termina na quarta; hoje é sexta.
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(4), false, SEGUNDA.plusDays(2), null, 10))
                .containsExactly(semana(11, SEGUNDA.plusDays(3), DOMINGO));
    }

    @Test
    void semanaDaDonaQueTerminaNumaQuartaDeOutraSemanaDeixaUmPedacoCurto() {
        // A anterior terminou na quarta da semana passada: nasce quinta a domingo e depois a de hoje inteira.
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(1), false, SEGUNDA.minusDays(5), null, 10))
                .containsExactly(semana(11, SEGUNDA.minusDays(4), SEGUNDA.minusDays(1)), semana(12, SEGUNDA, DOMINGO));
    }

    @Test
    void semanaFuturaDaDonaFazAAutomaticaTerminarNaVespera() {
        // Já existe uma semana que começa na sexta: a de hoje vai de segunda a quinta.
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(1), false, null, SEGUNDA.plusDays(4), 10))
                .containsExactly(semana(11, SEGUNDA, SEGUNDA.plusDays(3)));
    }

    @Test
    void semanaFuturaDepoisDoDomingoNaoMudaNada() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(1), false, null, DOMINGO.plusDays(1), 10))
                .containsExactly(semana(11, SEGUNDA, DOMINGO));
    }

    @Test
    void ate53SemanasDeUmaVezNascemTodas() {
        // 52 semanas antes da de hoje, mais a de hoje: 53.
        List<SemanaNova> plano = PlanoDaSemanaDeHoje.planejar(SEGUNDA, false, SEGUNDA.minusWeeks(52).minusDays(1), null, 100);
        assertThat(plano).hasSize(53);
        assertThat(plano.get(0)).isEqualTo(semana(101, SEGUNDA.minusWeeks(52), SEGUNDA.minusWeeks(52).plusDays(6)));
        assertThat(plano.get(52)).isEqualTo(semana(153, SEGUNDA, DOMINGO));
    }

    @Test
    void maisDe53SemanasNasceSoADeHoje() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA, false, SEGUNDA.minusWeeks(53).minusDays(1), null, 100))
                .containsExactly(semana(101, SEGUNDA, DOMINGO));
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(2), false, LocalDate.of(2020, 1, 1), null, 100))
                .containsExactly(semana(101, SEGUNDA, DOMINGO));
    }

    @Test
    void anteriorQueTerminaNaTercaDestaSemanaFazADeHojeComecarNaQuarta() {
        assertThat(PlanoDaSemanaDeHoje.planejar(SEGUNDA.plusDays(3), false, SEGUNDA.plusDays(1), null, 5))
                .containsExactly(semana(6, SEGUNDA.plusDays(2), DOMINGO));
    }
}
