package br.com.coronasemijoias.api.vendedores;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * A escolaridade do representante é uma escolha da lista: o banco guarda o código (estável) e a tela mostra o texto
 * no idioma da dona. Cadastro antigo pode ter texto livre; ele continua valendo no próprio cadastro até a dona escolher
 * outro (ver {@code ServicoDeVendedores}).
 */
public enum Escolaridade {
    PRIMARIA_INCOMPLETA,
    PRIMARIA_COMPLETA,
    SECUNDARIA_INCOMPLETA,
    SECUNDARIA_COMPLETA,
    TECNICO,
    UNIVERSITARIO_INCOMPLETO,
    UNIVERSITARIO_COMPLETO,
    POS_GRADUACAO;

    private static final Set<String> CODIGOS = Arrays.stream(values()).map(Enum::name).collect(Collectors.toUnmodifiableSet());

    /** O código existe na lista? (letras exatas) */
    public static boolean ehCodigo(String texto) {
        return texto != null && CODIGOS.contains(texto);
    }
}
