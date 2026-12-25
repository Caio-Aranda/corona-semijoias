package br.com.coronasemijoias.api.comum;

/**
 * Telefone, WhatsApp e documento aparecem na tela com máscara ("0981 123 456") e são gravados só com dígitos (ou como foram
 * digitados antes da máscara): a busca compara os dígitos dos dois lados.
 */
public final class Buscas {

    private Buscas() {
    }

    /**
     * Os dígitos da busca, ou {@code ""} quando o texto tem letra ou não tem número: quem usa nunca compara com o vazio
     * ({@code LIKE '%%'} traria todo mundo).
     */
    public static String digitos(String busca) {
        if (busca == null || busca.codePoints().anyMatch(Character::isLetter)) {
            return "";
        }
        return busca.replaceAll("[^0-9]", "");
    }

    /** O padrão do LIKE dos dígitos; sem dígitos, um padrão que nunca acha (só há números do outro lado). */
    public static String padraoDeDigitos(String busca) {
        String d = digitos(busca);
        return d.isEmpty() ? "-" : "%" + d + "%";
    }
}
