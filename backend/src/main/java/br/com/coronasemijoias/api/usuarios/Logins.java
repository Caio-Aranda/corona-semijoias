package br.com.coronasemijoias.api.usuarios;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** Regra única do login normalizado (ADR-0004, item 7): sem espaços nas pontas e em minúsculas. */
public final class Logins {

    /**
     * Formato do login ao CRIAR usuário (já normalizado, ou seja, em minúsculas): 3 a 40 caracteres, só
     * letras sem acento, números e ponto, começando e terminando com letra ou número.
     */
    private static final Pattern FORMATO_DE_CRIACAO = Pattern.compile("^[a-z0-9][a-z0-9.]{1,38}[a-z0-9]$");

    /** Tamanho máximo do login sugerido: deixa 2 caracteres dos 40 para o número que desempata. */
    public static final int TAMANHO_DA_SUGESTAO = 38;

    private Logins() {
    }

    /**
     * Login sugerido para um nome (acesso do representante): primeiro nome, ponto e a segunda palavra do
     * nome (o primeiro sobrenome), sem acento, em minúsculas e só com letras e números. Vem vazio se não dá
     * para formar um login no formato de criação (quem chama escolhe outro ponto de partida).
     */
    public static String sugerir(String nome) {
        if (nome == null) {
            return "";
        }
        String semAcento = Normalizer.normalize(nome, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        List<String> palavras = new ArrayList<>();
        for (String palavra : semAcento.toLowerCase(Locale.ROOT).split("\\s+")) {
            String limpa = palavra.replaceAll("[^a-z0-9]", "");
            if (!limpa.isEmpty()) {
                palavras.add(limpa);
            }
        }
        if (palavras.isEmpty()) {
            return "";
        }
        String sugestao = palavras.size() > 1 ? palavras.get(0) + "." + palavras.get(1) : palavras.get(0);
        if (sugestao.length() > TAMANHO_DA_SUGESTAO) {
            sugestao = sugestao.substring(0, TAMANHO_DA_SUGESTAO);
        }
        while (sugestao.endsWith(".")) {
            sugestao = sugestao.substring(0, sugestao.length() - 1);
        }
        return temFormatoParaCriar(sugestao) ? sugestao : "";
    }

    public static String normalizar(String login) {
        return login == null ? "" : login.strip().toLowerCase(Locale.ROOT);
    }

    /** Se o login já normalizado serve para criar um usuário novo (mais estrito que {@link #podeExistir}). */
    public static boolean temFormatoParaCriar(String normalizado) {
        return normalizado != null && FORMATO_DE_CRIACAO.matcher(normalizado).matches();
    }

    /**
     * Se o login já normalizado pode existir: não vazio, sem espaço no meio e sem caractere de
     * controle. O que não pode existir nem é procurado no banco (o login responde como senha errada).
     * O formato para CRIAR usuário é mais estrito: {@link #temFormatoParaCriar}.
     */
    public static boolean podeExistir(String normalizado) {
        if (normalizado == null || normalizado.isEmpty()) {
            return false;
        }
        return normalizado.codePoints().noneMatch(c -> Character.isWhitespace(c) || Character.isSpaceChar(c)
                || Character.isISOControl(c) || Character.getType(c) == Character.FORMAT);
    }
}
