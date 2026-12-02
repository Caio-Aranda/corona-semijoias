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
- **Para o responsável:** acerto da nota estornado sai do período original (padrão, como a venda estornada) ou entra como estorno no dia do estorno? **Respondida em 02/12/2026: entra como estorno no dia do estorno (ver o adendo abaixo).**

## Adendo de 02/12/2026: o acerto da nota estornado entra como estorno no dia do estorno (issue #378)

- **Origem:** resposta do responsável (02/12/2026) à dúvida "Para o responsável" acima. Continuação da issue #358.
- **O que muda:** o item 1 dizia que o acerto estornado fica `ESTORNADA` e sai de todo total, como a venda estornada (o período original mudava). Agora o acerto da nota estornado **continua contado no dia do acerto** e **entra como estorno no dia do estorno**. Um mês já fechado continua igual. O resto deste ADR vale como está.
- **Especificação:** §12 ("Acerto da nota desfeito"), §13 (C13) e §22 (v1.45).

### A1. Na consulta do vendido líquido (`VendidoLiquido`)

A origem `NOTA` passa a ter duas partes, e a fonte ganha duas colunas: `estorno` (verdadeiro só na linha de estorno) e `dia_do_custo` (o dia cujo custo vale para a linha).

- **Linha do acerto:** uma por item com peças vendidas de **todo** acerto da nota não excluído, estornado ou não; `status` sempre `CONCLUIDA`; dia = Dt. Acerto; `estornada_em` e `motivo_estorno` preenchidos quando o acerto foi estornado (só para a tela mostrar quando foi desfeito); `estorno` = falso; `dia_do_custo` = Dt. Acerto.
- **Linha do estorno:** uma por item com peças vendidas de cada acerto da nota estornado. `item_id` = `md5(id do item || 'estorno')::uuid` (a convenção que o recibo estornado já usa nos Recebimentos); `venda_id` = o id do acerto (o mesmo da linha do acerto: o estorno desfaz aquele evento de venda); `status` = `CONCLUIDA` (entra nos totais); `vendida_em` = `estornado_em`; dia = dia de Brasília de `estornado_em`; `qtd_vendida`, `pecas`, `bruto` e `liquido` com o sinal trocado; desconto e devolvido zero; `estorno` = verdadeiro; `dia_do_custo` = Dt. Acerto; **cotação = a gravada no acerto** (`acertos_nota.cotacao_id`).
- A origem `VENDA` não muda (`estorno` = falso, `dia_do_custo` = dia da venda). A venda estornada continua `ESTORNADA` e fora de todo total, no período dela.

**Por que a cotação do acerto (ADR-0006):** o ADR-0006 (item 15, adendo de 23/11/2026) diz que quem grava `cotacao_id` "continua com a sua para sempre". O estorno do acerto da nota não é um lançamento novo com valor próprio: é a marca de estorno no mesmo registro (`acertos_nota.estornado_em`, `estorno_id`, `motivo_estorno`), que não tem cotação própria. O valor desfeito é exatamente o que foi lançado com a cotação gravada, então converte por ela. Assim o par acerto + estorno soma zero em Real, em Dólar e em Guarani: o mês do estorno não ganha nem perde dinheiro "de câmbio", e a soma dos dois meses é igual ao período que cobre os dois. O arredondamento de cada linha é simétrico (`round` do PostgreSQL afasta do zero), então `round(−x/t) = −round(x/t)` e o par zera também nas moedas. O recibo estornado junto com o acerto continua como está (linha oposta pela cotação vigente no momento do estorno), porque é dinheiro que andou, como o estorno do caixa: o par do recibo pode não zerar em Dólar e Guarani.

**Por que o custo do dia do acerto:** o custo da peça muda com a compra (`CustoDaPeca`, último custo até o dia). Se a linha do estorno usasse o custo do dia do estorno, uma compra entre o acerto e o estorno deixaria o par do custo diferente de zero (lucro aparecendo do nada). As perdas já usam a mesma separação (`dia` e `dia_do_custo`).

### A2. Resultado do período, linha por linha

