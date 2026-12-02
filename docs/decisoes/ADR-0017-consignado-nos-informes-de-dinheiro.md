# ADR-0017: O consignado ao cliente nos informes de dinheiro da dona

- **Status:** Proposto (01/12/2026, plano da issue #358). A inclusão do consignado foi decidida pelo responsável em 01/12/2026; os pontos marcados "dúvida da dona" seguem o padrão seguro descrito aqui até ela responder.
- **Data:** 01/12/2026
- **Origem:** revisão 3 (`docs/revisoes/revisao-3-01-12.md`, achado 1.2 e seção 2).
- **Especificação:** §12 (Resultado do período, lucro, vendas, contas a receber, recebimentos por forma, painel), §13 (conferência C13), §23.10 e §23.11.
- **Relacionados:** ADR-0006 (moedas), ADR-0012 (acerto antigo e caixa), ADR-0015 (DRE, lucro, painel, uma fórmula só), ADR-0016 (consignado ao cliente; item 15 dizia "os relatórios antigos continuam na Gestão, com os dados antigos"; este ADR muda isso só nos informes de dinheiro).

## Contexto

Desde a §23 (18/11/2026) a loja trabalha com o **consignado ao cliente**: o representante deixa peças com a cliente (nota DX), faz o **acerto da nota** (DV, VD = DX − DV, comissão da cliente pela meta da §23.13), recebe da cliente (recibo, que **não** entra no caixa da loja) e a dona fecha a maleta na volta (§23.10), cobrando do representante as faltas que escolher (`pendencias_da_maleta`) e lançando o que ele pagou (`pagamentos_cobranca_maleta`, que entra no caixa como `COBRANCA_DA_MALETA`).

Os informes de dinheiro da Gestão (Resultado do período e os registros dele, Lucro por produto, Lucro por representante, Vendas feitas e os outros relatórios de vendas, Parcelas a receber, Recebimentos por forma de pagamento e o "Vendido na semana" da tela inicial) leem só o fluxo antigo: `VendidoLiquido` (tabela `vendas`), `comissoes`/`acertos` (acerto da §7.4, escondido), `contas_receber` e `recebimentos_vendedor`. No cenário da revisão 3 (nota da Rosa acertada em R$ 1.200,00 e R$ 50,00 da cobrança da falta no caixa) todos mostram R$ 0,00 ou "nenhum".

## Decisão

### 1. Uma fonte só para o vendido: duas origens

O `VendidoLiquido` (a consulta única do vendido líquido, ADR-0015 itens 3 e 4) passa a ser a união de duas origens, com uma coluna nova `origem`:

- **`VENDA`**: as linhas de hoje, sem mudança nenhuma.
- **`NOTA`**: uma linha por item do acerto da nota (`itens_acerto_nota`) com peças vendidas (`qtd_dx > qtd_dv`):
  - `item_id` = id do item do acerto; `venda_id` = id do **acerto da nota** (cada acerto é um "evento de venda"; a nota pode ter um acerto estornado e outro ativo);
  - representante = `acertos_nota.vendedor_id`; cliente = `notas_consignado.cliente_id`; peça = `itens_acerto_nota.produto_id`;
  - `qtd_vendida` = `pecas` = `qtd_dx − qtd_dv`; `bruto` = `liquido` = `(qtd_dx − qtd_dv) × preco_unitario` (o preço da maleta, congelado); `desconto` = 0; `devolvido` = 0 e `qtd_devolvida` = 0 (o DV do consignado é peça que **não foi vendida**, não devolução de venda);
  - dia = **Dt. Acerto** (`acertos_nota.acertado_em`, dia de Brasília): a venda pela cliente só acontece no acerto (§23.6);
  - `status` = `CONCLUIDA` com o acerto ativo, `ESTORNADA` com `estornado_em` preenchido (o acerto estornado sai de todo total, como a venda estornada; aparece em "Vendas canceladas" com a data e o motivo do estorno);
  - cotação = a gravada no acerto (`acertos_nota.cotacao_id`, ADR-0006);
  - coluna nova `documento` = número da nota (`semana-sequência`), para a tela distinguir.

Assim o **Resultado do período** (Vendas, Receita líquida, Custo), o **Lucro por produto**, o **Lucro por representante**, a **curva ABC**, **Vendas feitas** e os demais relatórios de vendas e o bloco Vendas do **painel da semana** (que dá o "Vendido na semana" da tela inicial) contam o consignado **pela mesma consulta**, sem fórmula copiada.

### 2. Resultado do período (DRE), linha por linha

| Linha | Entra do consignado | Fonte | Dia |
| --- | --- | --- | --- |
| Vendas | VD de cada item do acerto ativo | item 1 | Dt. Acerto |
| (−) Devoluções e trocas | nada (DV não é devolução de venda) | — | — |
| (−) Custo das peças vendidas | peças vendidas × `CustoDaPeca` | item 1 + `CustoDaPeca` | Dt. Acerto |
| (−) Comissões | `acertos_nota.comissao` (comissão da cliente, gravada, decidida pela meta da §23.13) dos acertos ativos | `acertos_nota` | Dt. Acerto |
| (−) Perdas | toda falta do Fechamento da maleta (`Cobrar do representante` **e** `Perda da loja`), pelo custo | `pendencias_da_maleta` + `CustoDaPeca` | conclusão do fechamento (`fechamentos_maleta.concluido_em`) |
| (+) Cobrado do representante | valor das faltas `COBRAR_DO_REPRESENTANTE` (quantidade × preço da maleta) | `pendencias_da_maleta.valor` | conclusão do fechamento |
| (+/−) Outras entradas e despesas | **nada novo**: continuam só os lançamentos `MANUAL` | `lancamentos_caixa` | dia do lançamento |

Regime de competência (ADR-0015, item 2). **Nada é contado duas vezes:**

- O **recibo da cliente** (o que ela pagou ao representante) é pagamento de venda já contada em Vendas; não entra no resultado nem no caixa da loja.
- O **pagamento da cobrança da maleta** (R$ 50,00 no exemplo) entra no caixa com a origem `COBRANCA_DA_MALETA`, que o resultado **não** lê (só `MANUAL`); a falta cobrada já entrou inteira em "Cobrado do representante" no dia do fechamento.
- **Pendências anteriores** do acerto são débitos de notas anteriores, já contados no acerto delas.
- As peças da maleta saíram do estoque da loja no envio; a falta da maleta entra em Perdas pelo `pendencias_da_maleta` (a avaria e o inventário continuam vindo só de `movimentacoes_estoque`, e o movimento `PERDA` da maleta não é lido aqui).
- A **parte do representante** (o que ele fica do líquido) está fora do sistema (§23.1, item 2): o resultado **não** a desconta e a tela diz isso (dúvida da dona D1).

Os registros de cada linha (detalhamento) trazem a origem no texto: "Nota do consignado acertada", "Comissão da cliente na nota N", "Falta na maleta M (cobrada do representante)", "Falta na maleta M (perda da loja)", "Falta da maleta cobrada do representante".

### 3. Lucro por produto e por representante

Mesma consulta do item 1 (receita − custo). Por representante, a coluna Comissão soma a comissão do acerto antigo e a comissão das clientes das notas dele (a mesma subconsulta da linha Comissões). Perdas, cobrado e caixa continuam da loja e não se dividem.

### 4. Parcelas a receber (Cuotas a cobrar)

A lista de contas a receber passa a ter três origens (coluna nova `origem`):

- `CONTA` (as de hoje, sem mudança);
- `NOTA_CONSIGNADO`: um débito por acerto da nota ativo (devedor `CLIENTE`, parte = cliente, representante = o da nota, parcela 1 de 1, valor = `bruto`, pago = Σ `aplicacoes_recibo.valor`, em aberto = saldo, data = Dt. Acerto);
- `FALTA_DA_MALETA`: uma por falta `COBRAR_DO_REPRESENTANTE` (devedor `VENDEDOR`, parte = representante, parcela 1 de 1, valor = `pendencias_da_maleta.valor`, pago = Σ `pagamentos_cobranca_maleta.valor`, em aberto = a diferença, data = conclusão do fechamento).

A situação das duas novas é `ABERTA`, `PARCIAL` ou `PAGA` pela conta; **nunca `VENCIDA`**: o consignado não tem prazo de pagamento (§23.8), então elas ficam fora do total "Vencido" e da **Inadimplência**, que não muda (dúvida da dona D4).

### 5. Recebimentos por forma de pagamento (Cobros por forma de pago)

A lista passa a ter três origens (coluna e filtro novos `origem`):

- `REPRESENTANTE`: os recebimentos do vendedor de hoje (`recebimentos_vendedor`), sem mudança;
- `CLIENTE_DO_CONSIGNADO`: uma linha por forma de cada recibo (`formas_recibo_consignado`), no dia do pagamento (`pago_em`), pela cotação gravada no recibo; o recibo estornado ganha a linha oposta no dia do estorno (`estornado_em`, pela cotação vigente então), como o estorno do recebimento e do caixa;
- `COBRANCA_DA_MALETA`: cada pagamento da cobrança (`pagamentos_cobranca_maleta`, com os estornos negativos que já existem), no dia do pagamento, pela cotação vigente no fim daquele dia (a mesma do lançamento de caixa dele).

Formas novas no total: **Débito** e **Crédito** (só do recibo da cliente). Totais novos: **"Entrou no caixa da loja"** (origens `REPRESENTANTE` e `COBRANCA_DA_MALETA`, igual às entradas de caixa dessas origens no período) e **"Recebido pelo representante das clientes"** (`CLIENTE_DO_CONSIGNADO`, dinheiro que fica com ele até o acerto em dinheiro fora do sistema). O total geral soma os dois, mas a tela mostra os dois separados para não parecer que tudo entrou no caixa (dúvida da dona D5).

### 6. O que o acerto antigo mostra não muda

- O painel da semana continua lendo o acerto antigo nas linhas de Pedidos e nos blocos Acerto e Prévia. O bloco **Recebido no acerto** passa a pedir `origem=REPRESENTANTE`, para não mudar. Só o bloco **Vendas** (e o Total, que soma o bloco Vendas) passa a contar o consignado, porque lê a fonte do item 1.
- Relatórios de Acertos, Comissões (do vendedor), Pendências do acerto, Esperado e contado e Fluxo de caixa: sem mudança.

### 7. Moedas (ADR-0006)

Tudo continua gravado e somado em Real. Dólar e Guarani de cada linha pela cotação do dia do lançamento dela: a do acerto da nota (venda, custo e comissão), a vigente no fim do dia da conclusão do fechamento (perda e cobrado da maleta), a do recibo e a do pagamento da cobrança. Total em Dólar ou Guarani = soma das linhas convertidas; vazio se alguma linha não tem cotação.

### 8. Conferência C13 (rede de segurança)

Nova conciliação **C13 "Consignado nos informes"** na conferência do dinheiro (e na conferência diária): para cada acerto da nota ativo, a soma do vendido das linhas `NOTA` da fonte do item 1 é o `valor_vd` gravado e as peças são o `itens_vd`; o acerto estornado não tem linha `CONCLUIDA`; e o "Cobrado do representante" de cada fechamento concluído é a soma das faltas cobradas dele. O caixa da cobrança (um lançamento por pagamento) e o pago dentro do valor da falta já são conferidos pela C4 e pela C5. Só leitura, num retrato só.

### 9. Tela: período já preenchido

Os quatro informes do Financeiro que exigem período (Resultado do período, Registros do resultado, Lucro por produto e Lucro por representante) abrem com **o mês atual** (dia 1 até hoje, em Brasília) e não pedem nada ao servidor enquanto faltar o período (ou, nos Registros, a linha): mostram "Escolha de que dia até que dia" em vez do aviso vermelho. Nada muda no servidor (ele continua exigindo o período).

### 10. Sem migração

Tudo é leitura das tabelas que já existem (V050 a V063). Nenhuma tabela, coluna, gatilho ou rota nova; só campos e filtros novos nas respostas dos relatórios (OpenAPI e clientes gerados de novo). A última migração publicada continua sendo a V065.

## Consequências

### Boas

- A dona vê o dinheiro do consignado nos informes antes de usá-los; os números conferem com o caixa e com o Fechamento da maleta.
- Uma fórmula só continua valendo: a venda do consignado entra por uma origem nova da mesma consulta.
- Nada muda no Corona Vendas, no sync, no acerto nem no caixa; nada novo vai ao representante.

### Ruins ou custos

- O resultado mostra lucro maior do que o real enquanto a parte do representante ficar fora do sistema (a tela avisa).
- Um acerto da nota lançado com Dt. Acerto passada, ou estornado depois, muda o número de um período já visto (a mesma regra da venda estornada e da devolução, ADR-0015 item 2).
- O relatório de vendas passa a misturar duas origens; a coluna "De onde veio" mostra qual é qual.

## Alternativas consideradas

- **Linhas separadas no resultado** ("Vendas do consignado", "Comissão das clientes"): mais clara, mas muda a lista de linhas, a tela, os arquivos e os testes do acerto antigo. Descartada por ora; o detalhamento já mostra a origem.
- **Vendas = líquido (VD − comissão), sem linha de comissão:** esconde a comissão da cliente, que a dona quer ver (a meta decide 30% ou 40%).
- **Contar a venda na saída da nota:** a peça com a cliente ainda pode voltar; a venda só existe no acerto (§23.6).
- **Contar o que a cliente pagou (regime de caixa):** contaria duas vezes com o VD e misturaria dinheiro que está com o representante.
- **Contar a cobrança da maleta pelo pago (R$ 50,00), não pelo cobrado (R$ 120,00):** quebraria a competência e o paralelo com "faltas cobradas" do acerto antigo; o pago aparece nos Recebimentos e o que falta, nas Parcelas a receber.

## Dúvidas

- **Para a dona (padrão seguro em vigor até a resposta):**
  - **D1.** A parte do representante (o que ele fica) deve sair do resultado? Padrão: não sai; a tela avisa que o acerto em dinheiro com ele está fora do sistema.
  - **D2.** A venda do consignado conta no dia do acerto da nota (padrão) ou no dia em que a cliente levou as peças?
  - **D3.** A falta cobrada do representante conta no dia do fechamento pelo valor cobrado (padrão) ou só quando ele paga?
  - **D4.** O que a cliente ficou devendo tem prazo? Padrão: aparece em Parcelas a receber, sem prazo, nunca atrasado, fora da Inadimplência.
  - **D5.** O que a cliente pagou ao representante deve aparecer em Recebimentos? Padrão: aparece, separado do que entrou no caixa.
- **Para o responsável:** acerto da nota estornado sai do período original (padrão, como a venda estornada) ou entra como estorno no dia do estorno?
