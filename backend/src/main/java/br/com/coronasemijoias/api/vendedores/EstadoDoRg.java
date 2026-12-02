package br.com.coronasemijoias.api.vendedores;

import java.util.Set;

/**
 * O estado do RG é uma escolha da lista: as 27 siglas do Brasil (ou em branco). Cadastro antigo com outro valor continua
 * valendo no próprio cadastro até a dona escolher outro (ver {@code ServicoDeVendedores}).
 */
public final class EstadoDoRg {
    private static final Set<String> SIGLAS = Set.of("AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
            "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO");

    private EstadoDoRg() {
    }

    /** A sigla existe na lista? (letras maiúsculas exatas) */
    public static boolean ehSigla(String texto) {
        return texto != null && SIGLAS.contains(texto);
    }
}