| Linha | O estorno do acerto da nota | Dia |
| --- | --- | --- |
| Vendas | o VD de cada item, negativo | dia do estorno |
| (−) Devoluções e trocas | nada | — |
| (−) Custo das peças vendidas | peças × custo do dia do acerto, negativo | dia do estorno |
| (−) Comissões | `acertos_nota.comissao`, negativa (uma linha por acerto, não por peça), pela cotação do acerto | dia do estorno |
| (−) Perdas, (+) Cobrado, caixa | nada (o estorno do acerto não mexe no Fechamento da maleta nem no caixa) | — |

O estorno entra em **Vendas** e não em **Devoluções e trocas** porque: (a) a devolução é a volta de peças de uma venda feita e abate o **mês da venda** (ADR-0015, item 2); o estorno desfaz o próprio evento de venda e, pela decisão, cai no mês do estorno; pôr o estorno em Devoluções misturaria duas regras de dia numa linha só; (b) a venda estornada do Corona Vendas também sai de Vendas, nunca de Devoluções; (c) o DV do consignado já ficou fora de Devoluções (item 1), e o estorno do acerto desfaz VD, não DV.

"Peças com custo do cadastro" do resultado conta só as linhas que não são estorno (a peça vendida com custo estimado; a linha do estorno repete um custo já avisado no mês do acerto) e nunca fica negativa.

### A3. Lucro por produto e por representante

Mesma consulta: a peça e o representante têm, no mês do estorno, receita, custo e lucro negativos; por representante, a comissão da cliente negativa (a mesma subconsulta da linha Comissões). A margem fica vazia quando a receita não é positiva (regra que já existe).

### A4. Relatórios de vendas, curva ABC e painel

- **Vendas feitas** (e "Feitas e canceladas"): a linha do estorno aparece no dia do estorno, com valores negativos e a situação **Acerto desfeito**, e entra nos totais; a linha do acerto continua no dia do acerto, como feita, com a data em que foi desfeito. Novo total **Acertos de nota desfeitos** (só as linhas de estorno).
- **Vendas canceladas:** as vendas estornadas (como antes: no dia da venda, fora do total, total "Vendas canceladas (fora do total)") e as linhas de estorno do acerto da nota (no dia do estorno), com o total à parte **Acertos de nota desfeitos (já descontados no mês em que foram desfeitos)**. O acerto estornado **não** aparece mais como cancelado no mês do acerto.
- **Agrupados** (por representante, praça, cliente, peça, categoria, dia, rankings e ticket médio): o estorno entra no vendido, nas peças e no líquido do grupo; a **quantidade de vendas** conta só as linhas que não são estorno; o ticket médio fica vazio quando a quantidade é zero (e a ordem pelo ticket não pode dividir por zero).
- **Curva ABC:** hoje só entram peças com vendido líquido positivo. Passa a entrar também a peça com vendido líquido **negativo** no período (zero continua fora): ela fica no fim, **fora da curva** (sem classe, sem percentual e sem acumulado), e o total geral dos percentuais e das classes continua sendo só o das peças positivas. Novo total **Fora da curva**. Assim o total "Vendido líquido" da curva continua igual ao dos outros relatórios em todo período.
- **Painel da semana:** o bloco Vendas (e o Total) continua saindo de Vendas feitas; o estorno entra negativo na semana do estorno; a quantidade de vendas do bloco é a de Vendas feitas menos as linhas de estorno.

### A5. O que não muda

