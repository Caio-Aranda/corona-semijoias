package br.com.coronasemijoias.api.relatorios;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;

/**
 * Troca o id guardado no antes e no depois da auditoria pelo que uma pessoa lê: o nome do representante ou do cliente, o número da
 * nota ("0000047-01"), o código da maleta ("0007"), o nome da peça (revisão 3, achado 1.8). Cada consulta de auditoria cria um destes
 * (guarda o que já achou), então um mesmo id numa página de linhas é procurado uma vez só. Id que não é achado devolve {@code null}:
 * o campo some da tela, nunca aparece um UUID.
 */
final class NomesDosIdsDaAuditoria {

    private static final String NOTA = """
            SELECT lpad(s.numero::text, 7, '0') || '-' || lpad(n.sequencia::text, 2, '0')
              FROM corona.notas_consignado n JOIN corona.semanas_vendedor s ON s.id = n.semana_id WHERE n.id = :id""";

    private final NamedParameterJdbcTemplate jdbc;
    private final Map<String, String> achados = new HashMap<>();

    NomesDosIdsDaAuditoria(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** O nome ou número do registro que o campo {@code chave} aponta, ou {@code null} se o campo não é conhecido ou o registro não existe. */
    String nome(String chave, String id) {
        String consulta = consultaDe(chave);
        if (consulta == null) {
            return null;
        }
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            return null;
        }
        return achados.computeIfAbsent(consulta + uuid, k -> procurar(chave, consulta, uuid));
    }

    private String procurar(String chave, String consulta, UUID id) {
        List<String> linhas = jdbc.queryForList(consulta, new MapSqlParameterSource("id", id), String.class);
        if (linhas.isEmpty() && "semana_id".equals(chave)) {
            linhas = jdbc.queryForList("SELECT numero::text FROM corona.semanas_vendedor WHERE id = :id",
                    new MapSqlParameterSource("id", id), String.class);
        }
        return linhas.isEmpty() || linhas.get(0) == null || linhas.get(0).isBlank() ? null : linhas.get(0);
    }

    private static String consultaDe(String chave) {
        return switch (chave) {
            case "vendedor_id", "vendedor_destino_id" -> "SELECT nome FROM corona.vendedores WHERE id = :id";
            case "cliente_id", "outro_cliente_id", "indicado_por_cliente_id" -> "SELECT nome FROM corona.clientes WHERE id = :id";
            case "nota_id" -> NOTA;
            case "remessa_id", "nova_remessa_id" -> "SELECT codigo FROM corona.remessas WHERE id = :id";
            case "produto_id" -> "SELECT nome FROM corona.produtos WHERE id = :id";
            case "fornecedor_id" -> "SELECT razao_social FROM corona.fornecedores WHERE id = :id";
            case "categoria_id" -> "SELECT nome FROM corona.categorias_caixa WHERE id = :id UNION ALL SELECT nome FROM corona.categorias WHERE id = :id";
            case "semana_id" -> "SELECT numero::text FROM corona.semanas WHERE id = :id";
            default -> null;
        };
    }
}
