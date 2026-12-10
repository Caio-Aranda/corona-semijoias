package br.com.coronasemijoias.api.relatorios;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.StringJoiner;
import java.util.function.BiFunction;

/**
 * A auditoria em palavras da loja (tarefa 8.9; glossário): o nome da ação, da área e de cada campo do antes e do depois. O que o
 * dicionário não conhece vira uma frase legível (sem sublinhado). Campo de senha, hash, token ou segredo NUNCA sai daqui, mesmo que
 * algum dia alguém o grave na auditoria.
 */
final class TextoDaAuditoria {

    private static final Map<String, String> ACOES = new LinkedHashMap<>();
    private static final Map<String, String> AREAS = new LinkedHashMap<>();
    private static final Map<String, String> CAMPOS = new LinkedHashMap<>();
    private static final Map<String, String> VALORES = new LinkedHashMap<>();

    static {
        acoes("USUARIO_CRIADO", "Usuário criado", "USUARIO_EDITADO", "Usuário alterado", "USUARIO_DESATIVADO", "Usuário inativado",
                "USUARIO_REATIVADO", "Usuário reativado", "SENHA_REDEFINIDA", "Senha redefinida",
                "REATIVADO", "Cadastro reativado", "INATIVADO", "Cadastro inativado",
                "PRODUTO_CRIADO", "Produto cadastrado", "PRECO_VENDA_ALTERADO", "Preço de venda alterado",
                "PRECO_CUSTO_ALTERADO", "Custo alterado", "ESTOQUE_MINIMO_ALTERADO", "Estoque mínimo alterado",
                "VENDA_REGISTRADA", "Venda registrada", "VENDA_ESTORNADA", "Venda cancelada",
                "DEVOLUCAO_REGISTRADA", "Devolução registrada", "DEVOLUCAO_CANCELADA", "Devolução cancelada",
                "DEVOLUCAO_MANTIDA", "Devolução mantida pela dona", "DEVOLUCAO_DESFEITA", "Devolução desfeita",
                "TROCA_REGISTRADA", "Troca registrada", "TROCA_CANCELADA", "Troca cancelada",
                "AUTORIZACAO_PEDIDA", "Autorização pedida", "AUTORIZACAO_APROVADA", "Autorização aprovada",
                "AUTORIZACAO_NEGADA", "Autorização negada", "AUTORIZACAO_VENCIDA", "Autorização vencida",
                "CREDITO_SEM_SALDO_NA_VENDA", "Crédito sem saldo na venda", "CREDITO_SEM_SALDO_MANTIDO", "Crédito sem saldo mantido",
                "CREDITO_TRANSFERIDO", "Crédito transferido",
                "REMESSA_RASCUNHO_CRIADO", "Maleta começada", "REMESSA_RASCUNHO_EXCLUIDO", "Maleta começada descartada",
                "REMESSA_ENVIADA", "Maleta enviada", "REMESSA_CANCELADA", "Maleta cancelada",
                "MALETA_PASSADA", "Maleta passada para outro representante",
                "MALETA_SEMANA_TROCADA", "Semana da maleta trocada",
                "MALETA_DEVOLUCAO_REGISTRADA", "Devolução de maleta registrada", "MALETA_DEVOLUCAO_DESFEITA", "Devolução de maleta desfeita",
                "MALETA_CONFERIDA", "Maleta conferida",
                "ACERTO_INICIADO", "Acerto iniciado", "ACERTO_DESISTIDO", "Acerto desfeito", "ACERTO_FECHADO", "Acerto fechado",
                "PENDENCIA_DECIDIDA", "Pendência decidida", "COMISSAO_ALTERADA", "Regra da comissão alterada",
                "GARANTIA_ALTERADA", "Garantia alterada", "SEMANA_FECHADA", "Semana fechada",
                "SEMANA_CRIADA_SOZINHA", "Semana criada pelo sistema",
                "COMPRA_REGISTRADA", "Compra registrada", "COMPRA_ESTORNADA", "Compra cancelada",
                "CONTAS_A_PAGAR_GERADAS", "Contas a pagar geradas", "CONTAS_A_PAGAR_CANCELADAS", "Contas a pagar canceladas",
                "PAGAMENTO_FORNECEDOR_REGISTRADO", "Pagamento ao fornecedor registrado",
                "PAGAMENTO_FORNECEDOR_ESTORNADO", "Pagamento ao fornecedor estornado",
                "RECEBIMENTO_CLIENTE_REGISTRADO", "Recebimento do cliente registrado",
                "RECEBIMENTO_CLIENTE_ESTORNADO", "Recebimento do cliente estornado",
                "RECEBIMENTO_VENDEDOR_REGISTRADO", "Recebimento do vendedor registrado",
                "RECEBIMENTO_VENDEDOR_ESTORNADO", "Recebimento do vendedor estornado",
                "LANCAMENTO_MANUAL_REGISTRADO", "Lançamento do caixa registrado", "LANCAMENTO_MANUAL_ESTORNADO", "Lançamento do caixa estornado",
                "CATEGORIA_DO_CAIXA_CRIADA", "Categoria do caixa criada", "CATEGORIA_DO_CAIXA_ALTERADA", "Categoria do caixa alterada",
                "INVENTARIO_INICIADO", "Contagem iniciada", "INVENTARIO_FECHADO", "Contagem fechada", "INVENTARIO_CANCELADO", "Contagem cancelada",
                "APARELHO_LIBERADO", "Computador liberado", "APARELHO_BLOQUEADO", "Computador bloqueado",
                "APARELHO_SUBSTITUIDO", "Computador trocado",
                "ENVIO_TENTADO_DE_NOVO", "Envio tentado de novo", "ENVIO_DESCARTADO", "Envio descartado",
                "QUARENTENA_GUARDADA", "Envio guardado à parte", "QUARENTENA_APROVADA", "Envio guardado aprovado",
                "QUARENTENA_DESCARTADA", "Envio guardado descartado",
                "CLIENTE_CRIADO_PELO_VENDEDOR", "Cliente cadastrado pelo vendedor", "CLIENTE_ALTERADO_PELO_VENDEDOR", "Cliente alterado pelo vendedor",
                "CLIENTE_VALOR_SUBSTITUIDO", "Dado do cliente substituído",
                "VENDEDOR_RESTRICAO_ALTERADA", "Restrição do vendedor alterada", "RESTRICAO_ALTERADA", "Restrição alterada");
        areas("produtos", "Produto", "usuarios", "Usuário", "vendas", "Venda", "devolucoes", "Devolução", "trocas", "Troca",
                "remessas", "Maleta", "acertos", "Acerto", "pendencias_acerto", "Pendência do acerto", "compras", "Compra",
                "contas_pagar", "Conta a pagar", "baixas_pagar", "Pagamento a fornecedor", "pagamentos_cliente", "Recebimento do cliente",
                "recebimentos_vendedor", "Recebimento do vendedor", "lancamentos_caixa", "Caixa", "categorias_caixa", "Categoria do caixa",
                "configuracoes", "Configuração", "semanas", "Semana", "inventarios", "Contagem do estoque",
                "movimentacoes_estoque", "Estoque", "autorizacoes_excecao", "Autorização", "creditos_cliente", "Crédito do cliente",
                "creditos_sem_saldo", "Crédito sem saldo", "dispositivos", "Computador", "sync_log", "Envio do computador",
                "envios_em_quarentena", "Envio guardado à parte", "clientes", "Cliente", "conferencias", "Conferência da maleta",
                "vendedores", "Vendedor", "restricoes", "Restrição", "pracas", "Praça", "categorias", "Categoria", "fornecedores", "Fornecedor");
        campos("preco_venda", "Preço de venda", "preco_custo", "Preço de custo", "estoque_minimo", "Estoque mínimo",
                "dentro_garantia", "Dentro da garantia", "valor_reembolsado", "Valor reembolsado", "valor_devolvido", "Valor devolvido",
                "valor_em_credito", "Valor em crédito", "valor_abatido", "Valor abatido", "forma_reembolso", "Forma do reembolso",
                "motivos_revisao", "Motivos da revisão", "situacao", "Situação", "status", "Situação", "ativo", "Ativo",
                "login", "Login", "nome", "Nome", "restricao", "Restrição", "bloqueia_remessa", "Bloqueia nova maleta",
                "desconto", "Desconto", "subtotal", "Subtotal", "total", "Total", "motivo", "Motivo", "destino", "Destino",
                "venda_id", "Venda", "credito_id", "Crédito", "autorizacao_id", "Autorização", "perfil", "Tipo de acesso",
                "vendedor_id", "Vendedor", "codigo", "Código", "descricao", "Descrição", "quantidade", "Quantidade", "valor", "Valor",
                "tipo", "Tipo", "forma", "Forma de pagamento", "registrada_pela_dona", "Registrada pela dona");
        // Códigos que o servidor passou a gravar depois (revisão 3, achado 1.7): sem isto a tela mostrava "Acerto nota registrado".
        acoes(
                "ACERTO_NOTA_REGISTRADO", "Acerto da nota registrado", "ACERTO_NOTA_ESTORNADO", "Acerto da nota estornado",
                "CATEGORIA_DO_CAIXA_INATIVADA", "Categoria do caixa inativada", "CATEGORIA_DO_CAIXA_REATIVADA", "Categoria do caixa reativada",
                "CLIENTE_ALTERADO_PELA_DONA", "Cliente alterado pela dona", "CLIENTE_CRIADO_PELA_DONA", "Cliente cadastrado pela dona",
                "COBRANCA_DA_MALETA_PAGA", "Cobrança da maleta paga", "COBRANCA_DA_MALETA_DESFEITA", "Cobrança da maleta desfeita",
                "COTACAO_LANCADA_PELA_DONA", "Cotação lançada pela dona", "CREDITO_SEM_SALDO_NAO_ACEITO", "Crédito sem saldo não aceito",
                "DEVOLUCAO_NAO_ACEITA", "Devolução não aceita", "ENVIO_REPETIDO_COM_OUTRO_CONTEUDO", "Envio repetido com outro conteúdo",
                "ESTOQUE_AJUSTADO", "Estoque ajustado", "MOVIMENTO_ESTORNADO", "Movimento de estoque estornado",
                "FECHAMENTO_DA_MALETA_INICIADO", "Fechamento da maleta iniciado", "FECHAMENTO_DA_MALETA_CONCLUIDO", "Fechamento da maleta concluído",
                "FOTO_DO_CLIENTE_TROCADA_PELA_DONA", "Foto do cliente trocada pela dona", "NOTA_CONSIGNADO_CRIADA", "Nota de saída criada",
                "NOTA_CONSIGNADO_REPOSICAO", "Reposição da nota registrada", "NOTA_CONSIGNADO_TROCA", "Troca da nota registrada",
                "NOTA_CONSIGNADO_REMARCADA", "Cobrança da nota remarcada", "PAGAMENTO_CONSIGNADO_LANCADO", "Pagamento do cliente lançado",
                "RECIBO_CONSIGNADO_ESTORNADO", "Pagamento do cliente estornado", "SEMANA_DO_VENDEDOR_ABERTA", "Semana do representante aberta",
                "USUARIO_LOGIN_TROCADO", "Nome de usuário trocado");
        areas(
                "acertos_nota", "Acerto da nota", "cotacoes", "Cotação",
                "fechamentos_maleta", "Fechamento da maleta", "notas_consignado", "Nota de saída",
                "pagamentos_cobranca_maleta", "Cobrança da maleta", "recibos_consignado", "Pagamento do cliente",
                "remarcacoes_nota", "Remarcação da nota", "reposicoes_nota", "Reposição da nota",
                "semanas_vendedor", "Semana do representante", "trocas_nota", "Troca da nota");
        campos(
                "semana_id", "Semana", "pedido_pelo_vendedor", "Pedido pelo representante",
                "maletas", "Maletas", "maletas_devolvidas_ao_estado_anterior", "Maletas devolvidas ao estado anterior",
                "vendido_bruto", "Vendido bruto", "descontos", "Descontos",
                "devolvido", "Devolvido", "vendido_liquido", "Vendido líquido",
                "comissao", "Comissão", "faltas_cobradas", "Faltas cobradas",
                "liquido", "Líquido", "percentual_comissao", "Percentual da comissão",
                "comissao_percentual", "Percentual da comissão", "meta_guarani", "Meta em guaranis",
                "vendido_para_meta_guarani", "Vendido para a meta (guaranis)", "pendencias", "Pendências",
                "credito_usado", "Crédito usado", "recebido_no_acerto", "Recebido no acerto",
                "ficou_devendo", "Ficou devendo", "pago_ao_vendedor", "Pago ao representante",
                "boleto", "Boleto", "maletas_passadas", "Maletas passadas",
                "sessoes_encerradas", "Sessões encerradas", "numero", "Número",
                "categoria_id", "Categoria", "data", "Data",
                "lancamento_id", "Lançamento", "fornecedor_id", "Fornecedor",
                "data_compra", "Data da compra", "itens", "Itens",
                "pendencia_id", "Pendência", "moeda", "Moeda",
                "valor_na_moeda", "Valor na moeda", "visto_vd", "VD visto na tela",
                "visto_comissao", "Comissão vista na tela", "visto_total_a_receber", "Total a receber visto na tela",
                "servidor_vd", "VD do sistema", "servidor_comissao", "Comissão do sistema",
                "servidor_total_a_receber", "Total a receber do sistema", "comissao_percentual_servidor", "Percentual do sistema",
                "comissao_percentual_informada", "Percentual informado", "nota_id", "Nota",
                "visto", "Visto na tela", "data_cobranca", "Data da cobrança",
                "produto_id", "Peça", "cliente_id", "Cliente",
                "remessa_id", "Maleta", "compra_id", "Compra",
                "parcelas", "Parcelas", "conta_id", "Conta",
                "situacao_da_conta", "Situação da conta", "pagamento_id", "Pagamento",
                "cancelado", "Cancelado", "contas", "Contas",
                "recebimento_id", "Recebimento", "conta_nova", "Conta nova",
                "dolar", "Dólar", "guaranis_por_real", "Guaranis por real",
                "banco_central_dolar", "Dólar do Banco Central", "banco_central_guaranis_por_real", "Guaranis por real do Banco Central",
                "aviso_de_diferenca", "Aviso de diferença", "valor_pedido", "Valor pedido",
                "valor_usado", "Valor usado", "observacao", "Observação",
                "credito_novo_id", "Crédito novo", "vendedor_destino_id", "Representante de destino",
                "autorizacao_invalida_id", "Autorização inválida", "alerta_valor_do_app", "Valor diferente do computador",
                "saldo", "Saldo", "escopo", "Escopo",
                "escopo_id", "Escopo", "pecas", "Peças",
                "ajustes", "Ajustes", "zerou_nao_lidos", "Zerou as não lidas",
                "devolucao_id", "Devolução", "nova_remessa_id", "Maleta nova",
                "excluida", "Excluída", "total_pecas", "Total de peças",
                "total_valor", "Valor total", "resultado", "Resultado",
                "resolucao", "Resolução", "venda_origem_id", "Venda de origem",
                "venda_nova_id", "Venda nova", "total_da_venda_nova", "Total da venda nova",
                "diferenca", "Diferença", "credito_em_aberto", "Crédito em aberto",
                "pago", "Pago", "credito_sem_saldo", "Crédito sem saldo",
                "pago_em_credito", "Pago em crédito", "troca_id", "Troca",
                "alerta_total_do_app", "Total diferente do computador", "cancelado_a_receber", "Cancelado a receber",
                "documento", "Documento", "telefone", "Telefone",
                "whatsapp", "WhatsApp", "observacoes", "Observações",
                "documento_tipo", "Tipo de documento", "data_nascimento", "Data de nascimento",
                "endereco_logradouro", "Rua", "endereco_numero", "Número da casa",
                "endereco_complemento", "Complemento", "endereco_bairro", "Bairro",
                "endereco_cidade", "Cidade", "endereco_uf", "Estado (UF)",
                "endereco_cep", "CEP", "indicado_por_cliente_id", "Indicada por (cliente)",
                "indicado_por_nome", "Indicada por", "como_conheceu", "Como conheceu",
                "outro_cliente_id", "Outro cliente", "divergencias", "Divergências",
                "bruto", "Bruto", "total_pago", "Total pago",
                "pecas_devolvidas", "Peças devolvidas", "faltas", "Faltas");
        valoresEmCaixaAlta(
                "ABERTA", "Aberta", "ABERTO", "Aberto",
                "ACEITA", "Aceita", "ACERTADA", "Acertada",
                "ACERTADO", "Acertado", "ACERTO", "Acerto",
                "ACERTO_A_FAVOR_DO_VENDEDOR", "Acerto a favor do representante", "ACIMA_DO_VALOR", "Acima do valor",
                "AJUSTE", "Ajuste", "AJUSTE_MANUAL", "Ajuste manual",
                "API", "Pessoa", "APROVADA", "Aprovada",
                "APROVADO", "Aprovado", "ARREPENDIMENTO", "Desistência",
                "ASSUMIDA_PELA_LOJA", "Assumida pela loja", "ATIVA", "Ativa",
                "ATIVO", "Ativo", "ATUALIZADO", "Atualizado",
                "AUTOMATICA", "Automática", "AVARIA", "Avaria",
                "BANCO_CENTRAL", "Banco Central", "BOLETO", "Boleto",
                "CANCELADA", "Cancelada", "CANCELADO", "Cancelado",
                "CANCELAMENTO", "Cancelamento", "CARTAO", "Cartão",
                "CATEGORIA", "Categoria", "CHEQUE", "Cheque",
                "CLIENTE", "Cliente", "COBRADA", "Cobrada",
                "COBRANCA_DA_MALETA", "Cobrança da maleta", "COBRAR_DO_REPRESENTANTE", "Cobrar do representante",
                "COMANDO", "Pelo servidor", "COMISSAO", "Comissão",
                "COMPRA", "Compra", "COM_DIFERENCA", "Com diferença",
                "CONCLUIDA", "Concluída", "CONCLUIDO", "Concluído",
                "CONFERIDA", "Conferida", "CREDITO", "Crédito",
                "CREDITO_SEM_SALDO", "Crédito sem saldo", "CREDITO_SEM_SALDO_NAO_ACEITO", "Crédito sem saldo não aceito",
                "CRIADO", "Criado", "DEBITO", "Débito",
                "DEFEITO", "Defeito", "DESCARTADO", "Descartado",
                "DESISTIDO", "Desistido", "DEVOLUCAO", "Devolução",
                "DEVOLUCAO_CLIENTE", "Devolução do cliente", "DEVOLUCAO_NAO_ACEITA", "Devolução não aceita",
                "DINHEIRO", "Dinheiro", "DOCUMENTO_FRENTE", "Frente do documento",
                "DOCUMENTO_VERSO", "Verso do documento", "DONA", "Dona",
                "EAN13", "EAN-13", "EM_ABERTO", "Em aberto",
                "EM_ACERTO", "Em acerto", "EM_ANDAMENTO", "Em andamento",
                "EM_REVISAO", "Em revisão", "ENCONTRADA", "Encontrada",
                "ENTRADA", "Entrada", "ENVIADA", "Enviada",
                "ESTORNADA", "Estornada", "ESTORNO", "Estorno",
                "ESTORNO_PAGAMENTO", "Estorno de pagamento", "ESTORNO_RECEBIMENTO", "Estorno de recebimento",
                "ESTORNO_REEMBOLSO", "Estorno de reembolso", "ESTORNO_VENDA", "Estorno de venda",
                "FALHOU", "Falhou", "FALTA", "Falta",
                "FECHADA", "Fechada", "FECHADO", "Fechado",
                "FORA_DO_PRAZO", "Fora do prazo", "FORNECEDOR", "Fornecedor",
                "FOTOS", "Fotos", "GUARDADO", "Guardado",
                "INTEIRO", "Inteiro", "INVENTARIO", "Contagem do estoque",
                "JA_EXISTIA", "Já existia", "LOJA", "Loja",
                "MALETA", "Maleta", "MANTIDA", "Mantida",
                "MANUAL", "Manual", "NAO_ACEITA", "Não aceita",
                "NEGADA", "Negada", "NORMAL", "Normal",
                "NOTA", "Nota", "NOVA", "Nova",
                "OUTRO", "Outro", "PAGA", "Paga",
                "PAGAMENTO", "Pagamento", "PAGAMENTO_FORNECEDOR", "Pagamento a fornecedor",
                "PARCIAL", "Parcial", "PEDIDA", "Pedida",
                "PENDENTE", "Pendente", "PERDA", "Perda",
                "PERDA_DA_LOJA", "Perda da loja", "PIX", "Pix",
                "PLANILHA", "Planilha", "RASCUNHO", "Rascunho",
                "RECEBIMENTO_VENDEDOR", "Recebimento do representante", "RECIBO", "Recibo",
                "RECUSADA", "Recusada", "RECUSADO", "Recusado",
                "REEMBOLSO", "Reembolso", "REGISTRADA", "Registrada",
                "REMARCADO", "Remarcado", "REMESSA", "Maleta",
                "REPOSICAO", "Reposição", "SAIDA", "Saída",
                "SEM_DIFERENCA", "Sem diferença", "TAMANHO", "Tamanho",
                "TODOS", "Todos", "TRANSFERENCIA", "Transferência",
                "TROCA", "Troca", "TROCA_ENTRADA", "Entrada da troca",
                "TROCA_SAIDA", "Saída da troca", "TROCA_SENHA", "Troca de senha",
                "TROCA_VOLTA", "Volta da troca", "USADA", "Usada",
                "USO", "Uso", "UTILIZADO", "Utilizado",
                "VENCIDA", "Vencida", "VENDA", "Venda",
                "VENDEDOR", "Representante", "A_PRAZO", "A prazo",
                "SUBSTITUIDO", "Trocado por outro");
    }