- **Parcelas a receber:** mostra o que se deve hoje, não um período; o débito do acerto estornado deixa de existir, como antes.
- **Recebimentos por forma de pagamento:** já tinha a linha oposta do recibo estornado no dia do estorno.
- **Caixa e Fluxo de caixa:** o estorno do acerto da nota não lança nada no caixa; o resultado continua lendo só o caixa `MANUAL`.
- **A venda estornada do Corona Vendas** continua saindo do período dela (`status = 'ESTORNADA'`), e a devolução continua abatendo o mês da venda. O precedente de "estorno no período em que acontece" já existia para a comissão do acerto antigo (`comissoes.tipo = 'ESTORNO'`, contada no dia do fechamento do acerto que a processou, não no da comissão original) e para o caixa e os recebimentos; o vendido da venda estornada nunca seguiu essa regra e continua assim. Mudar a venda fica para outra decisão, se o responsável quiser.
- Os relatórios operacionais do consignado (§23.11), os débitos da cliente, a semana do representante e o Fechamento da maleta continuam olhando só o acerto ativo.
- Sem migração, sem rota nova; campos novos nas respostas (`estorno` na linha da venda; a classe da curva pode vir vazia; totais novos), com os clientes gerados de novo.

### A6. Conferência C13

Para cada acerto da nota não excluído (estornado ou não): a soma das linhas do acerto (`origem = 'NOTA'`, não estorno) é o `valor_vd` e as peças são o `itens_vd`; o acerto ativo não tem linha de estorno; o acerto estornado tem as linhas de estorno e a soma delas é `−valor_vd` e `−itens_vd` (o par soma zero); a comissão da cliente nos informes é a `comissao` gravada no acerto e, no estornado, o estorno da comissão é `−comissao`. A parte do cobrado do Fechamento da maleta não muda. A contagem do que foi conferido continua a mesma (acertos da nota mais fechamentos concluídos).

### A7. Exemplo (cotação US$ 1 = R$ 5,00 e Gs. 1 = R$ 0,001 até março; R$ 4,00 e R$ 0,0008 desde 01/04)

Nota da Rosa com 8 colares (R$ 150,00; custo 40,00). Acerto em 10/03: VD 1.200,00, comissão 40% = 480,00. Estorno em 05/04. Acerto refeito em 06/04 com 2 colares devolvidos: VD 900,00 (6 peças), comissão 360,00.

| | Março | Abril | Março e abril juntos |
| --- | --- | --- | --- |
| Vendas | 1.200,00 (US$ 240,00; Gs. 1.200.000) | −300,00 (US$ −15,00; Gs. −75.000) | 900,00 (US$ 225,00; Gs. 1.125.000) |
| Custo | 320,00 | −80,00 | 240,00 |
| Comissões | 480,00 | −120,00 | 360,00 |
| Resultado | 400,00 (US$ 80,00; Gs. 400.000) | −100,00 (US$ −5,00; Gs. −25.000) | 300,00 (US$ 75,00; Gs. 375.000) |

Abril = estorno pela cotação do acerto de março (−1.200,00 = US$ −240,00) mais o acerto novo pela cotação de abril (900,00 = US$ 225,00). Sem o acerto refeito, abril teria Vendas −1.200,00, Custo −320,00, Comissões −480,00 e Resultado −400,00 (US$ −80,00; Gs. −400.000), e os dois meses juntos dariam zero nas três moedas.

### Consequências do adendo

- **Boas:** um mês fechado não muda mais por causa de um acerto da nota desfeito depois; o estorno fica visível no mês em que aconteceu, com data, motivo e número da nota; a soma dos meses é igual ao período inteiro.
- **Ruins:** um mês pode ter vendido, custo, lucro ou comissão negativos (peça ou representante só com estorno); a venda estornada do Corona Vendas e o acerto da nota estornado seguem regras de dia diferentes, e a tela de Vendas canceladas precisa dizer isso; a Dt. Acerto lançada no passado continua mudando um período já visto (isso não é estorno e não muda).

### Alternativas consideradas no adendo

- **Cotação do dia do estorno na linha negativa:** seguiria a "cotação do dia do lançamento", mas o par deixaria resto em Dólar e Guarani (no exemplo, US$ −300,00 em vez de US$ −240,00, e os dois meses juntos dariam US$ −60,00 de venda que não existiu). Descartada.
- **Estorno em "Devoluções e trocas":** misturaria a regra do mês da venda com a do mês do estorno numa linha só. Descartada.
- **Mudar também a venda estornada do Corona Vendas:** fora da decisão (o vendedor só estorna no mesmo dia; depois, só a dona). Fica como está.
