package br.com.coronasemijoias.api.remessas;

import br.com.coronasemijoias.api.acertos.ServicoDeAcertos;
import br.com.coronasemijoias.api.auditoria.ServicoDeAuditoria;
import br.com.coronasemijoias.api.auditoria.ServicoDeAuditoria.Ator;
import br.com.coronasemijoias.api.cadastros.Validacoes;
import br.com.coronasemijoias.api.comum.erros.CodigoErro;
import br.com.coronasemijoias.api.comum.erros.ErroDaApi;
import br.com.coronasemijoias.api.remessas.ServicoDeRemessas.PedidoDeRascunho;
import br.com.coronasemijoias.api.remessas.ServicoDeRemessas.Resultado;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Passar a maleta enviada e sem movimento para outro representante (ESPECIFICACAO §7.1; ADR-0010, adendo de 30/11/2026).
 * A maleta enviada continua imutável: numa transação só, a original é cancelada pelo {@link ServicoDaMaleta} e uma nova, com as
 * mesmas peças, é criada e enviada pelo {@link ServicoDeRemessas}. Nenhuma regra de estoque, preço ou limite é repetida aqui;
 * qualquer recusa desfaz tudo.
 */
@Service
public class ServicoDePassarMaleta {

    private static final int LIMITE_DO_MOTIVO = 200;
    /** O motivo do cancelamento da maleta (o mesmo limite do cancelamento). */
    private static final int LIMITE_DO_CANCELAMENTO = 400;

    private final JdbcTemplate jdbc;
    private final ServicoDaMaleta maleta;
    private final ServicoDeRemessas remessas;
    private final ServicoDeAuditoria auditoria;

    ServicoDePassarMaleta(JdbcTemplate jdbc, ServicoDaMaleta maleta, ServicoDeRemessas remessas, ServicoDeAuditoria auditoria) {
        this.jdbc = jdbc;
        this.maleta = maleta;
        this.remessas = remessas;
        this.auditoria = auditoria;
    }

    /** Devolve a maleta nova. {@code jaExistia}: este mesmo pedido já tinha sido feito (nada é feito de novo). */
    @Transactional
    public Resultado passar(UUID remessaId, UUID novaRemessaId, UUID vendedorId, String motivo, UUID usuarioId) {
        if (vendedorId == null) {
            throw Validacoes.recusar("vendedorId", "Escolha o representante que vai receber a maleta.");
        }
        return mover(remessaId, novaRemessaId, vendedorId, null, motivo, usuarioId);
    }

    /**
     * Trocar a semana da maleta enviada e sem movimento (issue #414): a mesma mecânica do passar, para o mesmo representante,
     * na semana escolhida (aberta e diferente da atual).
     */
    @Transactional
    public Resultado trocarSemana(UUID remessaId, UUID novaRemessaId, UUID semanaId, String motivo, UUID usuarioId) {
        if (semanaId == null) {
            throw Validacoes.recusar("semanaId", "Escolha a semana para onde a maleta vai.");
        }
        return mover(remessaId, novaRemessaId, null, semanaId, motivo, usuarioId);
    }

    /** {@code vendedorId} vazio = o mesmo representante (troca de semana); {@code semanaId} vazio = a mesma semana (passar). */
    private Resultado mover(UUID remessaId, UUID novaRemessaId, UUID vendedorId, UUID semanaId, String motivo, UUID usuarioId) {
        Objects.requireNonNull(usuarioId, "usuarioId");
        boolean trocaDeSemana = semanaId != null;
        UUID novaId = Validacoes.idDoPedido(novaRemessaId);
        if (novaRemessaId == null) {
            throw Validacoes.recusar("novaRemessaId", "Atualize a tela e tente de novo.");
        }
        String limpo = Validacoes.limpar(motivo);
        if (limpo != null && limpo.length() > LIMITE_DO_MOTIVO) {
            throw Validacoes.recusar("motivo", "Use no máximo " + LIMITE_DO_MOTIVO + " caracteres.");
        }

        remessas.travar("remessa:" + novaId);
        List<Map<String, Object>> ja = jdbc.queryForList("SELECT passada_de_id, vendedor_id, semana_id FROM corona.remessas WHERE id = ?",
                novaId);
        if (!ja.isEmpty()) {
            boolean mesmoPedido = remessaId.equals(ja.get(0).get("passada_de_id"))
                    && (trocaDeSemana ? semanaId.equals(ja.get(0).get("semana_id")) : vendedorId.equals(ja.get(0).get("vendedor_id")));
            if (mesmoPedido) {
                return new Resultado(novaId, true);
            }
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.REMESSA_JA_REGISTRADA_DIFERENTE);
        }
        if (trocaDeSemana) {
            // Mesmo representante: ele é lido da própria maleta, e a semana nova precisa existir.
            List<UUID> dono = jdbc.queryForList("SELECT vendedor_id FROM corona.remessas WHERE id = ? AND deleted_at IS NULL", UUID.class,
                    remessaId);
            if (dono.isEmpty()) {
                throw new ErroDaApi(HttpStatus.NOT_FOUND, CodigoErro.REMESSA_NAO_ENCONTRADA);
            }
            vendedorId = dono.get(0);
        }
        // Mesma ordem do envio (ADR-0012, item 13): primeiro o representante que recebe, depois a maleta.
        remessas.travar("limite-do-vendedor:" + vendedorId);
        ServicoDeAcertos.trancarVendedor(jdbc, vendedorId);