    private TextoDaAuditoria() {
    }

    private static void acoes(String... pares) {
        preencher(ACOES, pares);
    }

    private static void areas(String... pares) {
        preencher(AREAS, pares);
    }

    private static void campos(String... pares) {
        preencher(CAMPOS, pares);
    }

    private static void valoresEmCaixaAlta(String... pares) {
        preencher(VALORES, pares);
    }

    private static void preencher(Map<String, String> mapa, String... pares) {
        for (int i = 0; i < pares.length; i += 2) {
            mapa.put(pares[i], pares[i + 1]);
        }
    }

    /** O nome da ação em palavras da loja. */
    static String acao(String codigo) {
        String conhecido = ACOES.get(codigo);
        return conhecido != null ? conhecido : frase(codigo);
    }

    /** A área (o tipo de registro) em palavras da loja. */
    static String area(String tabela) {
        String conhecido = AREAS.get(tabela);
        return conhecido != null ? conhecido : frase(tabela);
    }

    /** O antes ou o depois em texto ("Campo: valor; Campo: valor"), sem nomes de registro: só o que a tela sabe dizer sem consulta. */
    static String dosCampos(Map<String, Object> campos) {
        return dosCampos(campos, (chave, id) -> null);
    }

    /**
     * O antes ou o depois em texto ("Campo: valor; Campo: valor"); vazio vira {@code null}. Nunca devolve senha, hash nem token.
     * Campo que guarda o id de outro registro ({@code nota_id}, {@code cliente_id}...) mostra o nome ou o número dele, achado por
     * {@code nomeDoId(chave, id)}; sem nome, o campo some (nunca aparece um UUID). Campo técnico (hash, formato, computador) também some.
     */
    static String dosCampos(Map<String, Object> campos, BiFunction<String, String, String> nomeDoId) {
        if (campos == null) {
            return null;
        }
        StringJoiner junta = new StringJoiner("; ");
        for (Map.Entry<String, Object> e : campos.entrySet()) {
            String chave = e.getKey();
            if (secreto(chave) || tecnico(chave)) {
                continue;
            }
            String texto;
            if (ehId(chave)) {
                String nome = e.getValue() == null ? null : nomeDoId.apply(chave, String.valueOf(e.getValue()));
                if (nome == null) {
                    continue;
                }
                texto = nome;
            } else {
                texto = valor(e.getValue());
            }
            String nome = CAMPOS.get(chave);
            junta.add((nome != null ? nome : frase(chave)) + ": " + texto);
        }
        return junta.length() == 0 ? null : junta.toString();
    }

