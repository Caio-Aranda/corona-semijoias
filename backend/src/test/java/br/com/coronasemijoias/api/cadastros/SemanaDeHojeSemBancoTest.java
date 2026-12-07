package br.com.coronasemijoias.api.cadastros;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * A garantia da semana de hoje (issue #405) nunca derruba quem a chama: tenta uma segunda vez (lendo tudo de novo) e, se falhar de
 * novo, só registra; quem chamou segue com o que existe. Desligada, não tenta.
 */
class SemanaDeHojeSemBancoTest {

    @Test
    void falhaDuasVezesNaoLancaETentaSoDuasVezes() {
        CriacaoDaSemanaDeHoje criacao = mock(CriacaoDaSemanaDeHoje.class);
        when(criacao.criarAsQueFaltam()).thenThrow(new DataIntegrityViolationException("semanas_numero_unico"));
        SemanaDeHoje garantia = new SemanaDeHoje(criacao, true);
        assertThatCode(garantia::garantir).doesNotThrowAnyException();
        verify(criacao, times(2)).criarAsQueFaltam();
    }

    @Test
    void falhaUmaVezEDaCertoNaSegunda() {
        CriacaoDaSemanaDeHoje criacao = mock(CriacaoDaSemanaDeHoje.class);
        UUID criada = UUID.randomUUID();
        when(criacao.criarAsQueFaltam()).thenThrow(new IllegalStateException("tempo esgotado")).thenReturn(List.of(criada));
        SemanaDeHoje garantia = new SemanaDeHoje(criacao, true);
        assertThat(garantia.garantir()).containsExactly(criada);
        verify(criacao, times(2)).criarAsQueFaltam();
    }

    @Test
    void desligadaNaoTenta() {
        CriacaoDaSemanaDeHoje criacao = mock(CriacaoDaSemanaDeHoje.class);
        SemanaDeHoje garantia = new SemanaDeHoje(criacao, false);
        assertThat(garantia.garantir()).isEmpty();
        verify(criacao, never()).criarAsQueFaltam();
    }
}