        List<Map<String, Object>> achadas = jdbc.queryForList(
                "SELECT status, vendedor_id, semana_id, tipo FROM corona.remessas WHERE id = ? AND deleted_at IS NULL FOR UPDATE",
                remessaId);
        if (achadas.isEmpty()) {
            throw new ErroDaApi(HttpStatus.NOT_FOUND, CodigoErro.REMESSA_NAO_ENCONTRADA);
        }
        Map<String, Object> original = achadas.get(0);
        String status = (String) original.get("status");
        if ("RASCUNHO".equals(status) || "CANCELADA".equals(status)) {
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.MALETA_NAO_ENVIADA_NAO_PASSA);
        }
        if (!"ENVIADA".equals(status) || teveMovimento(remessaId)) {
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.MALETA_COM_MOVIMENTO_NAO_PASSA);
        }
        UUID antigo = (UUID) original.get("vendedor_id");
        UUID semanaAtual = (UUID) original.get("semana_id");
        String numeroDaSemana = null;
        if (trocaDeSemana) {
            if (semanaId.equals(semanaAtual)) {
                throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.MALETA_MESMA_SEMANA);
            }
            List<Integer> numero = jdbc.queryForList("SELECT numero FROM corona.semanas WHERE id = ? AND deleted_at IS NULL", Integer.class,
                    semanaId);
            if (numero.isEmpty()) {
                throw Validacoes.recusar("semanaId", "Esta semana não existe mais. Atualize a tela e escolha de novo.");
            }
            numeroDaSemana = numero.get(0).toString();
        } else if (vendedorId.equals(antigo)) {
            throw new ErroDaApi(HttpStatus.CONFLICT, CodigoErro.MALETA_MESMO_REPRESENTANTE);
        }
        List<String> nome = jdbc.queryForList("SELECT nome FROM corona.vendedores WHERE id = ? AND deleted_at IS NULL", String.class,
                vendedorId);
        if (nome.isEmpty()) {
            throw Validacoes.recusar("vendedorId", "Este representante não existe mais. Atualize a tela e escolha de novo.");
        }

        // O texto fica gravado em espanhol, a língua da dona (aprovado em 30/11/2026).
        String cancelamento = (trocaDeSemana ? "Cambio de semana a la semana " + numeroDaSemana : "Pasada a " + nome.get(0))
                + (limpo == null ? "" : ": " + limpo);
        maleta.cancelar(remessaId, cancelamento.substring(0, Math.min(cancelamento.length(), LIMITE_DO_CANCELAMENTO)), usuarioId);

        // Praça vazia: a do representante que recebe, como numa maleta montada para ele.
        remessas.criarRascunho(new PedidoDeRascunho(novaId, vendedorId, trocaDeSemana ? semanaId : semanaAtual, null,
                (String) original.get("tipo")), usuarioId);
        jdbc.update("UPDATE corona.remessas SET passada_de_id = ? WHERE id = ?", remessaId, novaId);
        remessas.copiarItens(remessaId, novaId);
        remessas.enviar(novaId, usuarioId);

        Map<String, Object> depois = new LinkedHashMap<>();
        depois.put("nova_remessa_id", novaId.toString());
        depois.put("vendedor_id", vendedorId.toString());
        if (trocaDeSemana) {
            depois.put("semana_id", semanaId.toString());
        }
        if (limpo != null) {
            depois.put("motivo", limpo);
        }
        auditoria.registrar(Ator.usuario(usuarioId), trocaDeSemana ? "MALETA_SEMANA_TROCADA" : "MALETA_PASSADA", "remessas", remessaId,
                trocaDeSemana ? Map.of("semana_id", semanaAtual.toString()) : Map.of("vendedor_id", antigo.toString()), depois);
        return new Resultado(novaId, false);
    }

    /**
     * Qualquer movimento depois do envio (venda, devolução, nota do consignado...), mesmo desfeito, ou fechamento da maleta já
     * começado. É mais estrito que o cancelamento: a conferência C12 não aceita movimento nenhum em maleta cancelada.
     */
    private boolean teveMovimento(UUID remessaId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                SELECT EXISTS (SELECT 1 FROM corona.movimentos_remessa m WHERE m.remessa_id = ?)
                    OR EXISTS (SELECT 1 FROM corona.fechamentos_maleta f WHERE f.remessa_id = ? AND f.situacao = 'EM_ANDAMENTO')""",
                Boolean.class, remessaId, remessaId));
    }
}
