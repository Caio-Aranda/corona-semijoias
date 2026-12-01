package br.com.coronasemijoias.api.usuarios;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Formato do login ao CRIAR usuário: 3 a 40 caracteres, letras sem acento, números e ponto. */
class LoginsTest {

    @Test
    void aceitaOFormatoCerto() {
        for (String login : new String[] {"ana", "maria.silva", "joao2", "a1b", "x".repeat(40),
                "123", "m.s.a.1"}) {
            assertThat(Logins.temFormatoParaCriar(login)).as(login).isTrue();
        }
    }

    @Test
    void recusaOQueNaoSegueOFormato() {
        for (String login : new String[] {"", "ab", "x".repeat(41), "maria silva", "joão", "Maria", "maria!", ".maria",
                "maria.", "-maria", "maria_", "maria-silva", "maria_silva", "maria@loja", "maria\tsilva", "m​aria"}) {
            assertThat(Logins.temFormatoParaCriar(login)).as(login).isFalse();
        }
        assertThat(Logins.temFormatoParaCriar(null)).isFalse();
    }

    @Test
    void oFormatoValeDepoisDeNormalizar() {
        assertThat(Logins.temFormatoParaCriar(Logins.normalizar("  Maria.Silva \t"))).isTrue();
    }

    @Test
    void sugereOPrimeiroNomeEOPrimeiroSobrenome() {
        assertThat(Logins.sugerir("Olga Fernández Ríos")).isEqualTo("olga.fernandez");
        assertThat(Logins.sugerir("  MARÍA   José ")).isEqualTo("maria.jose");
        assertThat(Logins.sugerir("Ana María O'Neil")).isEqualTo("ana.maria");
        assertThat(Logins.sugerir("Ñandú Gómez")).isEqualTo("nandu.gomez");
    }

    @Test
    void semSobrenomeFicaSoOPrimeiroNome() {
        assertThat(Logins.sugerir("Olga")).isEqualTo("olga");
    }

    @Test
    void sugestaoSemFormatoValidoVemVazia() {
        assertThat(Logins.sugerir("Jo")).isEmpty();
        assertThat(Logins.sugerir("")).isEmpty();
        assertThat(Logins.sugerir(null)).isEmpty();
        assertThat(Logins.sugerir("!!! ???")).isEmpty();
    }

    @Test
    void sugestaoCompridaCabeNoLimiteComEspacoParaONumero() {
        String sugerido = Logins.sugerir("a".repeat(30) + " " + "b".repeat(30));
        assertThat(sugerido.length()).isLessThanOrEqualTo(Logins.TAMANHO_DA_SUGESTAO);
        assertThat(Logins.temFormatoParaCriar(sugerido)).isTrue();
        assertThat(Logins.temFormatoParaCriar(sugerido + "99")).isTrue();
    }
}