    /** O campo guarda o id de outro registro (termina em {@code _id}). */
    static boolean ehId(String chave) {
        return chave.endsWith("_id");
    }

    /** Campo que só serve ao sistema: nada que uma pessoa leiga leia na auditoria. */
    static boolean tecnico(String chave) {
        String c = chave.toLowerCase(Locale.ROOT);
        return c.endsWith("_hash") || c.equals("formato") || c.equals("dispositivo_id") || c.equals("estorno_id") || c.equals("estorna_id");
    }

    static boolean secreto(String chave) {
        String c = chave.toLowerCase(Locale.ROOT);
        return c.contains("senha") || c.contains("hash") || c.contains("token") || c.contains("segredo");
    }

    private static String valor(Object v) {
        if (v == null) {
            return "sem valor";
        }
        if (v instanceof Boolean b) {
            return b ? "Sim" : "Não";
        }
        if (v instanceof Iterable<?> lista) {
            StringJoiner j = new StringJoiner(", ");
            for (Object o : lista) {
                j.add(valor(o));
            }
            return j.toString();
        }
        if (v instanceof Map<?, ?> m) {
            StringJoiner j = new StringJoiner(", ");
            for (Map.Entry<?, ?> e : m.entrySet()) {
                String chave = String.valueOf(e.getKey());
                if (!secreto(chave)) {
                    String nome = CAMPOS.get(chave);
                    j.add((nome != null ? nome : frase(chave)) + " " + valor(e.getValue()));
                }
            }
            return j.toString();
        }
        String texto = String.valueOf(v);
        // Só as palavras conhecidas (situação, forma, tipo) viram texto da loja; um código digitado, como "ANEL01", fica como veio.
        String conhecido = VALORES.get(texto);
        return conhecido != null ? conhecido : texto;
    }

    /** "ACAO_NOVA" ou "campo_novo" viram "Acao nova" e "Campo novo". */
    private static String frase(String bruto) {
        if (bruto == null || bruto.isBlank()) {
            return "";
        }
        String s = bruto.replace('_', ' ').toLowerCase(Locale.ROOT).strip();
        return s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1);
    }
}
