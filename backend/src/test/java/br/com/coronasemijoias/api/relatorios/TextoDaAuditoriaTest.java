package br.com.coronasemijoias.api.relatorios;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** O antes e o depois da auditoria em texto da loja (tarefa 8.9): nome do campo do glossário, sem senha, hash nem token. */
class TextoDaAuditoriaTest {

    @Test
    void camposConhecidosUsamONomeDaLojaEOsDesconhecidosViramFrase() {
        Map<String, Object> campos = new LinkedHashMap<>();
        campos.put("preco_venda", "12.50");
        campos.put("estoque_minimo", 3);
        campos.put("dentro_garantia", false);
        campos.put("campo_novo_qualquer", "x");
        assertThat(TextoDaAuditoria.dosCampos(campos))
                .isEqualTo("Preço de venda: 12.50; Estoque mínimo: 3; Dentro da garantia: Não; Campo novo qualquer: x");
    }

    @Test
    void campoSecretoNuncaSai() {
        Map<String, Object> campos = new LinkedHashMap<>();
        campos.put("login", "ana");
        campos.put("senha_hash", "$2a$10$xxxxxxxx");
        campos.put("senha", "123");
        campos.put("senhaTemporaria", "abc");
        campos.put("refresh_token", "t");
        campos.put("segredo", "s");
        assertThat(TextoDaAuditoria.dosCampos(campos)).isEqualTo("Login: ana");
    }

    @Test
    void vazioENuloENumeroEListaEBooleano() {
        assertThat(TextoDaAuditoria.dosCampos(null)).isNull();
        assertThat(TextoDaAuditoria.dosCampos(Map.of())).isNull();
        Map<String, Object> campos = new LinkedHashMap<>();
        campos.put("restricao", null);
        campos.put("ativo", true);
        campos.put("motivos_revisao", java.util.List.of("A", "B"));
        assertThat(TextoDaAuditoria.dosCampos(campos)).isEqualTo("Restrição: sem valor; Ativo: Sim; Motivos da revisão: A, B");
    }

    @Test
    void acaoETabelaEmPalavrasDaLoja() {
        assertThat(TextoDaAuditoria.acao("PRECO_VENDA_ALTERADO")).isEqualTo("Preço de venda alterado");
        assertThat(TextoDaAuditoria.acao("ACAO_NOVA_QUE_NAO_CONHECEMOS")).isEqualTo("Acao nova que nao conhecemos");
        assertThat(TextoDaAuditoria.area("devolucoes")).isEqualTo("Devolução");
        assertThat(TextoDaAuditoria.area("tabela_nova")).isEqualTo("Tabela nova");
    }

    @Test
    void idViraNomeOuSomeEUuidNuncaAparece() {
        Map<String, Object> campos = new LinkedHashMap<>();
        campos.put("nota_id", "11111111-1111-1111-1111-111111111111");
        campos.put("cliente_id", "22222222-2222-2222-2222-222222222222");
        campos.put("estorno_id", "33333333-3333-3333-3333-333333333333");
        campos.put("foto_hash", "abc123");
        campos.put("bruto", "720.00");
        String texto = TextoDaAuditoria.dosCampos(campos, (chave, id) -> "nota_id".equals(chave) ? "0000047-01" : null);
        assertThat(texto).isEqualTo("Nota: 0000047-01; Bruto: 720.00");
    }

    @Test
    void situacoesEFormasEmCaixaAltaViramTextoDaLojaMasCodigoDigitadoFicaComoVeio() {
        Map<String, Object> campos = new LinkedHashMap<>();
        campos.put("status", "EM_ACERTO");
        campos.put("forma", "DINHEIRO");
        campos.put("codigo", "ANEL01");
        campos.put("total_pecas", 3);
        assertThat(TextoDaAuditoria.dosCampos(campos))
                .isEqualTo("Situação: Em acerto; Forma de pagamento: Dinheiro; Código: ANEL01; Total de peças: 3");
    }

    @Test
    void acoesEAreasDoConsignadoTemTextoDaLoja() {
        assertThat(TextoDaAuditoria.acao("ACERTO_NOTA_REGISTRADO")).isEqualTo("Acerto da nota registrado");
        assertThat(TextoDaAuditoria.acao("COBRANCA_DA_MALETA_PAGA")).isEqualTo("Cobrança da maleta paga");
        assertThat(TextoDaAuditoria.acao("FECHAMENTO_DA_MALETA_CONCLUIDO")).isEqualTo("Fechamento da maleta concluído");
        assertThat(TextoDaAuditoria.area("fechamentos_maleta")).isEqualTo("Fechamento da maleta");
        assertThat(TextoDaAuditoria.area("notas_consignado")).isEqualTo("Nota de saída");
    }
}
