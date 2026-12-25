# Progresso

Atualizado pela implementadora ao fim de cada tarefa: o que foi feito, o que ficou pendente e as decisões tomadas.

## Fase 0

### Plano da Fase 0

Lista oficial, aprovada pelo responsável. Os ADRs e as tarefas usam estes números e títulos.

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 1 | docs: registrar na especificação as decisões da Fase 0 (PR 1) | Concluída · [detalhe](progresso/fase-0.md#tarefa-1-especificação-v11-com-as-decisões-da-fase-0) |
| 2 | docs: glossário da interface (PR 2) | Concluída · [detalhe](progresso/fase-0.md#tarefa-2-glossário-da-interface-e-especificação-v12) |
| 2.1 | docs: decisões do responsável, especificação v1.3 e glossário (PR 3) | Concluída · [detalhe](progresso/fase-0.md#tarefa-21-decisões-do-responsável-especificação-v13-e-glossário) |
| 3 | docs: ADRs de fundação | Concluída (PR 4) · [detalhe](progresso/fase-0.md#tarefa-3-adrs-de-fundação) |
| 4 | chore: esqueleto do monorepo e higiene do repositório (npm workspaces, TS, ESLint, Prettier, .gitignore, .gitattributes, .env.example, modelo de PR, README) | Concluída (PR 5) · [detalhe](progresso/fase-0.md#tarefa-4-esqueleto-do-monorepo) |
| 5 | chore(infra): Docker Compose com PostgreSQL de desenvolvimento | Concluída (PR 6) · [detalhe](progresso/fase-0.md#tarefa-5-postgresql-de-desenvolvimento) |
| 6 | feat(backend): esqueleto Spring Boot 4.1.x com Flyway, OpenAPI e Testcontainers (UTC, erros em português, grupos dona/vendedor no OpenAPI) | Concluída (PR 7) · [detalhe](progresso/fase-0.md#tarefa-6-esqueleto-do-backend) |
| 7 | ci: GitHub Actions e Dependabot | Concluída (PR 8) · [detalhe](progresso/fase-0.md#tarefa-7-ci-e-dependabot) |
| 8 | feat(backend): convenções do schema e sync_seq seguro (gatilho, pull com limite seguro, utilitário de dinheiro HALF_UP, teste de convenções, testes de concorrência e de estresse) | Concluída (PR 12) · [detalhe](progresso/fase-0.md#tarefa-8-convenções-do-schema-e-sync_seq-seguro) |
| 8.1 | docs: três moedas e cotação diária (especificação v1.5, ADR-0006, glossário, CLAUDE.md) | Concluída (PR 13) · [detalhe](progresso/fase-0.md#tarefa-81-três-moedas-e-cotação-diária-só-documentos) |
| 9 | feat(auth): usuários, perfis e login com JWT (perfis extensíveis, rotas por perfil, primeiro admin pelo .env) | Concluída (PR 14) · [detalhe](progresso/fase-0.md#tarefa-9-usuários-perfis-e-login-com-jwt) |
| 10 | feat(auth): a dona cria usuários e redefine a senha temporária (troca obrigatória, regras da senha) | Concluída (PR 15) · [detalhe](progresso/fase-0.md#tarefa-10-a-dona-cria-usuários-e-redefine-a-senha-temporária) |
| 11 | feat(auth): sessão longa, limite de tentativas e registro de acessos (refresh com rotação, identificador do aparelho, bloqueio 5/15, prazo offline guardado) | Concluída (PR 16) · [detalhe](progresso/fase-0.md#tarefa-11-sessão-longa-limite-de-tentativas-e-registro-de-acessos) |
| 12 | feat(api): versão mínima e tipo de app (cabeçalhos; o tipo é conveniência, não segurança) | Concluída (PR 18) · [detalhe](progresso/fase-0.md#tarefa-12-versão-mínima-e-tipo-de-app) |
| 13 | feat(api-client): clientes gerados do OpenAPI, um da dona e um do vendedor | Concluída (PR 19) · [detalhe](progresso/fase-0.md#tarefa-13-clientes-gerados-do-openapi) |
| 14 | feat(ui): tema da marca e componentes base em packages/ui | Concluída (PR 20) · [detalhe](progresso/fase-0.md#tarefa-14-tema-e-componentes-base) |
| 15 | feat(owner-app): Corona Gestão com login e tela inicial | Concluída (PR 21) · [detalhe](progresso/fase-0.md#tarefa-15-corona-gestão-com-login-e-tela-inicial) |
| 16 | feat(seller-app): Corona Vendas com login online e barreira contra código da dona | Concluída (PR 22) · [detalhe](progresso/fase-0.md#tarefa-16-corona-vendas-com-login-online-e-barreira-contra-código-da-dona) |
| 17 | chore: VS Code, comando único de setup e roteiro do teste de uso | Concluída (PR 23) · [detalhe](progresso/fase-0.md#tarefa-17-vs-code-setup-e-roteiro-do-teste-de-uso) |
| 18 | spike: SQLCipher no Electron dentro do monorepo (tempo limitado, gera o ADR-0005) | Concluída (PR 24) · [detalhe](progresso/fase-0.md#tarefa-18-spike-do-sqlcipher-no-electron) |
| 19 | feat(backend): cotações do Banco Central (tabela `cotacoes`, busca diária, conversão para Dólar e Guarani, aviso de falha; ADR-0006). Antes da Fase 1. Sem rota nem tela, por isso não depende das tarefas 9 a 18 | Concluída (PR 25) · [detalhe](progresso/fase-0.md#tarefa-19-cotações-do-banco-central) |

**Fase 0 concluída** (tarefas 1 a 19). A próxima é a Fase 1.


## Fase 1

### Plano da Fase 1

Cadastros da dona (§15). Segue o mesmo formato da Fase 0. O código das etiquetas está no [ADR-0007](decisoes/ADR-0007-codigos-das-etiquetas.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 1.1 | docs: plano da Fase 1 e códigos das etiquetas | Concluída (PR 27) |
| 1.2 | backend: fornecedores, categorias, praças, semanas, restrições e clientes (migração, regras, rotas da dona, testes) | Concluída (PR 28) · [detalhe](progresso/fase-1.md#tarefa-12-cadastros-básicos-backend) |
| 1.3 | backend: vendedor completo (tabelas filhas, limite, restrição, comissão, praça, documentos como arquivos) + FK `usuarios.vendedor_id` + CHECK "VENDEDOR tem vendedor_id" + vendedor de demonstração com cadastro | Concluída (PR 29) · [detalhe](progresso/fase-1.md#tarefa-13-vendedor-completo-backend) |
| 1.4 | backend: usuários da dona (listar, editar, desativar revogando as famílias de sessão), auditoria "pelo servidor" na redefinição de senha, teste das palavras proibidas do glossário contra as mensagens da API | Concluída (PR 30) · [detalhe](progresso/fase-1.md#tarefa-14-usuários-da-dona-auditoria-e-teste-do-glossário-backend) |
| 1.5 | backend: produtos, `produtos_custos` e `produto_codigos` (regras do código, ADR-0007), rotas da dona | Concluída (PR 31) · [detalhe](progresso/fase-1.md#tarefa-15-produtos-custos-e-códigos-backend) |
| 1.6 | backend: fotos de produto (arquivos, três tamanhos, importação em massa) e relatório de produtos sem foto | Concluída (PR 32) · [detalhe](progresso/fase-1.md#tarefa-16-fotos-de-produto-backend) |
| 1.7 | backend: rota da cotação do dia e do aviso de falha (`AvisoDeCotacao`) | Concluída (PR 33) · [detalhe](progresso/fase-1.md#tarefa-17-rota-da-cotação-do-dia-e-dos-avisos-backend) |
| 1.8 | owner-app: base de navegação e listas, telas de usuários (senha temporária mostrada uma vez), cotação em Real/Dólar/Guarani e aviso em "O que precisa da sua atenção", mitigação das 3 falhas de renovação sem internet | Concluída (PR 34) · [detalhe](progresso/fase-1.md#tarefa-18-base-do-corona-gestão-usuários-cotação-e-sessão-sem-internet-owner-app) |
| 1.9 | owner-app: fornecedores, categorias, praças, semanas, restrições e clientes | Concluída (PR 35) · [detalhe](progresso/fase-1.md#tarefa-19-cadastros-básicos-owner-app) |
| 1.10 | owner-app: vendedores (abas da referência) | Concluída (PR 36) · [detalhe](progresso/fase-1.md#tarefa-110-vendedores-owner-app) |
| 1.11 | owner-app: produtos, fotos, importação em massa e leitura de código | Concluída (PR 37) · [detalhe](progresso/fase-1.md#tarefa-111-produtos-códigos-custo-fotos-importação-em-massa-e-leitor-owner-app) |
| 1.12 | relatórios de cadastro (backend + tela) | Concluída (PR 38) · [detalhe](progresso/fase-1.md#tarefa-112-relatórios-de-cadastro-backend--tela--fecha-a-fase-1) |

| 1.13 | ajustes de fechamento: fotos rápidas (cache em disco), filtros que faltavam nos relatórios de cadastro e resultado das importações | Concluída (PR 39) · [detalhe](progresso/fase-1.md#tarefa-113-ajustes-de-fechamento-da-fase-1) |
| 1.14 | ativo/inativo em todos os cadastros e data de nascimento do cliente (aniversariantes de clientes) | Concluída (PR 40) · [detalhe](progresso/fase-1.md#tarefa-114-ativoinativo-em-todos-os-cadastros-e-data-de-nascimento-do-cliente) |

**Fase 1 concluída** (tarefas 1.1 a 1.14). O próximo passo é a Fase 2.

## Fase 2

### Plano da Fase 2

Estoque e compras (§15). Segue o mesmo formato da Fase 1. O modelo do estoque está no [ADR-0008](decisoes/ADR-0008-estoque-e-movimentacoes.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 2.1 | docs: plano da Fase 2 e ADR do estoque | Mesclada (PR 41) · [detalhe](progresso/fase-2.md#tarefa-21-plano-da-fase-2-e-adr-do-estoque-só-documentos) |
| 2.2 | backend: movimentações de estoque (migração, serviço único que muda `estoque_atual`, estorno, ajuste, rotas da dona, testes de concorrência) | Mesclada (PR 42) · [detalhe](progresso/fase-2.md#tarefa-22-backend-movimentações-de-estoque) |
| 2.3 | backend: compras e itens de compra (entrada de compra por código, idempotência, custo por compra e histórico de custo) | Mesclada (PR 43) · [detalhe](progresso/fase-2.md#tarefa-23-backend-compras) |
| 2.4 | backend: estoque mínimo com aviso e inventário (contagem, divergências, fechamento que gera ajuste) | Mesclada (PR 44) · [detalhe](progresso/fase-2.md#tarefa-24-backend-estoque-minimo-e-contagem-do-estoque) |
| 2.5 | backend: relatórios de estoque e de compras (posição atual, movimentações por período, estoque mínimo, produtos parados, inventário e divergências, compras por fornecedor e período, histórico de custo por produto) com exportação | Mesclada (PR 45) · [detalhe](progresso/fase-2.md#tarefa-25-backend-relatórios-de-estoque-e-de-compras) |
| 2.6 | owner-app: entrada de compra com leitor, cadastro rápido e importação da compra por planilha | Mesclada (PR 46) · [detalhe](progresso/fase-2.md#tarefa-26-corona-gestão-entrada-de-compra) |
| 2.7 | owner-app: movimentações e ajustes, estoque mínimo e inventário por leitor | Mesclada (PR 47) · [detalhe](progresso/fase-2.md#tarefa-27-corona-gestão-estoque-ajustes-e-contagem) |
| 2.8 | owner-app: telas dos relatórios de estoque e compras (filtros, totais, exportação) | Mesclada (PR 48) · [detalhe](progresso/fase-2.md#tarefa-28-corona-gestão-relatórios-de-estoque-e-de-compras-fecha-a-fase-2) |
| 2.9 | fechamento da Fase 2: fechar contagem com peça excluída, rota só do estoque mínimo, aviso de reenvio (200 x 201) na ponte | Concluída (PR 49) · [detalhe](progresso/fase-2.md#tarefa-29-fechamento-da-fase-2) |

**Fora desta fase:** mercadoria em maletas por vendedor (Fase 3) e curva ABC (Fase 8).

**Fase 2 concluída** (tarefas 2.1 a 2.9; a 2.9 foi a revisão de fechamento). Resumo: o estoque tem um único serviço que muda a quantidade (movimentos imutáveis, desfazer lançamento, saldo nunca negativo, conferência automática); as compras entram com custo e histórico; há aviso de estoque mínimo e contagem do estoque por leitor; a dona tem as telas de estoque, entradas e saídas, compras e dez relatórios com exportação em PDF, Excel e CSV. **Segue para a Fase 3:** mercadoria em maletas por vendedor nos relatórios de estoque, uso dos tipos Maleta e Devolução da maleta e a conciliação "estoque + maletas". **Segue para a Fase 8:** curva ABC. Dúvidas abertas: [fase-2.md](progresso/fase-2.md#tarefa-28-corona-gestão-relatórios-de-estoque-e-de-compras-fecha-a-fase-2).

## Fase 9 mínima

### Plano da Fase 9 mínima

Colocar o Corona Gestão no ar para a dona (prazo: sexta, 14/11/2026). É infraestrutura, empacotamento e atualização: não muda regra de negócio, migração publicada, cadastros nem estoque. As decisões estão no [ADR-0009](decisoes/ADR-0009-implantacao-certificado-atualizacao-e-backup.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 9.1 | docs: plano da Fase 9 mínima e ADR-0009 (implantação, certificado fixado, atualização, backup, riscos) | Mesclada (PR 50, junto no PR 57) · [detalhe](progresso/fase-9.md#tarefa-91-plano-e-adr-só-documentos) |
| 9.2 | deploy: Docker Compose de produção (API, PostgreSQL, proxy HTTPS), perfil `prod`, script de instalação do servidor, saúde e aviso de queda | Mesclada (PR 52, junto no PR 57) · [detalhe](progresso/fase-9.md#tarefa-92-implantação-da-api) |
| 9.3 | backup e restauração: `pg_dump` diário, cópia semanal por `rclone`, restauração testada num banco limpo | Mesclada (PR 53, junto no PR 57) · [detalhe](progresso/fase-9.md#tarefa-93-backup-e-restauração) |
| 9.4 | Corona Gestão: instalador `.exe` (NSIS), endereço e certificado fixado como configuração de build, `npm run owner:empacotar` | Mesclada (PR 54, junto no PR 57) · [detalhe](progresso/fase-9.md#tarefa-94-instalador-do-corona-gestão-e-certificado-fixado) |
| 9.5 | Corona Gestão: atualização automática (publicação na VPS, checagem, hash, instalação ao fechar, aviso na tela) | Mesclada (PR 56, junto no PR 57) · [detalhe](progresso/fase-9.md#tarefa-95-atualização-automática) |
| 9.6 | roteiro de entrega (`docs/entrega-corona-gestao.md`) | Mesclada (PR 57) · [detalhe](progresso/fase-9.md#tarefa-96-roteiro-de-entrega) |
| 9.7 | extra: Corona Vendas com instalador e atualização automática reaproveitando o mecanismo (pacote neutro `conexao-segura`) | Mesclada (PR 61) · [detalhe](progresso/fase-9.md#tarefa-97-corona-vendas-instalador-e-atualização-reaproveitáveis-extra) |

**Fora desta fase mínima:** domínio e Let's Encrypt, assinatura do instalador, backup diário fora da VPS, atualização do Corona Vendas (Fase 9 completa).

**Depende do responsável:** contratar a VPS, entregar o IP e a chave SSH, autorizar o Google Drive no `rclone`, escolher o aviso de queda.

**Estado (tarefas 9.1 a 9.7 mescladas; testadas no computador de desenvolvimento).** A pilha de produção, o backup, a restauração, o instalador e a atualização automática foram provados com a pilha de produção rodando localmente (inclusive instalar a versão 1.0.0, publicar a 1.0.1 e ver o app se atualizar sozinho). **Falta, e só dá com a VPS:** rodar `instalar-servidor.sh`, `verificar-portas.sh` e os timers; o **teste de restauração na VPS com produtos reais** (obrigatório antes de dado real); o envio ao Google Drive; a publicação pela rede (`ssh`/`scp`); e a primeira instalação no computador da dona. Lista de conferência: [entrega-corona-gestao.md](entrega-corona-gestao.md#10-antes-de-a-dona-lançar-dado-real-lista-de-conferência).

## Fase 3

### Plano da Fase 3

Maleta (§15). Segue o mesmo formato da Fase 2. O modelo da maleta está no [ADR-0010](decisoes/ADR-0010-maleta-e-remessa.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 3.1 | docs: plano da Fase 3 e ADR-0010 (maleta e remessa) | Mesclada (PR 51) · [detalhe](progresso/fase-3.md#tarefa-31-plano-da-fase-3-e-adr-da-maleta-só-documentos) |
| 3.2 | backend: remessas e itens (migração V021 ou a próxima livre, remessa NOVA/REPOSICAO pelo serviço de estoque, limite e restrição no servidor, preço congelado, idempotência por UUID, rotas só ADMIN) | Mesclada (PR 55) · [detalhe](progresso/fase-3.md#tarefa-32-backend-das-remessas-montar-enviar-limite-restrição-preço-congelado) |
| 3.3 | backend: devolução da maleta à dona, cancelamento/estorno, conciliação "estoque central + maletas" | Mesclada (PR 58) · [detalhe](progresso/fase-3.md#tarefa-33-backend-devolução-da-maleta-cancelamento-e-conciliação) |
| 3.4 | backend: nota de remessa em PDF e relatórios de maleta (remessas por vendedor e semana, saldo por maleta, mercadoria em maletas por vendedor, maletas em aberto/atrasadas, reposições) com exportação | Mesclada (PR 60) · [detalhe](progresso/fase-3.md#tarefa-34-backend-nota-de-remessa-e-relatórios-da-maleta) |
| 3.5 | owner-app: montagem por leitor (foto grande, bloqueios claros) | Mesclada (PR 62) · [detalhe](progresso/fase-3.md#tarefa-35-corona-gestão-montar-a-maleta-por-leitor) |
| 3.6 | owner-app: lista e ficha da maleta, reposição, devolução, cancelamento | Mesclada (PR 63) · [detalhe](progresso/fase-3.md#tarefa-36-corona-gestão-gerir-a-maleta) |
| 3.7 | owner-app: telas dos relatórios de maleta e impressão da nota | Mesclada (PR 64) · [detalhe](progresso/fase-3.md#tarefa-37-corona-gestão-relatórios-da-maleta-e-nota-de-remessa) |
| 3.8 | fechamento da Fase 3 (revisão pós-fase) | Mesclada (PR 65) · [detalhe](progresso/fase-3.md#tarefa-38-fechamento-da-fase-3) |

**Fora desta fase:** conferência pelo vendedor e um dispositivo por maleta (Fase 4); venda, perda e troca (Fases 4 e 6); acerto (Fase 7); conciliação completa com vendas (Fase 8).

**Fase 3 concluída** (tarefas 3.1 a 3.8; a 3.8 foi a revisão de fechamento). Resumo: a dona monta a maleta com o leitor (rascunho não mexe no estoque), envia (baixa o estoque central de uma vez, preço congelado, limite e restrição conferidos no servidor), devolve peças, desfaz devolução, cancela e repõe; a conciliação "estoque da loja + maletas" fecha e aparece na tela Conferência do estoque; há cinco relatórios da maleta e a nota de remessa em PDF. **Segue para a Fase 4:** conferência pelo vendedor, um aparelho por maleta e a leitura da própria maleta pelo vendedor, sem custo. O encerramento da maleta é o acerto (Fase 7): maleta com tudo devolvido continua enviada.

## Extra: testes de ponta a ponta

Playwright com o Electron de verdade (`npm run e2e`, pasta `testes-e2e/`): login da dona com troca obrigatória de senha, cadastro de fornecedor, entrada de compra lendo o código (digitar + Enter) com conferência do estoque e exportação de relatório em CSV. Banco e API de teste isolados (porta 5499 e 8099, projeto `corona-e2e`, sem volume), limpos no fim; nunca o banco de desenvolvimento nem a pilha de produção. **Não está no CI de cada PR** (sobe Docker, API e Electron, vários minutos): o workflow `E2E` roda à mão e toda segunda. O workflow rodou no GitHub pela primeira vez em 11/11/2026, disparado à mão na auditoria (run 43025414672: 4 testes verdes em 1,4 min). Nada do Corona Vendas antes da Fase 4.

## Fase 4

### Plano da Fase 4

App do vendedor online (§15): login, conferência, venda, clientes, consulta, relatórios próprios e três moedas. Funciona **online, mas já preparado para sync** (UUID, vendas imutáveis, idempotência). O modelo está no [ADR-0011](decisoes/ADR-0011-venda-do-vendedor-online.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 4.1 | docs: plano da Fase 4 e ADR-0011 (venda do vendedor) | Mesclada (PR 66) · [detalhe](progresso/fase-4.md#tarefa-41-plano-da-fase-4-e-adr-da-venda-só-documentos) |
| 4.2 | backend (alto): vendas, itens e pagamentos, venda a partir da maleta, preço congelado, desconto, idempotência (200/201/409), estorno, totais no servidor, cotação | Mesclada (PR 67) · [detalhe](progresso/fase-4.md#tarefa-42-backend-das-vendas-vender-estornar-totais-no-servidor) |
| 4.3 | backend: rotas do vendedor (própria maleta sem custo, conferência e dispositivo único, clientes dele, cotação, relatórios próprios), 403 cruzado nos dois sentidos | Mesclada (PR 68, junto no PR 71) · [detalhe](progresso/fase-4.md#tarefa-43-backend-das-rotas-do-vendedor-maleta-conferência-clientes-cotação-relatórios) |
| 4.4 | seller-app (alto): base de telas, conferência por leitor com foto grande, venda, escolha e cadastro de cliente, estorno | Mesclada (PR 69, junto no PR 71) · [detalhe](progresso/fase-4.md#tarefa-44-corona-vendas-conferência-da-maleta-venda-cliente-e-estorno) |
| 4.5 | seller-app: Minha maleta, Meus clientes, Meus números (relatórios próprios) e valores nas três moedas | Mesclada (PR 70, junto no PR 71) · [detalhe](progresso/fase-4.md#tarefa-45-corona-vendas-meus-clientes-e-meus-números) |
| 4.6 | fechamento da Fase 4 (revisão pós-fase) | Mesclada (PR 71) · [detalhe](progresso/fase-4.md#tarefa-46-fechamento-da-fase-4-revisão-pós-fase) |

**Fora desta fase:** SQLite criptografado, outbox e sync (Fase 5); devolução, troca e garantia (Fase 6); acerto, comissão e contas a receber completas (Fase 7).

**Fase 4 concluída** (tarefas 4.1 a 4.6; a 4.6 foi a revisão de fechamento). Resumo: o vendedor entra no Corona Vendas e, com internet, vê a própria maleta (sem custo), confere as peças lendo o código, vende (preço congelado, desconto dentro do limite da dona, à vista ou a prazo), estorna a venda no mesmo dia, cadastra e busca clientes e vê os números dele (vendas, recebimentos e quanto os clientes devem) em Real, Dólar e Guarani. O servidor recalcula tudo, nunca recebe preço do app e liga cada maleta a um aparelho só. **Segue para a Fase 5:** sem internet (SQLite, outbox, sync). Pendências: [fase-4.md](progresso/fase-4.md#tarefa-46-fechamento-da-fase-4-revisão-pós-fase).

## Fase 5

### Plano da Fase 5

App do vendedor sem internet: SQLite criptografado, fila de envios e sincronização. O modelo está no [ADR-0013](decisoes/ADR-0013-sincronizacao-e-offline.md) (Aceito em 11/11/2026); as tarefas, no [plano da Fase 5](progresso/fase-5-plano.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 5.1 | docs: plano da Fase 5 e ADR-0013 (sincronização e offline) | Mesclada (PR 74) · [plano](progresso/fase-5-plano.md) |
| 5.2 | seller-app: banco local criptografado (SQLCipher, chave pela senha e resgate pelo cofre, migrações com cópia, esquema local 1) | Mesclada (PR 97) · [detalhe](progresso/fase-5.md#tarefa-52-banco-local-criptografado-corona-vendas) |
| 5.3 | backend: computadores do vendedor (`dispositivos`, segundo computador, trocar e bloquear, ordem de apagar, vender só depois de conferir) | Mesclada (PR 96) · [detalhe](progresso/fase-5.md#tarefa-53-computadores-do-vendedor-backend) |
| 5.4 | backend: pull do vendedor (regra por tabela, diretório de clientes, expansão, conferência por resumo, pertença garantida no banco) | Mesclada (PR 98) · [detalhe](progresso/fase-5.md#tarefa-54-pull-do-vendedor-backend) |
| 5.5 | backend: push do vendedor (`sync_log` com 90 dias, resultado por operação, hora corrigida, cliente campo a campo, envios com problema) | Mesclada (PR 99) · [detalhe](progresso/fase-5.md#tarefa-55-push-do-vendedor-backend) |
| 5.6 | seller-app: motor de sincronização (aplicador do pull, camada de pendentes, operações locais com a outbox, ciclo envio → recebimento → conferência, agenda, estado na ponte) | Mesclada (PR 102) · [detalhe](progresso/fase-5.md#tarefa-56-motor-de-sincronização-corona-vendas) |
| 5.7 | seller-app: telas no banco local (Vender, Minha maleta, Clientes e Meus números sem internet), indicador de envio, envios não aceitos com "Entendi", cotação com a data, edição de cliente | Mesclada (PR 104) · [detalhe](progresso/fase-5.md#tarefa-57-telas-no-banco-local-corona-vendas) |
| 5.8 | app e backend: prazo offline (10 dias, aviso aos 3), abrir sem internet pela senha, bloqueio das gravações, quarentena (V034) e apagar os dados | Mesclada (PR 105) · [detalhe](progresso/fase-5.md#tarefa-58-prazo-offline-abrir-sem-internet-bloqueio-quarentena-e-apagar) |
| 5.9 | app: fotos sem internet (cache em disco, download separado do envio, `fotos.ver` pelo disco, "Baixando fotos: N de M") | Mesclada (PR 106) · [detalhe](progresso/fase-5.md#tarefa-59-fotos-sem-internet) |
| 5.11 | backend: métricas e alertas do sync (idade da transação mais antiga, duração do pull e do push, defeito da conferência, computador parado, avisos da dona) | Mesclada (PR 101) · [detalhe](progresso/fase-5.md#tarefa-511-métricas-e-alertas-do-sync-backend) |
| 5.10 | owner-app e backend: computadores do vendedor, envios com problema, CPF repetido, vendas de computador bloqueado, valores de cliente trocados e avisos | Mesclada (PR 107) · [detalhe](progresso/fase-5.md#tarefa-510-telas-da-dona) |
| 5.13 | app e backend: atualização com envios aguardando (formato antigo por 90 dias, envio e renovação abaixo da versão mínima, preparo antes de instalar, bancos de exemplo de cada versão) | Mesclada (PR 108) · [detalhe](progresso/fase-5.md#tarefa-513-atualização-com-envios-aguardando-e-migração-entre-versões) |
| 5.12 | testes-sync: duas pontas (o motor do Corona Vendas em Node, SQLCipher de verdade, contra a API de verdade), proxy de rede ruim com semente, 13 cenários do ADR-0013 item 20, estresse curto nos PRs do sync e longo semanal, oráculo e conciliação | Mesclada (PR 112) · [detalhe](progresso/fase-5.md#tarefa-512-duas-pontas-rede-ruim-e-estresse) |
| 5.14 | fechamento da Fase 5: revisão das tarefas, estresse longo, achados da 5.12 (mensagem do 403, regra da venda no computador antigo, comando no `CLAUDE.md`), teste do `X-Conteudo-Sha256`, roteiros do teste sem internet e do instalador, perguntas 26 e 27 | Concluída (PR 123) · [detalhe](progresso/fase-5.md#tarefa-514-fechamento-da-fase-5) |

**Fase 5 concluída** (tarefas 5.1 a 5.14; a 5.14 foi o fechamento). Resumo: o vendedor vende, estorna, confere a maleta e cadastra cliente **sem internet**, no Corona Vendas, com os dados num banco criptografado no computador dele, protegido pela senha dele (o programa pede a senha ao abrir, também sem internet). Tudo é enviado sozinho quando a internet volta, uma vez só e na ordem; o servidor recalcula tudo e o que não aceitar vai para "Envios com problema" da dona. O computador sem internet por mais de 10 dias para de gravar (aviso aos 3 dias); a dona troca ou bloqueia o computador, e o computador bloqueado guarda as vendas em quarentena até ela aprovar. As fotos da maleta ficam no computador. A atualização do programa espera o envio e o servidor aceita o formato antigo por 90 dias. Testes de duas pontas (o motor real contra a API real, com rede ruim) e estresse longo verde. **Pendências** (com dono, no [relatório](progresso/fase-5.md#pendências-da-fase-5-e-dono-de-cada-uma)): o aviso de pouco espaço na tela e o "computador reiniciou" no servidor (Fase 6); o teste com um vendedor real sem internet ([roteiro](roteiro-teste-vendedor-sem-internet.md)) e o instalador trocando de versão ([roteiro](roteiro-atualizacao-com-vendas-aguardando.md)), do responsável; o desenho das telas da dona e da edição de cliente, para a dona (perguntas 26 e 27 de [perguntas-para-a-dona.md](perguntas-para-a-dona.md)). As demais tarefas estão no [plano](progresso/fase-5-plano.md).

## Fase 6 (código concluído; falta o teste de uso do responsável)

Devolução, troca e garantia. O modelo está no [ADR-0014](decisoes/ADR-0014-devolucao-troca-e-garantia.md) (Aceito em 12/11/2026); as tarefas e as dúvidas, no [plano da Fase 6](progresso/fase-6-plano.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 6.1 | docs: plano da Fase 6 e ADR-0014 (devolução, troca e garantia) | Mesclada (PR 100) · [plano](progresso/fase-6-plano.md); R1–R6 aceitas em 12/11/2026 |
| 6.2 | backend: garantia e parâmetros (V035, rotas da dona, `parametros` do pull, especificação) | PR 124 · [detalhe](progresso/fase-6.md) |
| 6.3 | backend: devolução do cliente à vista (V036, peça boa e com defeito, reembolso, cancelar devolução, estorno recusado) | PR 125 · [detalhe](progresso/fase-6.md#tarefa-63-devolução-do-cliente-à-vista) |
| 6.4 | backend: autorização da dona, revisão da devolução e antifraude (V037, limite da semana, valor de aprovação, Manter e Não aceitar, taxa de devolução e avisos) | PR 126 · [detalhe](progresso/fase-6.md#tarefa-64-autorização-revisão-e-antifraude) |
| #127 | fix(sync): troca de computador não perde envio (o antigo só apaga com a fila zerada; desligando, nada grava) | PR 128 · [detalhe](progresso/fase-6.md#correção-troca-de-computador) |
| 6.5 | backend: crédito do cliente e troca (V038, troca tudo ou nada e Cancelar troca, crédito em aberto, uso na venda, transferência pela dona, devolução de venda paga com crédito) | PR 129 · [detalhe](progresso/fase-6.md#tarefa-65-crédito-do-cliente-e-troca) |
| 6.7 | sync: push e pull das tabelas da Fase 6 (tipos novos da outbox, VENDA com crédito, crédito sem saldo para revisão na V039, migração local 3 e recarga dirigida; nota de deploy da versão mínima) | PR 131 · [detalhe](progresso/fase-6.md#tarefa-67-push-e-pull-das-tabelas-da-fase-6) |
| 6.8 | seller-app: devolução, troca e crédito no Corona Vendas (cinco operações pela outbox sem valor do app, prévia de valor e prazo, venda com crédito, números locais com devolução e troca, quinto botão e as telas) | PR 134 · [detalhe](progresso/fase-6.md#tarefa-68-corona-vendas-devolução-troca-e-crédito) · desenho não aprovado pela dona (pergunta 29) |
| 6.9 | owner-app: devoluções e créditos no Corona Gestão (Devoluções para autorizar e para revisar, Devoluções com registrar e cancelar, Trocas, Créditos dos clientes, Garantia e limites; a dona registra a devolução, a peça vai à loja) | PR 132 (rascunho) · [detalhe](progresso/fase-6.md#tarefa-69-corona-gestão-devoluções-e-créditos) · desenho não aprovado pela dona (pergunta 28) |
| 6.10 | relatórios de devolução e troca (sete relatórios da dona com exportação e três moedas por lançamento, conferência do banco inteiro com cinco conferências, Meus números do vendedor com devoluções, trocas e crédito, recebimentos sem crédito) | PR 135 · [detalhe](progresso/fase-6.md#tarefa-610-relatórios-de-devolução-e-troca-e-conferências) |
| 6.11 | sync: duas pontas da Fase 6 (máquina do tempo para a venda "antiga", devolução fora do prazo com relógio certo, atrasado e adiantado, troca e crédito sem internet, a dona mexendo no mesmo dinheiro, rede ruim no envio da troca; conferência da Fase 6 em SQL próprio e as da 6.10 na afirmação final) | PR 136 · [detalhe](progresso/fase-6.md#tarefa-611-duas-pontas-da-fase-6) |
| 6.13 | respostas da dona de 13/11: prazos de garantia de 45 dias (migração V040, só muda se ainda estiver em 7 e 30) e, nas telas do cliente (venda, troca, devolução no Corona Vendas e registrar devolução no Corona Gestão), só Dinheiro e Transferência (gravada como PIX; a API e o banco seguem aceitando as quatro e o acerto não muda); glossário "Transferência" | PR 142 · [detalhe](progresso/fase-6.md#tarefa-613-respostas-da-dona-de-1311) |
| 6.12 | docs: fechamento da Fase 6 (revisão, respostas da dona de 13/11, pendências da Fase 7 e do responsável, roteiro do teste de uso; ADR-0014 já Aceito) | PR 143 · [detalhe](progresso/fase-6.md#tarefa-612-fechamento-da-fase-6) |
| #130 | fix(testes-sync): pull "perde" cliente era defeito do teste (conferência do fim em voltas até o servidor parar; semana da dona dentro do limite da API; `sincronizar` sem giro em falso) | PR 133 · [detalhe](progresso/fase-6.md#correção-pull-perde-cliente) |

## Fase 7 (código concluído; falta o teste de uso do responsável)

Acerto semanal e financeiro. O modelo está no [ADR-0012](decisoes/ADR-0012-acerto-e-financeiro.md), **aceito pelo responsável em 13/11/2026** com quatro mudanças (não existe entrada, não existe cheque, repasse em dinheiro, transferência ou boleto, comissão por meta de 700.000 Gs com 30% ou 40%); as tarefas, no [plano da Fase 7](progresso/fase-7-plano.md); o detalhe de cada tarefa, em [fase-7.md](progresso/fase-7.md).

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 7.1 | docs: plano da Fase 7 e ADR-0012 (acerto e financeiro) | Mesclada (PR 73) · [plano](progresso/fase-7-plano.md) |
| 7.1b | docs: decisões do responsável de 13/11 no ADR-0012 (Aceito), no plano da Fase 7 e na especificação v1.14 (sem entrada, sem cheque, repasse em dinheiro, transferência ou boleto, comissão por meta, dúvidas da dona respondidas, última migração V040) | PR 159 · [detalhe](progresso/fase-7.md#tarefa-71b-decisões-do-responsável-de-1311) |
| 7.2 | feat: limite de consignação, conferência contra o plano (a V026 e o cadastro já vinham do PR 86) mais o que faltava: testes do preço congelado, da reposição e do "Sem limite", coluna do limite na lista de vendedores, especificação v1.15 e dúvidas 1, 2 e 6 do ADR-0010 resolvidas | PR 160 · [detalhe](progresso/fase-7.md#tarefa-72-limite-de-consignação) |
| 7.3 | feat: contas a receber do cliente (nível 1): parcelas da venda a prazo calculadas pelo servidor, recebimento posterior distribuído por vencimento, estorno do recebimento, estorno da venda cancelando o que está em aberto, leitura para a dona e o vendedor, push e pull das tabelas novas e o motor do Corona Vendas (migração local 4); migração V041, especificação v1.16 | PR 162 · [detalhe](progresso/fase-7.md#tarefa-73-contas-a-receber-do-cliente) |
| 7.4 | feat: acerto, parte 1 (sem dinheiro): iniciar (dona ou vendedor) ligando todas as maletas abertas, travas na venda, estorno, devolução, troca, devolução à dona, cancelamento, conferência e envio de remessa, exceção da venda e do estorno feitos sem internet antes do início, contagem por leituras idempotentes, desistir (só a dona), leitura para a dona e o vendedor, pull de `acertos` e `leituras_acerto` e o motor do Corona Vendas (migração local 6); migração V043, especificação v1.18 | PR 165 · [detalhe](progresso/fase-7.md#tarefa-74-acerto-parte-1-iniciar-travas-contagem-e-desistir) |
| 7.5 | feat: acerto, parte 2: fechamento atômico (esperado x contado, sobra impede, falta vira pendência e perda, peças boas e com defeito voltam à loja, eventos ligados ao acerto, totais e cotação gravados, maletas acertadas), comissão por meta (meta e percentuais em `configuracoes`, rota da dona, estorno pelo percentual da linha original), pendências (falta, defeito, devolução e crédito sem saldo não aceitos), prévia do fechamento e da comissão do vendedor, pull das quatro tabelas novas e o motor do Corona Vendas (migração local 7); migração V044, especificação v1.19 | PR 166 · [detalhe](progresso/fase-7.md#tarefa-75-acerto-parte-2-fechamento-comissao-por-meta-e-pendencias) |
| 7.6 | feat: recebimentos do vendedor, contas do nível 2 e caixa automático: pagamento do acerto em dinheiro e Transferência (PIX), boleto como conta, o que ficou devendo em parcelas, contas antigas pagas junto, acerto a favor do vendedor (crédito ou pagar na hora), recebimento avulso e estorno de recebimento (só da dona), lançamentos de caixa na mesma transação (só o `ServicoDeCaixa` grava), leitura dos dois níveis e do caixa, pull só do vendedor dono e o Corona Vendas (migração local 8); migração V045, especificação v1.20 | PR 167 · [detalhe](progresso/fase-7.md#tarefa-76-recebimentos-do-vendedor-contas-do-nível-2-e-caixa-automático) |
| 7.7 | feat: contas a pagar das compras (gerar de 1 a 24 parcelas somando o total, pagar parcial ou inteiro e estornar, compra desfeita cancela o que está em aberto), caixa manual com categorias, lançamento e estorno, saldo e aviso de caixa negativo (só avisa), e fechar semana (só depois do fim e sem acerto em andamento, nunca reabre, recusa acerto, maleta, lançamento e pagamento com data nela, com a segunda trava no banco); só o servidor e só a dona, nada vai ao Corona Vendas; Corona Gestão sem "Fechada" no formulário de semana; migração V046, especificação v1.21 | PR 168 · [detalhe](progresso/fase-7.md#tarefa-77-contas-a-pagar-caixa-manual-e-fechar-semana) |
| 7.8 | feat: as nove conciliações da Fase 7 (C1 a C10, sem a C6) como consultas únicas de produção, só leitura e num retrato só do banco: vendas e o que falta receber, acerto, comissão, caixa, contas, estoque e maletas, acertos sem item de fora nem repetido e compras com parcelas; rota `GET /api/dona/conciliacoes` (só a dona) e tela Conferência do dinheiro no Corona Gestão; um teste que estraga o dado de propósito em cada conciliação; os testes antigos passam a usar a consulta de produção; sem migração, nada vai ao Corona Vendas, especificação v1.22 | PR 169 · [detalhe](progresso/fase-7.md#tarefa-78-conciliações-da-fase-7) |
| 7.9 | feat: telas do acerto no Corona Gestão (grupo Acerto do menu e botão Fazer acerto): começar acerto, contagem com o leitor (UUID por leitura, desfazer leitura), conferência com esperado × contado, faltas, defeitos, o que não foi aceito, pendências antigas, comissão por meta (percentual e soma em Guarani), pagamento (Dinheiro, Transferência (PIX), boleto, o que ficou devendo em parcelas, contas antigas, a favor do vendedor), Fechar acerto com id próprio e conferência do líquido, ficha do acerto fechado e PDF (Imprimir acerto), pendências (Resolver) e Comissão e meta; a tela só mostra o que a API devolve e usa a cotação gravada no acerto; só telas: sem backend, sem migração, nada no Corona Vendas | PR 170 · [detalhe](progresso/fase-7.md#tarefa-79-telas-do-acerto) |
| 7.10 | feat: telas do financeiro no Corona Gestão (grupo Financeiro do menu): Caixa (saldo, extrato, Lançar no caixa, Estornar lançamento), Categorias do caixa, Contas a pagar (Registrar pagamento, Ver e estornar pagamentos), Contas a receber (consulta), Recebimentos do vendedor (registrar avulso e estornar) e Fechar semana na tela de Semanas; o campo de comissão saiu do cadastro do vendedor; a tela só mostra o que a API devolve, com um UUID por comando reaproveitado nas novas tentativas; só telas: sem backend, sem migração, nada no Corona Vendas | PR 171 · [detalhe](progresso/fase-7.md#tarefa-710-telas-do-financeiro) |
| 7.11 | feat: Corona Vendas, parcelas, recebíveis e acerto: parcelamento opcional na venda e na troca (só quantidade e primeiro vencimento; o servidor divide), recebimento do cliente em Dinheiro ou Transferência (PIX) e estorno no mesmo dia pela outbox (`RECEBIMENTO_CLIENTE` e `ESTORNO_RECEBIMENTO_CLIENTE`, offline-first, UUID do computador), telas **A receber** (parcelas do servidor, receber, estornar, o que o vendedor deve à loja com o boleto) e **Meu acerto e minha comissão** (prévia com quanto falta para a meta em Guarani e Real, ficha do acerto fechado com a cotação gravada), no Meus números; consultas locais do acerto e dos recebíveis; as nove tabelas da Fase 7 no oráculo das duas pontas e dois cenários novos (venda a prazo, recebimento, estorno, rede ruim); sem backend, sem migração, sem custo, caixa nem dados de outro vendedor no app | PR 172 · [detalhe](progresso/fase-7.md#tarefa-711-corona-vendas-acerto-parcelas-e-recebíveis) |
| 7.12 | feat: relatórios financeiros da dona: nove rotas só ADMIN e só leitura em `/api/dona/relatorios/financeiro/*` (acertos por vendedor e semana, faltas e pendências, esperado x contado, comissões, parcelas a receber e a pagar, quem está devendo, fluxo do caixa, recebimentos por forma), soma em NUMERIC no banco, Dólar e Guarani pela cotação do dia de cada lançamento (a gravada no fechamento, no que nasce do acerto), rodapé e detalhamento no motor dos demais relatórios; nove telas no grupo **Relatórios financeiros** do Corona Gestão com PDF, Excel e CSV; teste de cada relatório contra a massa da Fase 7 com as conciliações ainda zeradas; sem migração, sem mudança no Corona Vendas. DRE, lucro e comissão "a pagar" (prévia) ficam fora | PR 173 · [detalhe](progresso/fase-7.md#tarefa-712-relatórios-financeiros) |
| 7.13 | docs: fechamento da Fase 7: teste de ponta a ponta do ciclo (venda a prazo, recebimento, devolução, acerto com meta de 700.000 Gs, pagamento, caixa, conta a pagar, semana fechada e as nove conciliações, `CicloDaFase7Test`), roteiro do teste de uso da dona e do vendedor, especificação v1.23, resumo final, o que fica para a Fase 8, dúvidas em aberto e diferenças entre a especificação e o feito (o vendedor ainda não pede o acerto nem bipa sobras pelo Corona Vendas). Sem mudança de regra, sem migração | PR 174 · [detalhe](progresso/fase-7.md#tarefa-713-fechamento-da-fase-7) · [roteiro](roteiro-teste-fase-7.md) |
| 6.6 | feat: devolução e troca de venda a prazo (abate as parcelas, depois crédito e dinheiro; cancelar desfaz; troca com A a prazo; Corona Vendas migração local 5 e Corona Gestão); migração V042, especificação v1.17 | PR 164 · [detalhe](progresso/fase-6.md#tarefa-66-devolução-e-troca-de-venda-a-prazo) |

## Fase 8 (código concluído; falta o teste de uso e a decisão do responsável sobre o ADR-0015)

Painel, relatórios avançados e conciliações. As decisões novas estão no [ADR-0015](decisoes/ADR-0015-numeros-gerenciais-e-conferencia-diaria.md) (**Proposto**; o responsável ainda não decidiu R1, R2 e R3 e valem os padrões seguros dele); as tarefas, no [plano da Fase 8](progresso/fase-8-plano.md). Nenhuma pergunta nova para a dona.

| Nº | Tarefa | Situação |
| --- | --- | --- |
| 8.1 | docs: plano da Fase 8 (tarefas 8.2 a 8.13: arrumação dos testes, conciliações C11 e C12, conferência diária com aviso e histórico, relatórios de vendas e curva ABC, DRE e lucro, painel semanal, controle, pedir o acerto e bipar sobras no Corona Vendas só com internet, prévia tipada, Playwright da dona, fechamento) e ADR-0015 Proposto (custo da peça vendida, DRE, curva ABC, painel, conferência diária). Sem código, sem mudança de regra | PR 175 · [plano](progresso/fase-8-plano.md) |
| 8.2 | test: arrumação dos testes: cada classe passa sozinha e na suíte em qualquer ordem (semanas, cotações de 1990, administradoras e prazos de garantia deixados por outras classes). Só código de teste | PR 188 · [detalhe](progresso/fase-8.md#tarefa-82-arrumação-dos-testes) |
| 8.10 | feat: Corona Vendas, o vendedor pede o acerto e conta as sobras (só com internet; botão Pedir acerto com confirmação e tela Contar as sobras com leitor, Boa ou Com defeito e desfazer; rotas do vendedor da 7.4, sem rota nova, sem migração, sem outbox; só a dona fecha e desiste; caso 23 de duas pontas) | PR 189 · [detalhe](progresso/fase-8.md#tarefa-810-corona-vendas-pedir-o-acerto-e-contar-as-sobras) |
| 8.4 | feat: conferência diária (rodada automática às 03:00 de Brasília e "Conferir agora" com as treze conferências num retrato só, resultado guardado em duas tabelas imutáveis e fora do sync (V047), aviso na tela inicial pela última rodada, histórico e detalhe na Gestão; só da dona, nada vai ao Corona Vendas; nada é corrigido sozinho) | PR 195 · [detalhe](progresso/fase-8.md#tarefa-84-conferência-diária) |
| 8.3 | feat: conciliações C11 e C12 (estoque completo por peça e saldo de toda maleta enviada), só leitura, na mesma rota e na tela Conferência do dinheiro. Sem migração | PR 190 · [detalhe](progresso/fase-8.md#tarefa-83-conciliações-c11-e-c12) |
| 8.5 | feat: relatórios de vendas da dona (por vendedor, praça, cliente, produto, categoria e dia, rankings, valor médio por venda, vendas feitas e canceladas) e curva ABC no grupo Estoque, todos da mesma consulta do vendido líquido (venda menos devolução e troca); só da dona, só leitura, três moedas pela cotação do dia da venda. Sem migração, nada vai ao Corona Vendas | PR 196 · [detalhe](progresso/fase-8.md#tarefa-85-relatórios-de-vendas-e-curva-abc) |
| 8.6 | feat: resultado do período (DRE simplificado), lucro por produto e lucro por vendedor, com o custo da peça pelo último custo de compra até o dia da venda (custo do cadastro avisado); a devolução abate o mês da venda, como na 8.5; só da dona, só leitura, três moedas. Sem migração, nada vai ao Corona Vendas | PR 197 · [detalhe](progresso/fase-8.md#tarefa-86-resultado-do-período-e-lucro) |
| 8.7 | feat: painel semanal da dona, só a consulta (`GET /api/dona/painel-semanal`): Pedidos por vendedor na semana (acerto gravado, acerto em andamento ou maletas em aberto, com a prévia da comissão marcada e avisada como "de hoje") e Totais pelos rodapés dos relatórios que já existem; filtros de semana, vendedor, praça e situação; só ADMIN, só leitura, três moedas. Sem migração, nada vai ao Corona Vendas | PR 198 · [detalhe](progresso/fase-8.md#tarefa-87-painel-semanal-consulta) |
| 8.8 | feat: tela **Painel da semana** no Corona Gestão (botão grande na tela inicial e item no menu): atalhos, filtros de semana, vendedor, praça e situação, abas **Maletas** e **Totais**, clique na linha abre o acerto ou a maleta, clique no total abre o relatório de onde o número saiu (já com os mesmos filtros), três moedas pelo que a API devolve, exportação em PDF, Excel e CSV. Só tela e uma operação nova na ponte; nenhuma regra, rota ou migração | PR 199 · [detalhe](progresso/fase-8.md#tarefa-88-painel-semanal-tela) |
| 8.9 | feat: relatórios de **Controle** da dona (`GET /api/dona/relatorios/controle/auditoria`, `/computadores` e `/acessos`): quem fez o quê com o antes e o depois em texto da loja (nunca senha, hash nem token), os computadores de cada vendedor com o último recebimento, o último envio, o que espera e os envios com problema, e as tentativas de entrar com erros e bloqueios. Só ADMIN, só leitura, mesmo motor dos outros relatórios; telas no grupo **Controle** do Corona Gestão. Trocar a restrição do vendedor e editar a restrição passam a gravar auditoria (§11). Sem migração, nenhuma regra mudou | PR 200 · [detalhe](progresso/fase-8.md#tarefa-89-controle-auditoria-computadores-e-acessos) |
| 8.11 | feat: prévia do fechamento tipada no OpenAPI (registro `PreviaDoFechamento` no lugar do mapa, mesmo JSON provado contra arquivos de antes na mesma massa) e **Falta para a meta** (Guarani e Real) na conferência do acerto do Corona Gestão, pela mesma conta da prévia do vendedor (`ServicoDaComissao.faltaParaMeta`; o Real pela cotação mais recente, ADR-0012, item 5). Cliente da dona regenerado, cliente do vendedor sem mudança. Sem migração, nenhuma regra mudou | PR 201 · [detalhe](progresso/fase-8.md#tarefa-811-acerto-na-gestão-prévia-tipada-e-quanto-falta-para-a-meta) |
| 8.12 | test: cenário Playwright da dona fazendo o acerto inteiro no Corona Gestão (começa, conta, confere, paga em parte, fecha e vê a ficha) sobre massa criada pela API; roda à mão e no workflow semanal de E2E, fora do CI de cada PR. Nenhuma mudança no app nem no backend | PR 202 · [detalhe](progresso/fase-8.md#tarefa-812-playwright-da-dona-fazendo-o-acerto) |
| 8.13 | docs: fechamento da Fase 8: teste de ponta a ponta da semana (painel, resultado do período, lucro, curva ABC e vendas com o mesmo vendido líquido em seis lugares; a rodada da conferência diária sem diferença e, depois de um dado estragado de propósito, com aviso; `FechamentoDaSemanaTest`), roteiro do teste de uso com as planilhas da dona, especificação v1.26 (Enviado, Devolvido e Vendido na §2, §13, §15), ADR-0015 ainda Proposto com os padrões seguros em vigor, resumo final, o que fica para depois e as diferenças entre a especificação e o feito. Sem mudança de regra, sem migração | PR 203 · [detalhe](progresso/fase-8.md#tarefa-813-fechamento-da-fase-8) · [roteiro](roteiro-teste-fase-8.md) |

## Leva 9: consignado ao cliente, servidor (tarefa 9.1, issue 222, 19/11/2026)

Fase CÓDIGO do [ADR-0016](decisoes/ADR-0016-consignado-ao-cliente.md) (plano em [plano-9-1](progresso/plano-9-1-consignado-ao-cliente.md)); PR 226. **Só o servidor**; o Corona Vendas (9.2), os relatórios (9.3) e o Corona Gestão (9.4) usam estas rotas e os clientes gerados.

- **Banco:** V049 (cliente: documento, indicação, comissão 0–40, hashes das fotos; responsável não muda; configuração `acerto_do_vendedor_visivel`), V050 (semanas do representante, numeração `semana-sequência`, notas, itens, reposições, trocas, remarcações), V051 (acertos, recibos, formas, aplicações, alertas), V052 (movimentos `CONSIGNADO_SAIDA`/`CONSIGNADO_RETORNO`, maleta `FECHADA`, Fechamento da maleta, fotos do cliente).
- **Serviços** (`consignado/`): cálculo puro do acerto (comissão HALF_UP sobre o total da nota), aplicação do pagamento do mais antigo ao mais novo, situação da nota recalculável, semanas, notas, acertos, recibos, estornos, fotos, Fechamento da maleta (rateio pelo VD de cada maleta), leituras da dona, alertas, conciliações K1–K7. O servidor recalcula tudo; divergência do balcão é aceita com alerta; pendência = saldo dos débitos por aplicações imutáveis.
- **Sync:** nove tipos novos de operação e o formato 2 de `CLIENTE_NOVO`/`CLIENTE_ALTERADO` (formato 1 aceito por 90 dias); pull só do representante (clientes agora só os dele, reverte o diretório da loja); oráculo estendido às tabelas novas.
- **Rotas:** `PUT/GET /api/vendedor/clientes/{id}/fotos/{tipo}`, `GET /api/clientes/{id}/fotos/{tipo}`, `/api/maletas/{id}/fechamento` (iniciar, leituras, ler, concluir), `/api/consignado/*` (semanas, notas, detalhe, situação do cliente), `/api/dona/consignado/alertas` e `/conciliacoes`, `GET /api/configuracoes/telas`. OpenAPI e clientes regerados.
- **Testes:** cálculos com o arquivo `packages/shared/exemplos/consignado-acerto.json` (a 9.2 lê o mesmo); notas, acertos (caso `0000064-21` com a pendência da `0000063-32`), recibos, sync (cada tipo, repetição, conflito, concorrência), fotos, Fechamento, conciliações e telas.
- **Não feito / pendências:** relatório PDF/Excel do Fechamento (9.3/9.4); transferir cliente entre representantes (D10 no ADR); K1–K7 na conferência diária; a rota online antiga de clientes listava o diretório da loja (restringida na 9.2).

## Leva 9: consignado ao cliente, Corona Vendas (tarefa 9.2, issue 223, 19/11/2026)

Segue o [ADR-0016](decisoes/ADR-0016-consignado-ao-cliente.md) (ajustes da 9.2 no fim dele), a especificação §23 e o [plano 9.1](progresso/plano-9-1-consignado-ao-cliente.md), seção 7. Branch `feat/consignado-vendas`; PR em rascunho até passar tudo no computador (economia de Actions).

- **Motor local:** migração 9 do SQLite (espelho das 11 tabelas novas, colunas de `clientes` e `movimentos_remessa`, rascunho do Novo Pedido, contador `semana-sequência`, fila das fotos; apaga o diretório da loja e marca a recarga dirigida); o pull pede `formato=2`; os nove tipos novos da outbox (formato 1) e o cadastro do cliente no formato 2; situação, pendência, semana atual e Dt. Cobrança sempre calculadas (nada de cópia do servidor mudada no lugar: recusar uma operação só tira as linhas provisórias).
- **Cálculo** em `packages/shared/consignado` (acerto, aplicação do pagamento, situação), testado com `packages/shared/exemplos/consignado-acerto.json`, o mesmo arquivo do servidor; no app, a nota `0000064-21` com a pendência da `0000063-32` dá número por número.
- **Telas** (§23.4 a §23.8): Gerenciamento Semanal (Pedidos com as quatro cores, Totais, Nova semana, seletor), Novo Pedido, Cobrança (Itens e Forma de Pagamento), Reposição, Troca, Remarcar, estornos, Clientes (cadastro com fotos por câmera ou arquivo, ficha, Lançar pagamento), Maletas e Pesquisar; textos em espanhol (padrão) e português; Representante e Cliente na tela e no glossário (parte 22).
- **Fotos do cliente:** arquivo criptografado (AES-256-GCM, chave derivada da do banco), fila de envio própria (três por vez; recomeça sozinha), câmera como única permissão liberada.
- **Telas antigas retiradas** (venda, parcelas, devolução e troca com garantia, crédito, pedir acerto, conferência obrigatória, meus números): fora do menu e das rotas e apagadas do código do app; nada apagado nos bancos.
- **Servidor:** `GET /api/vendedor/clientes` (e `/{id}`) passa a devolver só os clientes do próprio representante (404 para os de outro), com teste.
- **Dúvidas novas** (ADR-0016): D11 código da maleta (derivado do identificador, `M-XXXXXX`); D12 praça e Tam./Ton. não chegam ao Corona Vendas.
- **Não feito:** relatórios imprimíveis e WhatsApp (9.3); cenário em `testes-e2e` (não rodado); "a aplicar" na prévia.

## Leva 9: consignado ao cliente, Corona Gestão (tarefa 9.4, issue 225, 19/11/2026)

PR em rascunho até passar tudo localmente (economia de Actions). Só o Corona Gestão, o relatório do Fechamento no servidor e os docs; nada no Corona Vendas.

- **Fechamento da maleta** (Maletas → Fechamento da maleta): a dona escolhe a maleta que voltou, começa o fechamento, lê o código de cada peça (um id novo por leitura) e vê o relatório: enviadas, devolvidas pelos clientes, vendidas, ainda com clientes (com quem), lidas na volta e diferença; valor vendido, comissão dos clientes, recebido e pendências a receber. Concluir pede confirmação, devolve ao estoque o que foi lido e fecha a maleta; a diferença não é corrigida sozinha. A maleta fechada também aparece na lista (nova situação **Fechada**).
- **Relatório e arquivos:** `GET /api/dona/relatorios/maleta/fechamento?remessaId` (só ADMIN) monta as linhas e o rodapé a partir da MESMA leitura da tela (`ServicoDoFechamentoDaMaleta.ler`), com `recorte` ("Ver os registros") e páginas; o Corona Gestão gera PDF, Excel e CSV pelo mesmo motor dos outros relatórios (o rodapé em dinheiro sem coluna de valor passa a sair no arquivo). Teste de servidor (`RelatorioDoFechamentoDaMaletaTest`) e de tela (CSV com as mesmas linhas e totais).
- **Acerto antigo escondido:** `GET /api/configuracoes/telas` decide; com "não" somem o grupo Acertos do menu (Acertos, Pendências, Comissão por meta), o botão Acerto da tela inicial e do Painel da semana e o cartão de acertos do resumo; o endereço do acerto cai no início. Nada é apagado.
- **Consignado (só leitura):** menu **Consignado** com Notas dos clientes (filtros e detalhe: peças, acertos com DX/DV/VD, comissão, pendência, recibos por forma), Semanas dos representantes (totais por semana, leva às notas), Clientes dos representantes (ficha com documento, indicado por, como conheceu, comissão, quanto deve, peças com ele, notas e as três fotos, buscadas só quando a dona pede) e Avisos do consignado (marcar como visto). A ficha do cliente usa o `cadastro` novo da situação do cliente (`GET /api/consignado/clientes/{id}/situacao`).
- **Representante** no lugar de "vendedor" em todo o texto da tela do Corona Gestão, nos dois idiomas (es padrão, pt), nos relatórios e arquivos; glossário (seção "Corona Gestão: Representante e o consignado ao cliente"). Os nomes técnicos não mudaram.
- **Servidor (pequeno):** o OpenAPI da dona passou a incluir `/api/maletas/**`, `/api/consignado/**`, `/api/configuracoes/telas` e `/api/clientes/**` (as rotas da 9.1 não saíam no cliente gerado); `status=FECHADA` na lista de maletas; `cadastro` na situação do cliente. Cliente da dona regerado.
- **Não feito / pendências:** Dólar e Guarani no Fechamento e nas notas (os valores somam lançamentos de dias diferentes; só Real, ver dúvida no PR); mensagens de erro do servidor ainda dizem "vendedor" (texto do backend); relatórios antigos que citam o acerto (Acertos por vendedor e semana, Faltas e pendências etc.) continuam nas áreas de Relatórios; PDF do relatório não tem teste de arquivo binário (o CSV é conferido).

## Leva 9: consignado ao cliente, relatórios do Corona Vendas (tarefa 9.3, issue 224, 19/11/2026)

PR em rascunho até passar tudo localmente (economia de Actions). Branch `feat/consignado-relatorios-vendas`. [ADR-0016](decisoes/ADR-0016-consignado-ao-cliente.md) (ajustes da 9.3 no fim dele) e especificação §23.11.

- **Relatórios** (§23.11), montados do banco local, sem internet, com as mesmas fórmulas de `packages/shared/consignado`: Nota de saída (com espaço para assinatura; gerada de novo na Reposição), Relatório do acerto, Situação do cliente, Peças vendidas por cliente (com período), Totais da semana e Situação da maleta. Todos com DX/DV/VD em valores e itens, Real com Dólar e Guarani abaixo pela cotação do lançamento (sem cotação: só o Real e "Sem cotação"). Cada um **imprime, salva em PDF e prepara o WhatsApp** (guarda o PDF em Documentos › Corona Vendas › Relatórios, mostra a pasta e abre `https://wa.me/<número>?text=...` com a mensagem curta; o representante anexa e envia; sem internet o PDF fica guardado e a tela avisa). Botões nas telas: Cobrança (Nota de saída e Relatório do acerto), Novo Pedido e Reposição (Nota de saída), ficha do cliente (Situação e Peças vendidas com De/Até), Totais e Maletas. Espanhol (padrão) e português.
- **Acréscimos da orquestradora:** V053 com `remessas.codigo` (`0001`, `0002`...; existentes pela ordem de criação; único sem diferenciar maiúsculas) e `remessas.praca_nome`; pull formato 2 leva as duas colunas (o formato 1 não); migração local 10 (colunas + recarga dirigida de `remessas`, exemplo `banco-v10.sqlite`); código no Corona Vendas no lugar do `M-` provisório (Pesquisar e Cobrança o aceitam), no Corona Gestão (lista, ficha, nota da maleta, Fechamento) e no `GET /api/maletas/{id}/fechamento`; praça no cabeçalho e nos relatórios; coluna Tam./Ton. fora das telas e dos relatórios (D11 e D12 resolvidas).
- **Testes:** servidor (código em sequência e imutável, pull formato 2 com as colunas novas e formato 1 sem elas); `consignado-relatorios.test.ts` (a nota `0000064-21` número por número nos relatórios, cotação, sem cotação, código e praça); saída (WhatsApp, nome do arquivo, sem internet, sem telefone); folha na tela (pt e es) e o pedido de relatório na ponte.
- **Não feito / dúvidas:** a tabela de peças mostra preço e sub-total só em Real (os totais saem nas três moedas); relatório da Situação do cliente inclui também as notas Pendentes em "o que já vendeu"; o PDF vem do `printToPDF` do Electron (conferido por teste só até a fronteira; a impressão e o PDF de verdade não foram abertos à mão); o nome da praça é uma cópia no momento em que a maleta nasce.

## Leva 9: correções de tela do Corona Vendas (tarefa 9.6, issue 232, 20/11/2026)

PR 235 em rascunho. Referência: notebook 1366x768.

- **Primeira semana / largura:** `.vendas-conteudo` e `.vendas-cartao` passam a contar o espaço interno dentro da largura (`box-sizing: border-box`); a página não passa mais da janela e o botão "Empezar la semana" aparece. Espaços menores na tela principal.
- **Lançar pagamento (janela):** `.cs-janela` com altura máxima da tela; o texto rola por dentro e Cancelar e a ação ficam fixos embaixo (vale para todas as janelas de confirmação, também no Corona Gestão).
- **Tabela principal e outras:** valores e número da nota nunca quebram (`white-space: nowrap`), células mais compactas; o nome do cliente pode quebrar.
- **Comis. %:** notas Em aberto e Remarcado mostram a comissão do cliente (a §23.4 só zera DV, VD, comissão em R$ e líquido na Remarcada).
- **Títulos duplicados:** a legenda da tabela fica só para leitor de tela (`consignado-so-leitor`) onde já há título visível (ficha do cliente, Cobrança, Pesquisar).
- **Idioma:** o aviso do prazo sem internet (`textoDoPrazo`) agora sai em espanhol quando o programa está em espanhol. Conferidos os textos de entrada e avisos nos dois idiomas.
- **Pesquisar:** texto de exemplo curto ("Cliente, nota o maleta").
- **Testes:** `telas-do-consignado.test.tsx` (bloco 9.6), `indicador-de-envio.test.tsx` (aviso es/pt), `consignado-do-computador.test.ts` (Comis. % da Remarcada).
- **Prints (es, 1366x768):** `docs/capturas/9-6/` e `C:\Projetos\prints-consignado\9-6\espanhol\` (tirados com a tela real do Corona Vendas e dados de exemplo simulados, não no Electron).
- **Conferido sem mudar:** "Peças que estão com o cliente agora" é um título (h2) com lista, sem legenda: nada a mudar. "Pedidos da semana" (legenda) fica sob a aba "Pedidos" (texto diferente) e "Pedidos abiertos" (Cobrança) sob o título da tela "Cobranza": não são iguais, ficaram como estão.
- **Decisões que tomei:** os textos es do prazo ficaram em `shared/prazo.ts` (e não em `textos-es.ts`) porque o arquivo é compartilhado com o processo principal e já tinha os textos em pt; mudar isso é maior que esta tarefa. O ajuste de espaço dos campos vale só para `.vendas-cartao--larga` (entrada e troca de senha não mudam).
- **Resultados locais (20/11):** eslint completo (`npx eslint . --ignore-pattern ".claude/**"`) sem erros; typecheck 0 erros; format:check ok; seller-app 772 testes passam (1 pulado); packages/ui 48; owner-app 945 de 946 na rodada completa (1 estouro de tempo em `produtos.test.tsx`, "colar e arrastar", que passa sozinho, 34 de 34, também sem as minhas mudanças); barreira limpa (12 marcadores).
- **Não feito:** o aviso de prazo que a API devolve em texto pronto (recusas) continua como a API manda; a barreira e as verificações foram rodadas localmente (sem CI).

## Leva 9: consignado ao cliente, ajustes finais (tarefa 9.5, issue 229, 19/11/2026)

PR em rascunho até passar tudo localmente. Branch `fix/consignado-ajustes-finais`, sobre a 9.3 (PR 230, já na `main`).

- **Lançar pagamento com data** (§23.8): o Corona Vendas tem o campo "Data do pagamento" (hoje por padrão, nunca depois de hoje); a operação leva `dataDoPagamento` (opcional; sem ela vale o momento do lançamento, e operações antigas na outbox seguem iguais). O servidor confere de novo, em Brasília, pelo relógio dele: depois de hoje é recusado (`DATA_DO_PAGAMENTO_NO_FUTURO`, 422). Dia que já passou grava `pago_em` ao meio-dia de Brasília desse dia, e a cotação do recibo é a desse dia. Sem migração.
- **Cotação do lançamento na tela** (ADR-0006): Totais da semana, "quanto deve" da ficha do cliente e o resumo do acerto já salvo usam o relatório do consignado como fonte, com cada lançamento pela cotação do dia dele; enquanto ele não chega, ou se falhar, vale a de hoje. Prévia do acerto e Novo Pedido seguem com a de hoje (o lançamento é agora).
- **Busca de cliente sem acento** (nome e documento; também em Pesquisar e Cobrança, por nome do cliente e código da maleta): "jose" acha "José".
- **"Representante"** nas mensagens do servidor (`CodigoErro`, recusas de validação) e nos textos do app (es e pt); códigos intactos.
- **Corona Gestão:** os quatro relatórios financeiros do acerto antigo (§7.4: Acertos, Pendências, Esperado e contado, Comissões) somem da área Financeiro e as rotas caem no início enquanto `acerto_do_vendedor_visivel` for 0.
- **Situação do cliente** (item 6): "O que já vendeu" lista só as notas Fechadas e seus totais; as notas acertadas ainda Pendentes aparecem em "O que falta", com quanto cada uma ainda deve.
- **Não feito:** a data não vale para o pagamento feito dentro do Acerto (continua o momento do acerto); textos de dados antigos (ex.: categorias do caixa "Repasse do vendedor") não mudaram.

## Leva 9: PDF do Fechamento da maleta sem centavos (defeitos 1 e 6 do teste 9.10, 20/11/2026)

Branch `fix/pdf-fechamento-centavos`, PR em rascunho. **Causa raiz (defeito 1):** `formatarNumero` em `apps/owner-app/src/renderer/nucleo/exportacao/pdf.ts` decidia as casas decimais pelo TÍTULO da coluna (`(R$)`, `(US$)`, `%`, "Comiss"). Na seção Dinheiro do Fechamento o Real fica na 2ª coluna, sob o título de peças, e saía inteiro (289,90 virava 289). Agora quem decide é o próprio valor (com casas, mostra as casas; Guarani e contagens são inteiros). **Defeito 6:** o total em Dólar do Fechamento era texto `US$ 57.98` (ponto) ao lado do Real `289,90` no CSV; agora `US$ 57,98` (vírgula, como o glossário e o resto dos relatórios; o Excel guarda o Real como número e o Dólar como texto `US$ 57,98`). Testes novos em `exportacao.test.ts`. **Não feito:** colunas cortadas ("Refer...") no PDF de Produtos e custos (largura das colunas com três moedas; fica para outra tarefa).

## Leva 9: câmera do Corona Vendas sem imagem (defeito 3 do teste 9.10, 20/11/2026)

Branch `fix/vendas-camera`, PR 243 em rascunho. **Causa raiz:** em `CapturaDeFoto.abrirCamera` o fluxo da câmera era ligado ao `<video>` num `setTimeout(0)` depois de `setCamera(true)`; o `<video>` só existe depois que o React desenha a tela, e o cronômetro podia vencer essa corrida (`video.current` ainda vazio, `srcObject` nunca atribuído, largura 0). Em seguida "Usar esta foto" saía em silêncio porque `videoWidth === 0`. **Correção:** um `useEffect` em `[camera]` liga o fluxo ao vídeo quando ele já está na tela; "Usar esta foto" sem imagem ainda avisa ("A câmera ainda está abrindo..."); erros separados em português e espanhol (câmera bloqueada, sem câmera, outro erro), sempre com "Escolher um arquivo" à mão. **Provado:** teste de componente (jsdom, `getUserMedia` simulado) que força a pior ordem do cronômetro: vermelho no código antigo, verde no novo; Chromium com câmera falsa mostrou que a política de conteúdo (`default-src 'none'`) não bloqueia o `srcObject` (640x480) e os tratadores de permissão do Electron já liberam só vídeo. **Não provado:** o Electron real do Corona Vendas com câmera falsa (precisaria de login, computador liberado e semana no banco descartável) nem câmera física. O Corona Gestão não tem captura de câmera (só o Vendas), nada a corrigir lá.

## Leva 9: reabrir o Corona Vendas sempre pede a senha (defeito 2 do teste 9.10, 20/11/2026)

- **Causa:** ao reabrir com internet, a sessão guardada era renovada e `estouLogado` devolvia `dentro` sem o banco local aberto (ele só abre com a senha; a chave nunca fica em claro). A tela principal aparecia com banco fechado, sem prazo (aviso falso) e sem poder vender.
- **Correção:** novo estado `reabrir` quando há dados locais e o banco está fechado; a tela pede a senha ("Digite sua senha para continuar", pt/es), a entrada com internet abre o banco e liga o envio. Sem internet o fluxo "Entrar sem internet" continua igual.
- Revisão: se o banco não abrir ao entrar e já há dados locais, a entrada dá erro simples (pt/es), sem laço de tela de senha. A tela de reabrir traz o usuário deste computador preenchido e travado (o login fica também em `usuario.txt`, não é segredo, para ser lido com o banco fechado); outro usuário é recusado enquanto houver dados locais, sem mexer na sessão nem no banco. A primeira entrada (senha temporária) também guarda o usuário.
- Prova no Electron real (Playwright `_electron`, banco Postgres e API descartáveis em portas próprias 5497/8097, script fora do repositório): primeira entrada, cadastro de cliente com a API parada (1 item aguardando envio), fechar, reabrir com internet: pede a senha, usuário travado, sem tela principal nem aviso falso; senha errada continua na tela; senha certa abre o banco e o cadastro pendente chega ao servidor.
- 2ª revisão: quem não é dono dos dados não fica preso. A tela de reabrir tem "Este computador é de outra pessoa" com confirmação em duas etapas (avisa que as vendas ainda não enviadas da pessoa anterior não saem por este computador). Ao confirmar, sai a sessão, o banco e a chave antigos são guardados à parte (`banco.sqlite.ilegivel-...` e `.chave.json`, nunca apagados), o `usuario.txt` é removido e a tela volta ao login com usuário livre. Sem a confirmação, outro usuário continua recusado. A mensagem `OUTRO_USUARIO` agora diz o que fazer e não afirma que há vendas pendentes. O `usuario.txt` fica na pasta `dados` (que o apagar da dona remove inteira) e o login "sem internet" confere o mesmo valor (guardado junto, por `lembrar`). Limite que fica: o servidor só deixa um representante por computador; outro representante entra só depois de a dona liberar o computador.
- Prova no Electron real também da saída: confirmação em duas etapas, desistir mantém travado, confirmar remove `usuario.txt`, guarda banco e chave, volta ao login livre e o usuário entra com banco novo.
- Testes: `abrir-sem-internet.test.ts`, `servico-do-banco.test.ts` e `telas.test.tsx`.

## Leva 9: acabamento final do consignado (tarefa 9.9, issue 238, 20/11/2026)

PR 240 em rascunho. Só testes locais (sem CI).

- **Dt. Acerto antes da saída (item 1):** já estava pronto na 9.8 (campo com `min`, mensagem simples, recusa no motor local com `DATA_DO_ACERTO_ANTES_DA_SAIDA` e testes em `telas-do-consignado.test.tsx` e `consignado-do-computador.test.ts`); conferido, sem mudança. Resta só o caso do relógio atrasado do computador (o servidor recusa e aparece em "envios com problema").
- **Sobra depois de estorno (item 2):** `reaplicarSobras` no Corona Vendas (`operacoes-do-consignado.ts`), como o servidor: depois de acerto, pagamento lançado, estorno de acerto e estorno de pagamento, o "a aplicar" de cada recibo valendo entra no débito mais antigo com saldo (recibos do mais antigo ao mais novo), com `aplicarPagamento` de `packages/shared/consignado`. Paridade completa: o novo caso `sobraDepoisDeEstorno` de `packages/shared/exemplos/consignado-acerto.json` é lido pelo Corona Vendas e pelo servidor (`DataDoAcertoTest.sobraDepoisDeEstornoChegaAosMesmosNumerosDoComputador`), com os mesmos números. Em `registrarAcerto` o computador também reaplica a sobra antes de somar as pendências, como o servidor (teste com recibo de sobra vindo do pull).
- **Versão 1.1.0 (item 3):** `package.json` do Corona Gestão e do Corona Vendas (e o lock).
- **Roteiro (item 4):** `docs/roteiro-teste-consignado.md`.
- **Prints e guia (item 5):** fora do Git, em `C:\Projetos\prints-consignado\9-9\` (pt e es) e os PDFs `corona-vendas-telas-v2.pdf` e `corona-vendas-telas-v2-es.pdf`. Como o e2e só cobre o Corona Gestão, foram tirados com a tela real do Corona Vendas num servidor Vite temporário (1366x768) ligado ao motor local real (banco descartável, dados inventados); a ficha do produto do Gestão com Tam./Ton. pelo mesmo método, com ponte simulada. Os arquivos temporários foram apagados.

## Leva 9: acabamentos do consignado (tarefa 9.8, issue 234, 20/11/2026)

**Situação: código feito no PR 237 (rascunho); verificações locais no PR.** Branch `feat/acabamentos-consignado-9-8`. Só testes locais (sem CI). Nunca `gh pr ready`.

- **Item 1, numeração separada de notas e recibos.** Servidor: V054 troca o índice único de `numeros_da_semana` para `(vendedor_id, semana_id, tipo, sequencia)`; `ServicoDeNotas.reservarNumero` filtra por tipo (reenvio do mesmo id continua inofensivo; número repetido do mesmo tipo continua `NUMERO_REPETIDO`). Corona Vendas: migração local 11 dá ao recibo o contador próprio (`proxima_sequencia_recibo`); a coluna antiga segue sendo a das notas; na troca de computador cada tipo continua do maior do espelho mais um. O recibo aparece como `R 0000065-01` em toda a tela (Cobrança, ficha do cliente, Relatório do acerto, Totais) e no Corona Gestão (pt e es); o número nunca é gravado com o `R`.
- **Item 3, Dt. Acerto.** Campo na Cobrança (hoje por padrão, `max` hoje, `min` o dia da saída; mostra Dólar e Guarani do dia escolhido, ou "Sem cotação"). V055 `acertos_nota.registrado_em` (o momento do lançamento, imutável pelo gatilho); `acertado_em` é a Dt. Acerto (hoje = o momento; dia passado = meio-dia de Brasília); o recibo do acerto e a cotação usam esse instante. A ordem dos débitos passou para `registrado_em` no servidor e no computador (mesmos números, lidos de `packages/shared/exemplos/consignado-acerto.json`). Erros novos `DATA_DO_ACERTO_NO_FUTURO` e `DATA_DO_ACERTO_ANTES_DA_SAIDA` (pt e es). `dataDoAcerto` entra no resumo canônico só quando vem (operação antiga tem o mesmo SHA-256). Pull formato 2 leva `registrado_em`.
- **Item 2, Dólar e Guarani por linha.** Relatórios do Corona Vendas: sub-total da Nota de saída, valor das peças vendidas, notas da Situação do cliente e peças vendidas por cliente trazem as três moedas pela cotação do dia do lançamento; sem cotação, só o Real. Fechamento da maleta (aba Dinheiro): cada acerto e cada recibo pela cotação do dia dele (`Valores` do servidor ganhou os convertidos; o rateio em Real não mudou); a tela, o PDF, o Excel e o CSV mostram Dólar e Guarani.
- **Item 4, "representante".** V056 troca só o nome visível das duas categorias do sistema do caixa ("Repasse do representante", "Pagamento ao representante"), sem desligar gatilho (a função de proteção aceita só essas duas trocas) e sem reescrever lançamentos já gravados (imutáveis). Códigos, ids e valores não mudam. Os lançamentos novos já saem com a descrição "representante".
- **Item 5, Tam./Ton.** V057 `produtos.tam_ton` (opcional, até 30 letras); campo no cadastro do produto do Corona Gestão e coluna opcional na importação por planilha (planilha sem o valor não apaga o que existe); só no pull formato 2; Corona Vendas migração local 12 (coluna e recarga dirigida dos produtos) e coluna Tam./Ton. no Novo Pedido, na Cobrança, na Nota de saída e no Relatório do acerto.
- **Para quem retoma:** exemplos `apps/seller-app/exemplos-do-banco/banco-v11.sqlite` e `banco-v12.sqlite` (gerados uma vez); clientes da API regerados (`npm run api:clientes`).
- **Premissa a confirmar:** não há Corona Vendas da leva 9 em produção (a conta 1 não confirmou); se houver, a coluna nova no formato 2 pede formato 3 e isto vira BLOQUEADO.

## Leva 9: correções do Corona Gestão (tarefa 9.7, issue 233, 20/11/2026)

**Situação: PR 236 em rascunho (só testes locais; sem CI).** Branch `fix/correcoes-gestao-9-7`.

- **Fechamento em duas abas** (§23.10): Peças da maleta e Dinheiro; PDF, Excel e CSV com duas seções (`secoes` na grade de exportação). **Em espanhol:** título, colunas, abas, totais e cabeçalho dos arquivos ("Filtros") traduzidos; tela e relatório revistos nos dois idiomas.
- **Peça de outra maleta:** novo erro `PECA_NAO_E_DESTA_MALETA` (422) com a maleta de onde ela é, se achar; o Corona Gestão mostra o texto em pt e es.
- **Tela inicial em es:** todos os avisos de "Lo que necesita su atención" traduzidos (`idioma/es/avisos-da-dona.ts`); o que o servidor criar depois aparece como veio.
- **Menu:** com `acertoDoVendedorVisivel` falso somem também Devoluções e créditos e Vendas de computador bloqueado; rotas intactas.
- **Cliente (dona):** Comissão % (0 a 40, padrão 30), documento livre com tipo, indicado por, como conheceu; CPF só é conferido no tipo CPF; D10 com mensagem simples no servidor e campo travado na tela. Backend: `ServicoDeClientes`, `ClientesDaDonaController`, `Cliente`; clientes da API regerados.
- **Testes:** `CadastrosBasicosTest` (2 novos), `FechamentoDaMaletaTest` (1 novo); `consignado.test.tsx`, `cadastros.test.tsx` e `espanhol-9-7.test.ts` no Gestão. Prints (es): `C:/Projetos/prints-consignado/9-7/espanhol/`.
- **Não feito:** teste próprio do PDF/Excel com duas seções (cobertos pelo CSV, que usa as mesmas linhas); busca de cliente pela dona ainda só por CPF (não por documento livre).

## Corona Gestão: menu Relatórios por área (issue 216, 17/11/2026)

**Situação: pronto para revisão, PR 217.** O menu lateral tinha um item por relatório (cerca de 60). Agora há um grupo só, **Relatórios** (ES: Informes), com um item por área: Cadastros, Estoque, Compras, Maletas, Devoluções e trocas, Vendas, Financeiro, Controle e Conferências. Cada área abre uma página de cartões (título, uma linha do que mostra, ícone dourado); o clique abre o relatório como antes, com "‹ Voltar para Relatórios de <área>" no alto e a área destacada no menu. Só navegação: nenhum relatório mudou por dentro, nenhuma rota de relatório sumiu (atalhos da tela inicial e "de onde saiu o número" abrem direto), sem mudança de API nem de Corona Vendas. O grupo "Conferência" do menu virou a área Conferências (dinheiro, de hoje, do estoque, das devoluções e trocas). Testes de tela passaram a abrir o relatório pela área (`apoio-de-testes.ts`). Fotos: `C:/Projetos/telas-menu/`.

## Corona Gestão em espanhol e português (issue 213, 17/11/2026)

**PR 215** (`feat/gestao-em-dois-idiomas`). O responsável decidiu que os dois apps ficam bilíngues (espanhol padrão, português opcional) para o teste de uso de 18/11; o Corona Vendas é a issue 212. Só textos e telas: nenhuma regra, rota ou resposta da API mudou (os dois `api-client` ficaram sem diff). **Feito:** `apps/owner-app/src/renderer/idioma/` (idioma atual, `textosVivos`, seletor **ES / PT** na barra do topo e na entrada, com nome completo no leitor de tela); a escolha fica num arquivo da pasta de dados do programa, gravado pelo processo principal (a tela não usa `localStorage`); a troca recarrega a tela no mesmo endereço (pergunta antes se houver algo por salvar). Todos os `textos-*.ts` viraram dicionário `pt` + `idioma/es/*.ts` com o mesmo formato (o TypeScript e o `idioma.test.ts` falham se faltar ou sobrar chave, função com outros argumentos ou palavra em português no espanhol). Textos soltos das telas, regras (`codigos`, `estoque`, planilhas), arquivos exportados (PDF, Excel, CSV: página, "gerado em", Sim/Não, situação) e as definições dos relatórios (tabela `relatorios-mapa.ts`) também têm os dois idiomas. Erros da API: texto em espanhol por `CodigoErro` (191 códigos; o teste confere o enum do backend), código desconhecido mostra o texto da API. Datas e números pelo idioma (`es-PY` / `pt-BR`); dinheiro continua R$, US$ e Gs. Planilhas aceitam os títulos de coluna em espanhol (cantidad, costo, precio...). Fotos em `C:/Projetos/telas-idiomas/gestao/`. **Não feito:** textos que o **servidor** monta em português (avisos da tela inicial, mensagens de campo recusado, alguns relatórios) continuam como a API manda; o seletor é local de `apps/owner-app` (a #212 já está na main, mas o seletor dela mora em `apps/seller-app`, não em `packages/ui`, então não havia o que reaproveitar; unificar num componente comum fica para depois); `packages/ui` não foi tocado. O glossário ganhou a parte 21 com os termos da dona e a lista de palavras proibidas em espanhol passou a valer também aqui (teste). **Dúvidas:** tratamento da dona por "usted" (o Vendas usa "vos"); "Boleto" no Gestão e "Boleta" no glossário do Vendas; CPF/CNPJ mantidos como estão (o Vendas diz "documento").

## Proposta visual dos apps (issue 141, 17/11/2026)

Página única `docs/marca/proposta-visual.html` (abre sem internet; imagens embutidas): ícones do Corona Gestão e do Corona Vendas em 3 estilos (A, B, C) em 256, 48, 32 e 16 px e na barra de tarefas e área de trabalho do Windows, tela de entrada dos dois apps em 2 variações, tela de venda de exemplo e a linha "por que é fácil de usar" em cada variação. Especificação v1.27 (§18 e §22). **Feito:** só a proposta e a documentação. **Escolha do responsável:** ícones C, entrada 1 e a venda como na proposta. **Aplicada na issue 205 (PR 206):** ícones C nos dois apps (`scripts/gerar-icones.py` gera `.ico` 256/48/32/16 e PNG em `apps/<app>/build/`, dourado do Vendas mais suave; ligados ao electron-builder e à janela em desenvolvimento), paleta e tamanhos das seções 2 e 4 em `packages/ui` (letra de 17 px, botão principal de 56 px na cor do app: vinho no Gestão, dourado no Vendas, via `data-app` no `<html>`), entrada em cartão com logo, "Mostrar" na senha e avisos com ícone, cabeçalho com o símbolo, títulos em letra de marca com filete dourado e a venda com o total em destaque. Só visual: nenhuma regra, API ou fluxo mudou. **Não feito:** a tela de venda continua em uma coluna (a proposta mostra o resumo ao lado; mudar isso mexe na estrutura da tela). Conferência visual feita numa página de prévia descartável, não nos apps completos com API. **Dúvida:** os nomes das telas em espanhol ("Corona Gestión", "Corona Ventas") não estão no glossário.

## Corona Vendas em dois idiomas (issue 212, 17/11/2026)

**Situação: pronto para revisão, PR 214.** O Corona Vendas fala **espanhol (padrão) e português**. Troca "ES | PT" na barra do topo de todas as telas (perto do "Sair") e na tela de entrada; nome completo ao passar o mouse e para leitor de tela; vale na hora e fica guardada no computador (arquivo `idioma.txt` na pasta de dados, pela ponte; a tela continua sem usar armazenamento do navegador). Textos: `textos-pt.ts` e `textos-es.ts` (mesmas chaves, o compilador e `idioma.test.tsx` recusam diferença); erros pelo código (`CodigoErro` e códigos do computador) em `erros-es.ts` (em português vale a mensagem que veio); componentes comuns no idioma pelo `componentes-do-vendedor.tsx`; datas e horas no formato do idioma. Glossário: parte 20 (coluna em espanhol e palavras proibidas em espanhol, também conferidas por teste). Nenhuma regra, rota ou resposta da API mudou (`api:clientes` sem diferença). **Fica para depois:** o Corona Gestão em espanhol (depois do teste de 18/11); o texto da lista de "envios não aceitos" (`descricao`) e o detalhe numérico de algumas recusas locais vêm em português do computador.

## Correção: motivo da recusa do servidor na tela (issue 219, achado A1, 17/11/2026)

**Situação: código e testes prontos, PR 220 em rascunho.** Quando o servidor recusa um dado (`DADOS_INVALIDOS`), os dois apps mostram o motivo (o texto de cada campo recusado) junto da frase geral, sem repetir o que o formulário já mostra no campo. No Corona Vendas o `campos` passou a atravessar o processo principal e a ponte. **Pendente (tarefa futura):** em espanhol só a frase geral é traduzida; o motivo sai em português, como o servidor manda. Traduzir cada motivo pede uma chave estável por motivo no servidor.

## Correção: diferença da troca com venda a prazo (issue 208, 17/11/2026)

**Situação: código pronto, PR 209 aguardando revisão** (crítica: financeiro + sync). A diferença da troca passou a ser total de B − valor em crédito de A: com A a prazo, o que A abate nas próprias parcelas não conta como pago por B. O mesmo número na prévia do Corona Vendas, na linha provisória, na lista, na tela da dona, no relatório e no painel (todos leem `trocas.diferenca`). **Feito:** `ServicoDeTrocas` grava a fórmula nova e a auditoria guarda `valor_em_credito`; migração V048 troca só a regra de `corona.conferir_troca()` (o gatilho de imutabilidade continua ligado e **nenhum dado foi corrigido**, porque ainda não há produção: bancos de desenvolvimento e teste são recriados); função `diferencaDaTroca` no Corona Vendas, usada na prévia e na gravação local; `ServicoDeDevolucoes` desfaz tudo com 409 `DEVOLUCAO_NAO_CONFERE` se o abatido de fato não bate com o calculado; leitura do acerto com chave duplicada dá 409 `LEITURA_JA_REGISTRADA_DIFERENTE` em vez de 500; ADR-0014 (itens 8, 10 e 12), especificação v1.28 e glossário. Testes: os cinco exemplos do plano (backend e Corona Vendas), a leitura da dona e do vendedor, o banco conferindo a fórmula nova, o 409 do abatimento (espião) e o 409 da leitura repetida (chave duplicada provocada de forma determinística). **Não feito:** nenhuma correção de trocas já gravadas (não existem); sem caso novo na tela da dona nem na lista do vendedor (as telas só leem o número, sem lógica); sem cenário novo em `RelatoriosDeDevolucaoTest` e `PainelSemanalTest` com troca a prazo (o painel e o relatório leem a mesma coluna, coberta pelo teste de leitura). **Dúvidas:** —.

## Pendências técnicas da auditoria, leva 1 (17/11/2026)

Issue 207, **PR 210** (`fix/pendencias-tecnicas-1`), sem mudar regra de negócio nem o `api-client-vendedor`. **Feito:** M3 em parte (as consultas por venda viraram lote; limite e paginação ficam como tarefa), M4 (exceção no ADR-0006 e teste do SQL), M5 (marcadores de custo), M6 (teste do glossário nos dois apps), B1 (só o `index.html` empacotado), B2 (botões em `textos.ts`), B6 (`moedas.ts` em `packages/shared`), "Desativar" virou "Inativar" em usuários e produtos (glossário e a mensagem da dona "Você não pode inativar o seu próprio acesso."), pendência 10 marcada como resolvida pelo PR 206. **Já estavam resolvidos:** M8 e B5 na documentação (PR 79; o `PROGRESSO` ainda tinha a 5.14 "Em revisão", corrigido aqui). **Não feito:** paginação da rota Minhas vendas; o script `barreira:varrer` achar o pacote sozinho; "desativado" nas mensagens do vendedor e de vendedores/peças em maleta (mudam a resposta da API).

## Auditoria geral (check-up) de 11/11/2026

Revisão do que foi feito nas Fases 0 a 4 e na Fase 9 mínima, antes da Fase 5: [relatório](auditoria/2026-11-11-checkup.md) (PR 75). Três achados altos, cada um com PR próprio e teste que falha antes: ordem das travas do estoque (PR 76), segunda trava do saldo da maleta no banco (PR 77) e Dólar e Guarani pela cotação do dia de cada lançamento no Corona Vendas (PR 78). Médios e baixos ficam no relatório como tarefas.

## Leva de correções antes da Fase 5 (11/11/2026)

Um PR por item, a partir do relatório da auditoria: **PR 80** (M7, testes isolados), **PR 81** (M2 e B4, 409 na idempotência), **PR 82** (B7, `CHECK` do sinal na maleta, V025), **PR 83** (M1, nomes únicos no OpenAPI), **PR 84** (D1, "Minha maleta" pela cotação de hoje), **PR 85** (D2, vendedor inativo não vende e inativar desativa o usuário), **PR 86** (limite de consignação obrigatório com "Sem limite", V026) e este de documentos. Antes da Fase 5 ficam só os médios M3, M4, M5 e M6 e os baixos B1, B2, B3 e B6 do relatório.

## Pendências abertas

- Fase 3 (maleta), para a dona ou o responsável: (dúvidas 1, 2 e 6 do ADR-0010 resolvidas pelo responsável em 11/11/2026: limite a preço de venda congelado, reposição dentro do limite, limite obrigatório com "Sem limite" explícito e zero valendo zero; PR 86 e tarefa 7.2); peça repetida na mesma maleta (dúvida 3, hoje uma linha por peça); foto na nota (dúvida 4); prazo de atraso (hoje 7 dias, dúvida 5); formato do número da maleta (hoje S12-V7-1). Com o responsável: leitor de código físico e app instalado ainda não testados. **A Fase 4 herda:** conferência da maleta, dispositivo único por maleta e leitura da própria maleta pelo vendedor sem custo. O ADR-0010 está Aceito. ([tarefa 3.8](progresso/fase-3.md#tarefa-38-fechamento-da-fase-3))

- Fase 2: a dona aceitar a saída recusada quando falta peça (ADR-0008); formato do código da loja no cadastro rápido (ADR-0007, item 5); foto nos arquivos exportados e ordenação por coluna dos relatórios de estoque; leitor de código real e pacote instalado ainda não testados. ([tarefas 2.1 a 2.9](progresso/fase-2.md#tarefa-29-fechamento-da-fase-2))

O que ainda está em aberto nas tarefas concluídas (o que já foi resolvido por tarefa seguinte não entra). Atualize ao fechar cada item.

- Auditoria de 11/11/2026: os achados médios e baixos e as decisões D1 e D2 de [auditoria/2026-11-11-checkup.md](auditoria/2026-11-11-checkup.md) viram tarefas. ([auditoria](auditoria/2026-11-11-checkup.md))

- Pendências do cliente (§17 e §21 da especificação), entre elas a pendência 12, "Entrada" (resposta do cliente antes da Fase 3). ([tarefa 1](progresso/fase-0.md#tarefa-1-especificação-v11-com-as-decisões-da-fase-0))
- Nome de tela de cada relatório: definido na tarefa daquele relatório. ([tarefa 2.1](progresso/fase-0.md#tarefa-21-decisões-do-responsável-especificação-v13-e-glossário)) **Relatórios de cadastro: resolvido na tarefa 1.12 (glossário).** Os das outras áreas seguem a regra.
- Base da comissão (§17.6) e retenção de `sessoes` e `tentativas_login` (ADR futuro). ([tarefa 3](progresso/fase-0.md#tarefa-3-adrs-de-fundação))
- ADR-0005 (SQLCipher): aceito; os itens do spike foram provados na tarefa 5.2 (falta só queda de energia de verdade). ([tarefa 5.2](progresso/fase-5.md#tarefa-52-banco-local-criptografado-corona-vendas))
- `npm audit` com avisos moderados em dependências de desenvolvimento (Dependabot). ([tarefa 4](progresso/fase-0.md#tarefa-4-esqueleto-do-monorepo))
- Teste automático das palavras proibidas do glossário contra as mensagens da API (tarefa que ler os blocos do glossário). ([tarefa 6](progresso/fase-0.md#tarefa-6-esqueleto-do-backend)) **Resolvida na tarefa 1.4.**
- Vulnerabilidade sem nota de gravidade no OSV não reprova o CI. ([tarefa 7](progresso/fase-0.md#tarefa-7-ci-e-dependabot))
- Rotas `/sync/push` e `/sync/pull`, `sync_log`, idempotência, cursor inválido e filtro por vendedor (Fase 5). ([tarefa 8](progresso/fase-0.md#tarefa-8-convenções-do-schema-e-sync_seq-seguro)) **Resolvida na Fase 5 (tarefas 5.4 e 5.5; testes de duas pontas na 5.12).**
- Chave estrangeira de `origem_dispositivo` para `dispositivos`; validação do id nos DTOs; alerta de atraso do pull. ([tarefa 8](progresso/fase-0.md#tarefa-8-convenções-do-schema-e-sync_seq-seguro)) **Resolvida na Fase 5 (5.3 e 5.11).**
- Valor mínimo de parcela (Fase 4); backup de produção e envio para fora da VPS (escritos na Fase 9 mínima, tarefa 9.3; o teste na VPS e o Google Drive dependem do responsável). ([tarefa 8](progresso/fase-0.md#tarefa-8-convenções-do-schema-e-sync_seq-seguro))
- Telas e rota das cotações na Fase 1 (a dona, com o aviso); rota do vendedor na Fase 4; pull na Fase 5; `cotacao_id` no acerto na Fase 7; conversão com `BigInt` no TypeScript quando o primeiro front-end mostrar valores (mesmos exemplos do ADR-0006). ([tarefa 8.1](progresso/fase-0.md#tarefa-81-três-moedas-e-cotação-diária-só-documentos)) **Resolvida na tarefa 1.7 (rota) e 1.8 (tela).**
- Dúvida do ADR-0006: incluir o aviso da cotação na lista da §19.3; pendência 13 da §17 (cartão), para o cliente. ([tarefa 8.1](progresso/fase-0.md#tarefa-81-três-moedas-e-cotação-diária-só-documentos))
- Chave estrangeira de `usuarios.vendedor_id` para `vendedores` e `CHECK` "VENDEDOR tem vendedor_id" (Fase 1). ([tarefa 9](progresso/fase-0.md#tarefa-9-usuários-perfis-e-login-com-jwt)) **Resolvida na tarefa 1.3.**
- Fase 1: auditoria "pelo servidor" da ação do comando; telas (senha mostrada uma vez, listar, editar e desativar usuários). ([tarefa 10](progresso/fase-0.md#tarefa-10-a-dona-cria-usuários-e-redefine-a-senha-temporária)) **Resolvida na tarefa 1.4 (auditoria) e 1.8 (telas).**
- `npm run api:redefinir-senha` e `docker compose exec api ...` não rodados de ponta a ponta (o contêiner existe desde a tarefa 9.2, mas o comando ainda não foi rodado nele; fica para o teste na VPS). ([tarefa 10](progresso/fase-0.md#tarefa-10-a-dona-cria-usuários-e-redefine-a-senha-temporária))
- Mais de uma instância da API pede um ADR (a trava por IP fica na memória). ([tarefa 11](progresso/fase-0.md#tarefa-11-sessão-longa-limite-de-tentativas-e-registro-de-acessos))
- Fase 1: desativar usuário revoga as famílias. Fase 5: tabela `dispositivos`, segundo aparelho e prazo offline. ([tarefa 11](progresso/fase-0.md#tarefa-11-sessão-longa-limite-de-tentativas-e-registro-de-acessos)) **Resolvida na tarefa 1.4 (a parte da Fase 1).**
- Corona Vendas: prazo offline guardado mas ainda não aplicado, login offline e bloqueio do segundo aparelho (Fase 5). **Instalador, ícone, atualização automática e endereço da API no build: resolvidos na tarefa 9.7 (PR 61).** ([tarefa 16](progresso/fase-0.md#tarefa-16-corona-vendas-com-login-online-e-barreira-contra-código-da-dona)) **Resolvido na Fase 5 (5.3 e 5.8): falta só o teste com o vendedor real, pendência 14 do responsável.**
- Corona Vendas: o login que entra, a troca de senha e a tela inicial só foram vistos nos testes, não com conta de vendedor real (fica para o teste de uso, com o vendedor de teste da tarefa 17). ([tarefa 16](progresso/fase-0.md#tarefa-16-corona-vendas-com-login-online-e-barreira-contra-código-da-dona))

- Vendedor de demonstração sem cadastro de vendedor (`vendedor_id` vazio) até a Fase 1. ([tarefa 17](progresso/fase-0.md#tarefa-17-vs-code-setup-e-roteiro-do-teste-de-uso)) **Resolvida na tarefa 1.3.**
- Cotações: o calendário de feriados fica no código (feriado nacional novo exige mudança); a busca roda dentro da API (uma instância só); retenção de `cotacoes` não definida. ([tarefa 19](progresso/fase-0.md#tarefa-19-cotações-do-banco-central))
- Etiquetas: a dona ainda não confirmou o formato (leitura no Bloco de Notas, impressora, preço = custo x 7?); a Fase 1 usa o padrão seguro do ADR-0007, que está Proposto, aguardando o responsável. ([tarefa 1.1](decisoes/ADR-0007-codigos-das-etiquetas.md))
- Cadastros básicos: excluir categoria ou fornecedor em uso só pode ser bloqueado quando o produto existir (1.5); praça e restrição em uso já são bloqueadas (1.3); divisão sincronizável x só do servidor a confirmar. ([tarefa 1.2](progresso/fase-1.md#tarefa-12-cadastros-básicos-backend)) **Categoria e fornecedor em uso por produto: resolvido na tarefa 1.5.**
- Aniversariantes de clientes, situação de cliente e fornecedor e resultado das importações: **resolvidos nas tarefas 1.13 e 1.14**. Em aberto: a dona confirmar que a data de nascimento do cliente vai ao app do vendedor; alinhar "Desativar" para "Inativar" em usuários e produtos. ([tarefa 1.14](progresso/fase-1.md#tarefa-114-ativoinativo-em-todos-os-cadastros-e-data-de-nascimento-do-cliente))

## Correção dos defeitos 4, 5 e 7 do relatório de teste 9.10 (Corona Vendas, 20/11/2026)

Branch `fix/vendas-semanas-2o-computador`. Defeito 4: a tela inicial lia o painel só ao abrir e não de novo depois do pull (no 2º computador, o pull termina depois); agora `useConsulta` (e `useRelatorioDaTela`) recarrega quando `dadosAte` do estado do envio muda, valendo também para Clientes, Cobrança e relatórios, sem apagar o dado da tela. Defeito 5: a Situação do cliente somava só o pago no ato do acerto; agora o pago da nota é tudo que os recibos valendo aplicaram ao acerto dela (`aplicacoes_recibo`: o do acerto e os de Lançar pagamento), sem contar duas vezes o que o recibo do acerto pagou de notas antigas; o estorno do recibo desfaz a soma. Defeito 7: a Troca do consignado não gera crédito nem pagamento (§23.4); a tela mostra o valor das duas peças e quanto a nota sobe ou desce, e o roteiro e a §23.4 foram ajustados.

## Pendências do relatório de teste 9.10 (Corona Gestão, 20/11/2026)

Branch `fix/pendencias-teste-9-10`. PDF de Produtos com três moedas: as colunas são medidas pelo conteúdo, os títulos quebram em duas linhas e a fonte encolhe (de 7 até 5) em vez de cortar com "..."; só texto livre longo ainda pode ser cortado se nem a fonte mínima bastar. Fechamento da maleta: o Dólar e o Guarani dos totais saem como número (Excel com formato `US$ #,##0.00` e `Gs. #,##0`; CSV só com o número, vírgula decimal como o Real; PDF com a moeda na frente e milhar com ponto), tudo a partir de centavos em texto, sem float. Nota da maleta em PDF: nova coluna Tam./Ton. (a rota `/api/dona/remessas/{id}/nota` passou a trazer `tamTon` de cada peça). Pendente de decisão: Dt. Acerto com relógio atrasado (o servidor compara com a saída já corrigida pelo relógio dele, o Vendas compara com a hora local).

## Restos do relatório de teste 9.10 (Corona Vendas e API, 21/11/2026)

Branch `fix/restos-teste-9-10`. (1) Linha zerada sem cotação não mostra mais "US$ 0,00 · Gs. 0": a soma convertida (Vendas, `relatorios-do-consignado.ts`; API, `ServicoDoFechamentoDaMaleta`) devolve Dólar e Guarani vazios quando só há zeros e nenhuma cotação, e a tela escreve só o Real e "Sem cotação" (PDF e CSV seguem os mesmos valores). (2) O acerto salvo mostra "Ficou devendo" do dia do acerto e, se hoje o saldo da nota for outro (pagamento ou sobra aplicada depois), a linha "Deve agora" com uma frase explicando; a origem do 348,97 contra 294,70 era só isso (o valor do acerto é fixo e a sobra de 54,27 abateu depois). (3) A ficha do cliente mostra "Sobrou R$ X de pagamento deste cliente que ainda não foi usado em nenhuma nota" (`sobraAAplicar`, soma dos recibos valendo menos o que já foi aplicado). (4) Dt. Acerto: o Vendas usa a diferença de relógio guardada no último contato (hora do servidor menos hora local do mesmo instante, ignorada abaixo de 5 minutos) para corrigir "hoje" e o dia da saída (só da nota ainda não enviada; a que veio do servidor já vem corrigida) e mostra erro claro em português se a data escolhida for anterior; o acerto "de hoje" nunca é barrado por isso. Sem diferença guardada, nada muda. A regra do servidor não mudou. Soma vazia ou só de partes zeradas sem cotação do dia também sai só em Real, no Vendas e na API (que passou a olhar se existe alguma cotação). Limite conhecido: nota já enviada, mas ainda não devolvida pelo pull (ENVIADO, que nunca sai da fila), segue com a saída local sem correção. O campo de data usa como mínimo o dia da saída corrigido. Testes (21/11/2026, depois da revisão): Vendas 861 passaram; API `./mvnw verify` exit 0, 1852 testes.

### Relatórios em tabela com linhas

Branch `fix/relatorios-em-tabela`. Todo PDF e relatório que lista itens sai como tabela de verdade: bordas finas entre linhas e colunas, cabeçalho com fundo cinza claro, números à direita, cabeçalho repetido em cada página e linha nunca cortada. Corona Gestão: o gerador de PDF à mão (`pdf.ts`, usado pela nota da maleta e pelo acerto) ganhou `fundoCinza` e `linhasDaTabela`, aplicados à grade dos relatórios, à nota da maleta e ao acerto (que agora alinha à direita as colunas só de números). Corona Vendas: um só trecho de `estilos.css` (`.relatorio-folha`) vale para nota de saída, relatórios e PDF do consignado. PDFs de amostra gerados e conferidos por imagem. Fora do escopo: as tabelas da tela (não impressas) do Corona Gestão.

### Data do retorno

Branch `fix/data-do-retorno`. "Dt. Cobrança" / "Data de cobrança" / "Fecha de cobro" viraram "Data do retorno" / "Fecha de retorno" em todo o Corona Vendas (pedido, cobrança, pesquisa, semanal, notas e relatórios) e no Corona Gestão (que já mostrava a data, agora com o mesmo nome). Padrão conferido: hoje + 45 dias, editável, com teste novo. Reposição de nota de semana anterior continua herdando a data da nota de origem (regra da §23.4); dúvida levada ao responsável.

## Ajustes de telas e relatórios (23/11/2026)

### Preço unitário

Branch `fix/preco-unitario`. Toda coluna ou rótulo que mostra o preço de uma peça (maleta, nota de saída, produtos, consulta de código, venda, acerto) passou a se chamar "Preço unitário" (ES: "Precio unitario"), nos dois apps; glossário e §23 da especificação atualizados. "Preço de custo", "Preço de venda", totais e subtotais não mudaram.

## Revisão completa dos dois apps e da API (23/11/2026)

Branch `fix/revisao-23-11`, [relatório](auditoria/2026-11-23-revisao.md). Todas as verificações locais rodadas (lint, tipos, formato, testes de cada app e pacote, API com 1896 testes, e2e e duas pontas). **Corrigido, com teste:** os atalhos "Montar maleta", "Cadastrar produto" e "Relatórios" da tela inicial mostravam "Em breve" (A1); a data da compra e o nome dos arquivos baixados usavam o dia de UTC, que depois das 21h de Brasília já é amanhã (M1); o e2e do acerto da dona quebrou quando o consignado escondeu o acerto antigo (M2); travessão, reticências e aspas curvas viravam "?" nos PDFs (B1); a soma do "Lançar pagamento" do Corona Vendas passou a ser em centavos `BigInt` (B2). O `eslint` passou a ignorar `testes-e2e/resultados/`, `testes-sync/resultados/` e `.claude/` (B5). Resultado: lint, tipos e formato passam; Gestão 998, Vendas 861, API 1896, duas pontas 31 e e2e 9 de 9. Teste e2e novo: montar a maleta, baixar a nota em PDF e um relatório em PDF nos dois idiomas. **Não feito:** Contas a pagar, Contas a receber e Recebimentos mostram Dólar e Guarani pela cotação de hoje, não pela do dia (M3 e M4, decisão pendente; Recebimentos está com outra sessão); listas de escolha cortadas em 100 (B3); e2e do Corona Vendas (B4).

## Recebimento do representante em Guarani, Dólar e Real (Corona Gestão e API, 23/11/2026)

Branch `feat/recebimento-tres-moedas`. Plano em [planos/recebimento-em-tres-moedas.md](planos/recebimento-em-tres-moedas.md); regra na §7.5 (v1.32), no adendo do ADR-0006 (item 13) e no glossário (parte 11). **Feito:** em Financeiro → Recebimentos do representante e no "Pagou agora" do acerto, a dona escolhe a **Moeda** (Real, Dólar ou Guarani) e digita o valor nela; antes de confirmar, "Fica assim:" mostra R$, US$ e Gs. (mesma conta do servidor, em `BigInt`). O **servidor** converte (R$ = valor × taxa de venda, HALF_UP com 2 casas; Guarani inteiro) pela cotação do dia do lançamento (avulso; se a tela mostrou outra cotação, 409 `COTACAO_DO_RECEBIMENTO_MUDOU`) ou pela do acerto, e grava em Real; o app nunca manda o valor convertido. Sem cotação: aviso e só Real (409 `SEM_COTACAO_PARA_O_RECEBIMENTO` se mandarem outra moeda). Migração **V058**: `recebimentos_vendedor` ganha `moeda`, `valor_na_moeda` e `cotacao_id` (só informação; travas de completude, sinal e Guarani inteiro; o gatilho do estorno confere também a moeda e o valor digitado). O estorno copia moeda, cotação e valor digitado negativo. A lista mostra as três moedas calculadas pelo servidor (cada recebimento pela cotação do seu dia; na moeda recebida, o valor digitado exato) e "Recebido em Gs. 500.000"; a ficha do acerto fechado e o PDF dela também. Nada vai ao Corona Vendas pelo pull (a ficha do vendedor pela API ganha os dois campos, só leitura). Testes: `ConversaoDeMoedaTest` (Dólar e Guarani para Real, meio exato), `RecebimentoEmOutraMoedaTest` (11 casos: conversão, sem cotação, cotação mudou, formatos, idempotência, estorno, lista, banco, acerto), `moedas.test.ts`, validação da ponte e telas. **Não feito:** a conta antiga paga no acerto continua com a tela em reais (o servidor já aceita a moeda); o relatório "Recebimentos por forma" não mostra o valor digitado (para não mexer nos relatórios junto com a tarefa das colunas). **Dúvida:** usar a taxa de **venda** do Banco Central também para converter o que a dona recebeu (é a mesma da tela); se ela usa outra cotação na fronteira (casa de câmbio), isso é outra regra.

## A dona muda a cotação do Dólar e do Guarani durante o dia (Corona Gestão, Corona Vendas e API, 24/11/2026)

Branch `feat/cotacao-da-dona-no-dia`. Plano em [planos/cotacao-da-dona-no-dia.md](planos/cotacao-da-dona-no-dia.md); regra na §7.5 e §9 (v1.33) e no adendo do ADR-0006 (item 15). **Feito:** (1) **V059**: `cotacoes` ganha `origem` (BANCO_CENTRAL ou DONA), `vigente_desde`, `lancada_por` e `guaranis_por_real`; a unicidade por dia vale só para o Banco Central; a cotação da dona é uma linha nova (imutável: corrigir é gravar outra). (2) Vale a cotação de maior `vigente_desde` até o **momento do lançamento** (desempate: maior id); a do Banco Central vale desde 00:00 de Brasília, então, só com ela, o resultado é o de sempre. Um lugar só decide (`CotacaoVigente`, em Java; `cotacaoVigenteEm`, no Corona Vendas) e um teste de arquitetura reprova `data_cotacao <=` fora dele. Venda, devolução, pedido de autorização, troca, crédito, nota, acerto da nota e recibo gravam o `cotacao_id` da vigente na hora; o acerto, a vigente agora; os relatórios leem pelo `cotacao_id` ou pela hora do lançamento (onde só havia a data, o fim do dia em Brasília). O que já estava gravado não muda. (3) Rotas da dona: `POST /api/dona/cotacoes` (grava, idempotente por `id`), `POST /api/dona/cotacoes/previa` (conversão e comparação com o Banco Central, aviso a partir de 15% sem travar) e `GET /api/dona/cotacoes?data=` (histórico do dia); limites e mensagens no servidor; auditoria `COTACAO_LANCADA_PELA_DONA`. (4) Recebimento em Guarani com a cotação da dona divide por "1 real = Gs. N" (Gs. 50.000.000 ÷ 1.350 = R$ 37.037,04). (5) 409 pelo **id** no recebimento (`cotacaoId`; a data continua aceita para o Corona Gestão antigo) e novo 409 `COTACAO_DO_ACERTO_MUDOU` no fechamento (só com recebimento em Dólar ou Guarani). (6) Corona Gestão: Financeiro → Cotação e o botão **Mudar a cotação** na tela inicial (campos preenchidos com a vigente, Banco Central ao lado, aviso, histórico do dia), linha "Cotação da loja de 23/11/2026 às 10:15", recebimento que busca a cotação nova e refaz o "Fica assim" sozinho no 409, fechar do acerto mandando o `cotacaoId` da prévia. (7) Corona Vendas: **migração local 13** (colunas novas e recarga dirigida de `cotacoes`), `cotacaoVigenteEm` no lugar das cinco consultas por dia, a linha da cotação mostra a da loja e desde quando vale; o pull aceita `origem`, `vigente_desde` e `guaranis_por_real` e recusa `lancada_por`. Depois da revisão, no mesmo PR: a coluna "Data da cotação" dos relatórios (Excel, CSV e PDF) e a linha "Cotação da loja de ... às ..." nos PDFs mostram data e hora quando a cotação é da dona; testes próprios de nota, acerto da nota e recibo por momento, e de relatório com duas cotações no mesmo dia. Verificado na pasta principal: API 1950, duas pontas 32, Gestão 1024, Vendas 881, shared 76, e2e 9 de 9, lint, tipos e formato. **Ordem de publicação:** (a) publicar o Corona Vendas novo (aceita as colunas, ainda não as recebe); (b) o Corona Gestão novo; (c) deploy da API com a V059 e a versão mínima do Corona Vendas subida (o computador antigo continua enviando e recebe 426 no pull até atualizar).

## Conta antiga e Recebimentos por forma em três moedas (Corona Gestão e API, 24/11/2026)

Branch `feat/restos-recebimento-tres-moedas`. Fecha os dois itens que o PR 255 deixou fora. **Conta antiga paga no acerto:** o campo da conta antiga passou a ser o mesmo do "Pagou agora" (Moeda: Real, Dólar ou Guarani, "Fica assim:" com R$, US$ e Gs.; sem cotação, só Real); a ponte e o pedido aceitam `moeda` e `valorNaMoeda` na conta antiga (nunca os dois valores). O servidor já aceitava, então nada mudou nele. **Recebimentos por forma:** a linha do relatório traz `moeda` e `valorNaMoeda` (vazio em Real) e a tabela, o PDF e a planilha ganharam a coluna **Moeda recebida** ("Recebido em Gs. 500.000"; ES: "Moneda del cobro"); os totais e o Real não mudaram. Clientes da API regerados. Testes: `fechamento.test.tsx` (conta antiga em Guarani), `validacao-acertos.test.ts`, `relatorios-financeiros.test.tsx` e `RecebimentoEmOutraMoedaTest` (relatório com Guarani, Dólar, Real e estorno). **Suposição:** no relatório, Dólar e Guarani seguem pela cotação do dia (como antes); só a coluna nova mostra o valor digitado exato. **Não feito:** nada pendente deste pedido.

## Versão 1.2.0 do Corona Gestão e do Corona Vendas (24/11/2026)

Branch `chore/versao-1-2-0`. Os dois apps passam a 1.2.0 por causa da migração local 13 do Corona Vendas (cotação da dona, PR 260). No servidor, `APP_VERSAO_MINIMA_VENDAS=1.2.0` só depois de publicar os instaladores novos: o Corona Vendas 1.1.0 continua enviando, mas recebe 426 no pull até atualizar.

## Conciliações C11 e C12 com as peças em consignado (API, 24/11/2026)

Branch `fix/conciliacao-estoque-consignado`. Achado ao atualizar o servidor de teste: a conferência do dinheiro dava `tudoCerto: false`, com 16 diferenças na C11 e 16 na C12, uma para cada peça em nota de consignado com o cliente. Os movimentos da maleta estavam certos (a soma de `CONSIGNADO_SAIDA` e `CONSIGNADO_RETORNO` era exatamente a diferença, 22 peças); a C11 e a C12 não contavam esses dois tipos, que a C7 já contava desde a leva 9. **Feito:** C11 e C12 passam a somar os movimentos do consignado (especificação v1.34, §13). Teste escrito antes: `ConciliacoesDoConsignadoTest.estoqueCompletoEMaletaContamAsPecasComOCliente` (C7, C11 e C12 limpas com nota, devolução no acerto e pagamento). **Não mudou:** a C12 continua acusando saldo negativo na maleta mesmo quando a saída da nota foi aceita acima do saldo com alerta (D4); a K5 do consignado já perdoa esse caso.

## A dona muda só o Dólar ou só o Guarani (API e Corona Gestão, 24/11/2026)

Branch `feat/cotacao-so-uma-moeda`. Resposta da dona às dúvidas do PR 260: as nove suposições estão boas, e ela pode mudar só uma das moedas. **Feito:** a tela manda só a moeda que ela mexeu; o servidor copia a outra **exatamente** da cotação vigente (antes, mudando só o Dólar, o Guarani do Banco Central ia arredondado para "1 real = Gs. 1.117" e mudava sem ela querer). Sem mexer em nada, a tela diz "Mude o valor do dólar, do guarani ou dos dois." e não grava. Especificação v1.35, adendo no ADR-0006 (item 15) e plano. Testes: `MudarACotacaoDaDonaTest` (só o Dólar, só o Guarani, uma de cada vez, nenhuma, prévia), `cotacao.test.tsx` e `validacao-parametros.test.ts`.

## Contas a pagar e Contas a receber pela cotação do dia (API e Corona Gestão, 24/11/2026)

Branch `fix/contas-pela-cotacao-do-dia`. Achado M3 da revisão de 23/11: as duas listas mostravam o Dólar e o Guarani do "Valor" e do "Já pago" pela cotação de hoje, e eles mudavam todo dia. **Feito:** o servidor devolve `valorEmDolar`, `valorEmGuarani`, `valorPagoEmDolar` e `valorPagoEmGuarani` em cada conta (`ContasEmTresMoedas`): o valor pela cotação do dia da compra (contas a pagar, fim do dia em Brasília) ou pela cotação gravada na venda ou no acerto (contas a receber; sem ela, pelo momento); o já pago, cada pagamento pela cotação do momento dele, somados (o estorno pela do pagamento que desfaz, para os dois se anularem). O "Falta" continua pela cotação de hoje, porque é quanto falta agora. Só para mostrar: nada gravado mudou. Testes escritos antes: `ContasAPagarEmTresMoedasTest`, `ContasAReceberEmTresMoedasTest` (datas de 2293), `contas-a-pagar.test.tsx` e `recebimentos.test.tsx`. Clientes da API regerados. Especificação v1.36.

## Electron baixado depois do npm ci (24/11/2026)

Branch `fix/setup-electron`. Desde o Electron 45.4.1 (PR 250), o pacote `electron` não tem mais script de instalação, e o `npm ci` deixava `node_modules/electron/dist` sem o programa: `owner:empacotar` e `vendas:empacotar` falhavam com "electronDist does not exist". **Feito:** `postinstall` da raiz (`scripts/baixar-electron.mjs`) baixa o Electron quando falta, respeitando `ELECTRON_SKIP_BINARY_DOWNLOAD=1` do CI (e o `--ignore-scripts`). O `package.json` ganhou `allowScripts` para `better-sqlite3-multiple-ciphers` e `electron-winstaller` (sem versão fixa), que o npm 11.20 avisava estar sem aprovação. Verificado: `npm ci` do zero baixa o Electron sem aviso; `setup:test` e `scripts:test` passam.

## C12: maleta fechada e peça negativa com alerta (API, 24/11/2026)

Branch `fix/c12-aviso-e-maleta-fechada`. **Feito:** a C12 passa a conferir a maleta FECHADA (leva 9; antes ficava de fora) e deixa de acusar a peça negativa que tem o alerta `PECA_SEM_SALDO_NA_MALETA` (a saída da nota aceita acima do saldo, dúvida D4 do ADR-0016), como a K5 do consignado já fazia. Testes escritos antes: `ConciliacoesDoConsignadoTest.c12PerdoaAPecaNegativaComAlertaComoAK5` e `c12ConfereAMaletaFechada` (limpa quando certa, acusada com um movimento a mais). Especificação v1.37.

## Listas de escolha com mais de 100 itens (Corona Gestão, 24/11/2026)

Branch `fix/listas-alem-de-100`. Achado B3 da revisão de 23/11: as listas de escolha (fornecedores, categorias, praças, restrições, usuários, semanas) e algumas listas curtas (maletas, divergências da contagem) pediam só a primeira página de 100 itens; o 101º sumia sem aviso. **Feito:** `chamarTodasAsPaginas` faz o mesmo primeiro pedido de antes e só pede as páginas seguintes quando o total passa de 100 (até 50 páginas). Teste: `chamadas-paginas.test.ts`. Corona Gestão 1.2.3.

## Testes de ponta a ponta do Corona Vendas (24/11/2026)

Branch `test/e2e-corona-vendas`. Achado B4 da revisão de 23/11. **Feito:** `npm run e2e` agora abre também o Corona Vendas de verdade (Electron, pasta de dados nova por teste, banco local cifrado de verdade). O app é compilado apontando para uma "rede" do teste (`rede-do-vendas.ts`, porta 8098) que repassa tudo à API de teste e pode ser cortada para simular a falta de internet. Massa pela API da dona (`massa-do-vendas.ts`: cotação, representante, peças, cliente, maleta enviada). Cenários: primeiro acesso (senha temporária, troca obrigatória, maleta e cliente chegam); computador novo (espera a dona liberar); pedido lendo o código (digitar + Enter) e conferido na API da dona; acerto com pagamento parcial; recebimento do que ficou devendo (o pedido fecha); pedido sem internet que sobe quando a internet volta. Rodar só estes: `npm run e2e -- vendedor`. O better-sqlite3 já traz o binário do Electron: não foi preciso recompilar nada. **Não cobre:** PDF do Corona Vendas, foto da peça/cliente, troca, reposição e idioma espanhol do Vendas.

## barreira:varrer acha o pacote do Corona Vendas sozinho (24/11/2026)

Branch `chore/barreira-acha-pacote`, issue 271 (resto da issue 207). **Feito:** `npm run barreira:varrer` sem argumentos procura `apps/seller-app/release/*-unpacked/resources/app.asar` (Windows ou Linux; com os dois, o mais novo) e varre ele mais `packages/shared`, `packages/ui` e `packages/conexao-segura`; sem o pacote, sai com erro dizendo para rodar antes `npm run seller:empacotar`. Com argumentos (o CI), continua como antes. Testes em `scripts/barreira/varrer-pacote.test.mjs`, que entrou no `npm run scripts:test` (acha o do Windows, o mais novo entre Windows e Linux, argumentos, "não achou o pacote", marcador proibido no asar e o script de ponta a ponta). `CLAUDE.md` atualizado.

## Mensagens dizem inativo, não desativado (API e os dois apps, 24/11/2026)

Branch `fix/mensagens-inativo`, issue 269 (resto da issue 207). **Feito:** os textos que vão para a tela trocam "desativado" por "inativo", em português e espanhol: "Seu acesso está inativo." (`USUARIO_DESATIVADO`), "Este representante está inativo. Fale com a dona." (`VENDEDOR_DESATIVADO`), "Esta peça está inativa ou foi excluída..." (`PECA_FORA_DA_MALETA` e a recusa do envio da maleta), "O código principal não pode estar inativo.", "Usuário inativo" no Controle de acessos e "Usuário inativado" na auditoria; no Corona Gestão, a ficha e a lista de representantes passam a **Inativar representante**, **Inativo** e **Inativos**. Glossário, ADR-0004 e ADR-0011 atualizados. **Não mudou:** códigos de erro, nomes de campos e o contrato da API (só o texto).

## Minhas vendas com paginação (API e Corona Vendas, 24/11/2026)

Branch `feat/minhas-vendas-paginacao`, issue 270 (resto da issue 207, achado M3 da auditoria de 11/11). **Feito:** `GET /api/vendedor/vendas` passa a devolver uma página (`itens`, `total`, `pagina`, `tamanho`), com `pagina` (começa em 0) e `tamanho` (padrão 20, máximo 100, como as outras listas); os filtros (de, até, cliente, situação) valem antes da página e o total conta só o filtrado; a ordem continua a mais nova primeiro, e só as vendas da página são montadas (peças, pagamentos e parcelas). No Corona Vendas, a operação `vendas.listar` aceita `pagina` e `tamanho` e devolve o mesmo formato, lendo o banco local ou, sem ele, a API. Testes escritos antes: `VendasDoVendedorTest` (página, filtros com página, limite, permissão) e, no Corona Vendas, `consultas-locais.test.ts`, `validacao-chamadas.test.ts` e `api-operacoes.test.ts`. Clientes da API regerados. **Compatibilidade:** mudar o formato não quebra o app em campo, porque nenhuma tela chama "Minhas vendas" desde a 9.2 (PR 228): a operação ficou só no processo principal. **Não feito:** a tela com "Ver mais", porque a tela "Minhas vendas" não existe mais no Corona Vendas (sobraram só os textos `vendas.*`, sem uso nas telas).

## Plano: comissão da revendedora pela meta e retorno em 45 dias configurável (só documentação, 25/11/2026)

Branch `docs/plano-acerto-45-dias`. **Feito:** plano em `docs/planos/acerto-45-dias.md` para a decisão da dona de 25/11 (contrato com a revendedora, o Cliente do consignado: retorno a cada 45 dias, configurável, e comissão de 40% quando o VD da nota chega a Gs. 700.000, 30% abaixo); especificação v1.38 (nova §23.13 e referências nas §23.2, §23.6, §23.7 e §23.11, como proposta) e adendo no ADR-0016 (proposta). O acerto da §7.4 continua escondido e não muda. O plano tem 8 issues pequenas para a conta 2, em ordem, com os testes primeiro. **Não feito:** código e as issues no GitHub (o plano precisa ser aprovado antes). **Dúvidas:** P2 a P7 para a dona (no plano), entre elas os nomes "Revendedora" e o de quem usa o Corona Vendas.


## Comissão pela meta no cálculo compartilhado (issue 277, 25/11/2026)

Branch `feat/acerto-meta-calculo`. **Feito:** `ComissaoPelaMeta` (Java, `backend/.../consignado`) e `comissao-pela-meta.ts` (`packages/shared`), com a mesma regra: o VD da nota vira Guarani uma vez (taxa de venda do Guarani, HALF_UP, inteiro); VD em Guarani ≥ meta usa a comissão na meta, senão a de baixo, e sem cotação a de baixo. Meta e percentuais são parâmetros, validados (meta inteira > 0, percentuais de 0 a 40, abaixo ≤ na meta). Casos no arquivo `packages/shared/exemplos/consignado-acerto.json` (seção `comissaoPelaMeta`), lidos pelos dois lados: exatamente Gs. 700.000 → 40%; Gs. 699.999 → 30%; arredondamento decidindo a meta (699.999,5 → 40%); sem cotação → 30%; outros parâmetros; parâmetros recusados; a nota `0000064-21` com cotação fixa (bateu e não bateu). A regra `INFORMADA` e a conta existente não mudaram. **Não feito:** configuração (issue 2), decisão no servidor e migração (issue 3), telas (issues 4 e 5). **Dúvidas:** nenhuma.

## Configuração da meta e dos dias do consignado (API, 25/11/2026)

Branch `feat/config-meta-consignado` (issue 278; item 2 do plano `docs/planos/acerto-45-dias.md`). **Feito:** migração `V060__configuracao_da_comissao_do_consignado.sql` (quatro chaves `consignado_meta_guarani` 700000, `consignado_comissao_abaixo_da_meta` 30, `consignado_comissao_na_meta` 40, `consignado_dias_do_retorno` 45, com CHECK de faixa e trava adiada de abaixo ≤ na meta); `ChaveDeConfiguracao`; `GET/PUT /api/dona/configuracoes/consignado` (só a dona; meta 1 a 1.000.000.000, percentuais 0 a 40, abaixo ≤ na meta, dias 1 a 365; auditoria `COMISSAO_ALTERADA` por chave que mudou, com o valor antigo); quatro campos novos em `ParametrosDoVendedor` do pull (só acrescentados, o 1.2.0 ignora). Testes primeiro em `ConsignadoConfiguracaoTest`; `GarantiaTest` e `ConfiguracoesTest` ajustados para as chaves e campos novos; clientes OpenAPI regenerados. **Não feito:** nada de tela, cálculo da meta nem `ACERTO_NOTA` (itens 1, 3, 4 e 5 do plano). **Decisão:** a classe do controle chama-se `ConfiguracaoDoConsignadoController` porque já existe `ConsignadoDaDonaController` em outro pacote.

## Servidor decide a comissão do acerto da nota pela meta (issue 279, 26/11/2026)

Branch `feat/servidor-decide-comissao-meta` (item 3 do plano `docs/planos/acerto-45-dias.md`; especificação §23.13). **Feito:** migração `V061__meta_no_acerto_da_nota.sql` (`regra_da_comissao` `INFORMADA`/`META`, `meta_guarani`, `vd_guarani`, CHECK de coerência e as três colunas no gatilho de imutabilidade, sem UPDATE em dado existente); `ACERTO_NOTA` formato 2 (`DadosDoAcertoV2`, sem porcentagem) com o servidor decidindo por `ComissaoPelaMeta` (VD convertido uma vez pela cotação vigente na Data do acerto, meta e percentuais da configuração do momento, guarda meta e VD em Guarani); formato 1 como hoje (`INFORMADA`; sem porcentagem continua recusado `COMISSAO_FORA_DO_LIMITE`); diferença com o `visto` vira o alerta `VALOR_DO_ACERTO_RECALCULADO` (agora com `comissao_percentual_servidor`); sem cotação, abaixo da meta com o mesmo alerta (`motivo` `SEM_COTACAO`); conciliações `K8` (VD em Guarani), `K9` (percentual do lado da meta pela configuração vigente no lançamento, via auditoria) e `K10` (`INFORMADA` só de formato 1). Testes primeiro: `AcertoDaNotaPelaMetaTest`, `SyncDoConsignadoTest` (formato 2, repetição, duas threads, formato 1) e `ConciliacoesDoConsignadoTest`. **Não feito:** telas, Corona Vendas 1.3.0 (itens 4 a 6). **Decisões:** (1) sem cotação o acerto fica `META` com `vd_guarani` vazio (o CHECK só aceita isso com `cotacao_id` vazio) e usa o alerta existente com `motivo = SEM_COTACAO`, sem mexer na lista de tipos de alerta; (2) a conciliação K9 lê a configuração vigente em `created_at` do acerto (quando o servidor decidiu), não em `registrado_em` como diz o plano, porque um acerto lançado sem internet é decidido na hora do envio, com a configuração de então; (3) o formato 2 de `ACERTO_NOTA` entra no catálogo com a data provisória 2026-12-01 (`FORMATO_2_DO_ACERTO_DA_NOTA`): ajustar para o dia real da publicação do 1.3.0 antes de publicar, porque o formato 1 vale 90 dias a partir dela.

## Limite do representante conta as peças com as clientes (API, 27/11/2026)

Branch `fix/limite-conta-pecas-com-clientes` (C1 da revisão geral de 27/11). **Feito:** `ConsultasDaMaleta.valorEmAberto` e `emAberto` somam ao saldo das maletas as peças que estão com as clientes (movimentos `CONSIGNADO_*` das notas sem acerto valendo; cobre troca e estorno do acerto), também de maleta já fechada; a lista "em aberto" mostra a maleta fechada enquanto ainda houver peça com cliente. Mensagem do limite diz "representante" (E3) e "com ele (nas maletas e com as clientes)"; em espanhol mantém os quatro valores (`erroDoLimite`). §7.1 da especificação atualizada. Testes primeiro em `LimiteComPecasComClientesTest`. **Não feito:** nada de tela. **Dúvidas:** nenhuma.

## "Em maletas" conta as peças com as clientes (API e Corona Gestão, 27/11/2026)

Branch `fix/em-maletas-conta-pecas-com-clientes`, em cima da do C1 (C6 da revisão geral de 27/11). **Feito:** `PecasEmMaletas` usa a mesma conta do limite (saldo das maletas com o representante mais as peças com as clientes em notas sem acerto, também de maleta fechada), por representante. Na tela, "Está em maleta" virou "Com os representantes (na maleta ou com as clientes): N (nomes)", em português e espanhol; glossário, parte 1. Teste em `LimiteComPecasComClientesTest`. **Não feito:** a montagem da maleta continua dizendo "Sem estoque na loja. Está na maleta de ..." (o texto não muda o sentido). **Dúvidas:** nenhuma.

## Aviso de cadastro que falta, com botão (Corona Gestão, 27/11/2026)

Branch `fix/aviso-sem-cadastro-previo` (B1 da revisão geral de 27/11). **Feito:** componente `FaltaDeCadastro` (aviso + botão que leva à tela do cadastro) em Nova maleta (sem semana aberta → **Cadastrar semana**; sem representante ativo → **Cadastrar representante**), Repor maleta (sem semana), Receber compra (sem fornecedor) e Cadastro rápido da peça (sem categoria), em português e espanhol. `AvisoDeErro` ganha o botão que resolve, pelo código da API (`nucleo/resolver-erro.ts`): semana fechada ou não encontrada, limite do representante, representante que não recebe maleta, falta de cotação e estoque insuficiente. Glossário, parte 5. Testes em `FaltaDeCadastro.test.tsx`. **Não feito:** o Corona Vendas não foi mexido; os textos dos erros da API já estavam no modelo (o que aconteceu + o que fazer) e não mudaram. **Dúvidas:** nenhuma.

## Comissão pela meta também no acerto do Corona Vendas 1.2.0 (API, 27/11/2026)

Branch `feat/comissao-meta-tambem-no-formato-1`, em cima da `feat/servidor-decide-comissao-meta` (#287; C5 da revisão geral de 27/11). **Feito:** §23.13, item 5, mudado primeiro. `ServicoDeAcertosDaNota` decide a comissão pela meta em todo acerto da nota (formatos 1 e 2, regra `META`); a porcentagem que o 1.2.0 manda é só conferida (fora de 0 a 40 continua recusada) e, diferente da decidida, vira alerta `VALOR_DO_ACERTO_RECALCULADO` com `comissao_percentual_informada` e `comissao_percentual_servidor`. O 1.2.0 mostra a porcentagem do servidor depois do pull (o acerto local é provisório e o pull, formato 2, troca pela linha do servidor). Testes primeiro: `AcertoDaNotaPelaMetaTest` (formato 1 na meta com 10% → 40% e alerta; abaixo com 40% → 30%; igual, sem alerta) e `SyncDoConsignadoTest` (payload do 1.2.0 abaixo e acima de Gs. 700.000, e a linha no pull com 40% e a comissão nova). **Não feito:** o Corona Vendas 1.2.0 continua mostrando a porcentagem escolhida até o próximo pull. **Dúvidas:** nenhuma.
## Rascunho da maleta avisa quando passa do estoque (API e Corona Gestão, 27/11/2026)

Branch `fix/rascunho-avisa-estoque` (E2 da revisão geral de 27/11). **Feito:** o rascunho devolve em `avisos` "A maleta tem N peça(s) de "X", mas só há M no estoque. Diminua a quantidade ou receba a compra antes de enviar." para cada peça acima do estoque da loja; o envio continua recusando. O aviso de restrição diz "representante". Na Montagem da maleta, título "Falta estoque para enviar:" e os dois avisos traduzidos em espanhol (`avisoDaMaleta`). Testes em `RemessasDaDonaTest` e `espanhol-9-7.test.ts`. **Não feito:** nada. **Dúvidas:** nenhuma.

## Fechamento da maleta: falta decidida, peças que voltam depois e avisos separados (API e Corona Gestão, 27/11/2026)

Branch `fix/fechamento-da-maleta` (C2, C3 e C4 da revisão geral de 27/11; regras aprovadas pela orquestradora). **Feito:** §23.10 da especificação primeiro (itens 1 a 3). Migração `V062__falta_e_volta_do_fechamento_da_maleta.sql` (depois da V061, já na main; tabela registrada como só do servidor no `RegistroDeTabelas`): `pendencias_da_maleta` (só do servidor, imutável, um movimento PERDA por falta) e `leituras_fechamento_maleta.depois_de_fechar`. `ServicoDoFechamentoDaMaleta.concluir` com as decisões (Cobrar do representante ou Perda da loja, com motivo; falta sem decisão = `FALTA_SEM_DECISAO`, nada gravado); `registrarVoltas` (`POST /api/maletas/{id}/fechamento/voltas`) devolve ao estoque, na maleta fechada, só o que as clientes já devolveram (`PECA_AINDA_COM_A_CLIENTE`); a leitura traz `paraLerDepois` e as `pendencias`. O limite do representante passa a contar também o saldo da maleta fechada (o que voltou da cliente e a dona ainda não leu). Conferências C8 (falta com a sua perda), C11 e C12 contam a falta do fechamento. Tela e relatório mostram o total a cobrar do representante (nesta maleta e somando todas as maletas dele) e as peças que ficaram como perda da loja. Tela: avisos de falta e sobra separados peça por peça (C4), escolha por peça antes de concluir, faltas registradas e o leitor das peças que voltaram depois; português e espanhol; glossário. Testes primeiro em `FaltaEVoltaDoFechamentoTest` e `consignado.test.tsx`. **Não feito:** a pendência da maleta não tem ainda "marcar como recebida" (o acerto em dinheiro com a dona é fora do sistema, §23.1); o relatório em PDF/Excel traz os totais das faltas, mas não a lista peça a peça (a tela lista). **Dúvidas:** nenhuma.

## Mensagens de lista vazia dizem o que fazer, nos dois apps (27/11/2026)

Branch `fix/mensagens-claras-em-todas-as-telas` (item 1 da revisão geral, a varredura pedida depois do #288). **Feito, em português e espanhol:** Corona Gestão — cadastros básicos (categorias, fornecedores, praças, semanas, restrições, clientes), Produtos, Representantes, Compras, Estoque (posição e contagens), Categorias do caixa, Maletas por representante, Semanas dos representantes e Fechamento da maleta (sem maleta enviada: botão **Montar maleta**); Corona Vendas — semana sem pedido, Cobrança e troca sem pedido em aberto, busca de cliente. As mensagens de erro da API já seguiam o modelo (o que aconteceu + o que fazer) e ganharam botão no #288. Glossário, parte 5. **Não feito:** as telas de relatório e de conferência já dizem o que fazer e não mudaram. **Dúvidas:** nenhuma.

## Cobrança do Corona Vendas organizada (27/11/2026)

Branch `style/cobranca-organizada` (item 7 da revisão geral; o acerto do dia a dia é a Cobrança, feita pelo representante). **Feito:** na aba Forma de Pagamento, primeiro o que a pessoa escolhe (Comissão % e Dt. Acerto) e depois a conta (Venda %, Comissão R$, Total a Receber Bruto); as formas de pagamento em grade (até três por linha, em vez de quatro campos da largura toda); os botões do pedido (Escolher outro pedido, Nota de saída e Relatório do acerto) juntos numa linha. A ajuda da Comissão % diz que a loja confere pela meta (C5). Fotos do pedido e da Cobrança no teste de ponta a ponta `vendedor-pedido-e-acerto` quando `CORONA_FOTOS` está definida. Sem mudar tamanho de letra nem de botão. **Não feito:** a tabela de peças continua um pouco mais larga que a tela em 1366 px (a rolagem escondia o botão "Tirar uma devolução", então ficou como estava). **Dúvidas:** nenhuma.
## Fechamento da maleta com textos certos (Corona Gestão, 27/11/2026)

Branch `style/fechamento-organizado` (item 7 da revisão geral). **Feito:** "Falta 1 peça" / "Sobra 1 peça" no singular (antes "Faltam 1 peça"); no rodapé dos relatórios, "-1 peça" em vez de "-1 peças"; o botão do topo do fechamento diz "Escolher outra maleta" (antes "Voltar ao relatório", que não é o que ele faz), pela nova propriedade `rotuloDoVoltar` da `TelaDeRelatorio`. Português e espanhol. **Não feito:** a explicação longa do relatório e os dois avisos continuam acima do leitor. **Dúvidas:** nenhuma.
## Montar maleta mais limpa (Corona Gestão, 27/11/2026)

Branch `style/montar-maleta-organizada` (item 7 da revisão geral, sem mudar tamanho de letra nem de botão). **Feito:** cabeçalho da maleta sem o "· ·" quando não há praça; bloco do limite sem repetir "Sem limite" nem o resumo da lista (rótulo "Limite" sob o título "Limite do representante"); "Maletas em montagem" aparece uma vez (a legenda da tabela fica só para o leitor de tela, `Tabela.legendaSoParaLeitor` e a classe `cs-so-para-leitor` em `@corona/ui`); aviso de envio com o valor em dinheiro ("R$ 239,90", antes "239.90"); ficha da maleta enviada diz "Sem praça". Teste de ponta a ponta novo `zz-fotos-do-dia-a-dia.test.ts`, que só roda com `CORONA_FOTOS` e tira as fotos de montar maleta e do fechamento para revisar as telas. **Não feito:** a caixa de foto da última peça lida continua grande quando não há foto. **Dúvidas:** nenhuma.

## Cobrança: tabela de peças na largura da tela (Corona Vendas, 27/11/2026)

Branch `fix/cobranca-tabela-na-tela`. **Feito:** a tabela de peças da Cobrança cabe em 1366 px com o botão "Tirar uma devolução" sempre visível: a coluna Tam./Ton. só aparece quando alguma peça do pedido tem tamanho ou tom; a referência quebra em qualquer ponto e o nome entre palavras; a miniatura ("Sem foto") não encolhe; o botão da linha quebra o texto em duas linhas. Conferido nas fotos do e2e `vendedor-pedido-e-acerto`. Teste novo em `telas-do-consignado.test.tsx`. **Não feito:** nada. **Dúvidas:** nenhuma.
## PDF do fechamento com as faltas peça por peça (Corona Gestão, 27/11/2026)

Branch `feat/pdf-do-fechamento-com-faltas`. **Feito:** o PDF do relatório Fechamento da maleta ganha, depois das duas partes, a tabela **Faltas registradas no fechamento** (peça, quantidade, preço da maleta, valor, decisão e motivo) com o total a cobrar do representante e o total da perda da loja, em português e espanhol. `gerarPdf` passa a aceitar tabelas a mais (`anexos`), cada uma com as suas colunas e começando numa página nova; "Página x de y" conta todas. `TelaDeRelatorio.anexosDoPdf`. Testes em `consignado.test.tsx`. **Não feito:** o Excel e o CSV (combinado: ficam para depois). **Dúvidas:** nenhuma.

## Corona Vendas 1.3.0: comissão pela meta e dias do retorno (issue 281, 27/11/2026)

Branch `feat/vendas-comissao-meta` (item 5 do plano `docs/planos/acerto-45-dias.md`; especificação §23.13). **Feito:** o Corona Vendas lê os quatro `parametros` novos (meta em Guarani, comissão abaixo e na meta, dias do retorno) e, quando faltam ou vêm fora dos limites, usa 700.000 / 30 / 40 / 45 (`parametrosDoConsignado`, `consignado-comum.ts`). Novo Pedido: Data do retorno = hoje + N. Cobrança, aba Forma de Pagamento: **Comissão %** só leitura, com a linha da meta (PT e ES), atualizada a cada peça; a prévia (`previaDoAcerto`) decide a porcentagem com `decidirComissaoPelaMeta` (de `packages/shared`) pela cotação do dia da Dt. Acerto, sem cotação 30%, e não recebe mais porcentagem (a ponte descarta o campo). `ACERTO_NOTA` sai na outbox no **formato 2**, sem `comissaoPercentual`; o acerto gravado no computador guarda a porcentagem decidida. A versão do app fica para a orquestradora subir (o package.json segue em 1.2.2). Testes primeiro: cálculo local, outbox (formato 2, sem campo de porcentagem), ponte, tela, ciclo (parâmetros) e o cenário de duas pontas. **Fica para depois:** Relatório do acerto com a linha da meta e Totais da semana (issue 6); o campo Comissão % do cadastro do cliente segue como está (issue 7, depende da P2). **Atenção da orquestradora:** o formato 2 de `ACERTO_NOTA` está com a data provisória `FORMATO_2_DO_ACERTO_DA_NOTA` (2026-12-01) em `FormatosDeOperacao`; ajustar ao dia real da publicação do 1.3.0 (o formato 2 já vale como o mais novo do tipo, a data só conta os 90 dias do formato 1). A versão mínima do app na API não foi mexida.

## Linha da meta no relatório do acerto e nos Totais da semana (Corona Vendas, issue 282, 27/11/2026)

Branch `feat/linha-da-meta-nos-relatorios`, em cima da `feat/vendas-comissao-meta` (#293, que traz os parâmetros da meta no computador; o PR aponta para ela até a #293 ser mesclada). **Feito:** §23.11 e §23.13 (item 6) da especificação. `linhaDaMeta` em `packages/shared` (testes primeiro em `linha-da-meta.test.ts`): vendido em Guarani, meta, comissão, "bateu", quanto faltou. O Relatório do acerto (tela, PDF, impressão) ganha a linha **Meta** logo abaixo de Comis. %: "Meta Gs. 700.000 · Vendido Gs. 812.400 (cotação de DD/MM/AAAA) → comissão 40%"; abaixo da meta diz quanto faltou; sem cotação diz que valeu a porcentagem de abaixo da meta. Totais da semana ganha "Notas que bateram a meta: X de Y" (sem cotação conta como não bateu). PT e ES; glossário. Testes em `consignado-relatorios.test.ts` e `relatorios-do-consignado.test.tsx`. **Decisão:** o computador não recebe do servidor a meta e o Guarani gravados no acerto (a lista de colunas do pull é fixa e uma coluna nova recusaria o lote dos computadores antigos), então a linha usa o Guarani pela cotação do acerto e a meta que o computador conhece (`parametros`); se a porcentagem gravada não confere com a meta de hoje (a dona mudou a meta depois), a linha não aparece, para nunca contradizer a comissão que valeu. **Não feito:** acertos antigos (regra informada, antes de 27/11) que por acaso batem com a meta de hoje também mostram a linha, pois o computador não sabe a regra; o comprovante do Corona Gestão não foi mexido. **Dúvidas:** vale pedir ao servidor, junto de uma versão mínima do app, as colunas `regra_da_comissao`, `meta_guarani` e `vd_guarani` no pull?

## Corona Gestão: tela Comissão e meta do consignado e coluna Meta nas notas (issue 280)

Branch `feat/gestao-comissao-meta` (item 4 do plano `docs/planos/acerto-45-dias.md`; especificação §23.13). **Feito:** nova tela **Consignado → Comissão e meta do consignado** (meta em Guarani, comissão abaixo da meta, comissão ao bater a meta, dias da saída até o retorno; limites 1 a 1.000.000.000, 0 a 40, abaixo ≤ na meta, 1 a 365; "Vale para os próximos acertos e notas. O que já foi feito não muda."), pelas operações novas `consignado.configuracao` e `consignado.configuracaoAlterar` (`GET/PUT /api/dona/configuracoes/consignado`); lista de notas com as colunas **Vendido em Guarani** e **Meta** ("Bateu", "Não bateu", vazio para `INFORMADA` ou nota sem acerto) e ficha do acerto com Valor VD em Guarani, Meta e Resultado da meta (só regra `META`); textos PT/ES e glossário. **API:** `NotaResumo` e `AcertoLido` (`/api/consignado/notas`) ganharam `regraDaComissao`, `metaGuarani`, `vdGuarani` e `bateuMeta`, decididos no servidor (a lista usa o último acerto não estornado da nota); sem migração; clientes regenerados; teste `MetaNasNotasDaDonaTest`. **Não feito:** Corona Vendas 1.3.0, comprovante e relatórios (itens 5 a 8). **Decisões:** "bateu" = VD em Guarani ≥ meta gravada no acerto, e sem cotação (VD em Guarani vazio) conta como "Não bateu", igual à regra do servidor; o item de menu leva o sufixo "do consignado" para não se confundir com a tela Comissão e meta do grupo Acerto (§7.4, escondida).
## Receber a cobrança da falta do Fechamento da maleta (API e Corona Gestão, 27/11/2026)

Branch `feat/pagamento-da-cobranca-da-maleta` (plano aprovado pela orquestradora). **Feito:** §23.10, item 1a, primeiro. Migração `V063__pagamento_da_cobranca_da_maleta.sql`: `pagamentos_cobranca_maleta` (só do servidor, imutável; estorno com motivo; gatilhos que conferem a falta cobrada, a soma paga entre zero e o valor da falta e exatamente um lançamento de caixa por pagamento), categoria do sistema "Cobrança de falta da maleta" e origem `COBRANCA_DA_MALETA` no caixa (função `conferir_lancamento_de_caixa` recriada inteira). `ServicoDaCobrancaDaMaleta`: valor em parte ou tudo, Dinheiro ou Transferência, Real, Dólar ou Guarani (gravado em Real pela cotação vigente, como o recebimento do representante), data de hoje; desfazer com motivo; idempotente pelo id. API só da dona: `POST /api/maletas/pendencias/{id}/pagamentos` e `POST /api/maletas/pagamentos-cobranca/{id}/estorno`. Conferências C4 (cada pagamento com um lançamento de caixa; origem nova) e C8 (o pago fica entre zero e o valor da falta). Leitura e relatório do fechamento com pago e falta pagar, por falta e no total do representante; PDF das faltas com o pago e o que falta. Corona Gestão: `CobrancaDaFalta` (Registrar pagamento com o campo de valor nas três moedas; Desfazer pagamento com confirmação e motivo). Testes primeiro: `CobrancaDaMaletaTest` (parcial e total, acima recusado, perda da loja recusada, forma de cartão recusada, idempotência, desfazer e pagar de novo, Guarani, sem cotação, só a dona) e `consignado.test.tsx`. **Não feito:** escolher a data do pagamento (vale a de hoje, como o recebimento avulso; aprovado). **Dúvidas:** nenhuma.

## Manual em espanhol e vídeo por telas para a dona (Corona Gestão 1.2.5, issue 306, 27/11/2026)

Branch `docs/manual-e-video-da-dona`. **Feito:** `docs/manuais/manual-corona-gestao-es.md` e `.pdf` (14 capítulos, passos numerados e uma captura por passo, com contorno rosa no que se toca, mais a tabela "Lo que dice la pantalla / Qué hacer" e "Si necesita ayuda") e `docs/manuais/video-tempos.md`. Os textos de cada passo vivem num só arquivo, `testes-e2e/manual-da-dona/capitulos.json`: o manual, as legendas do vídeo e os tempos nascem dele, por isso têm a mesma ordem e os mesmos nomes de capítulo. O vídeo é gravado pelo teste `testes-e2e/testes/zz-manual-da-dona.test.ts` (Playwright + Electron contra o banco e a API descartáveis do e2e, massa fictícia em `massa-do-manual.ts`, Corona Vendas usado só para fazer a nota acertada da Rosa e a nota em aberto da Lidia, fora do vídeo). Só roda com `CORONA_MANUAL` (pasta fora do git); `CORONA_MANUAL_RAPIDO=1` encurta as pausas e `CORONA_MANUAL_ATE=N` para antes do capítulo N, para acertar seletores. Depois: `node scripts/manual-da-dona/gerar.mjs --gravacao <pasta>` copia as capturas, escreve o manual, o PDF e os tempos. Testes: `scripts/manual-da-dona/montar.test.mjs` (entra no `npm run scripts:test`). O vídeo (webm, 9 min 20 s, 1366x768, legendas em espanhol queimadas na imagem, sem voz) fica em `C:/Projetos/manual-lucia/` (fora do git), junto do PDF. **Não feito / dúvidas:** o vídeo está em WebM (VP9), não MP4: o ffmpeg que vem com o Playwright não tem H.264 nem o formato MP4, e instalar outro ffmpeg não foi feito; converter na máquina da orquestradora, se precisar. A tela do Informes de Registros mostra textos em português na versão em espanhol e os informes de Maletas dão "Algo salió mal" na pilha do e2e (anotado para a revisão geral 2, issue 307).

## A dona registra a cliente do consignado de um representante (30/11/2026)

Branch `feat/cliente-consignado-pela-dona` (especificação §23.5, v1.39; ADR-0016, item 4, adendo). **Feito:** em Consignado → Clientes dos representantes, botão **Cadastrar cliente** (ES: Registrar cliente) e, na ficha, **Alterar o cadastro** (Cambiar el registro); formulário igual ao do Corona Vendas mais o representante (só ativos), com as três fotos escolhidas de arquivo. API da dona (só ADMIN): `POST` e `PUT /api/dona/consignado/clientes`, `PUT .../clientes/{id}/fotos/{tipo}` e `GET /api/dona/consignado/representantes/{id}/clientes`, pelo mesmo serviço do representante. No cadastro o servidor exige as três fotos e grava tudo na mesma transação; a correção usa a `version` e vai para a auditoria. A cliente chega só ao representante escolhido pelo pull (teste no backend). Sem migração; o Corona Vendas não mudou.

**Não feito:** versão não mudada nem publicada (é da orquestradora; o servidor precisa ser publicado antes ou junto do Corona Gestão); vídeo do manual não regravado e PDF do manual não refeito (só o texto do capítulo 4); conta de luz não tem campo no cadastro.

## Nota da maleta com cada peça em Guaraní (30/11/2026)

Branch `feat/nota-da-maleta-em-guaranies`, a pedido da Lucia. **Feito:** a rota da nota (`GET /api/dona/remessas/{id}/nota`) devolve em cada peça `precoEmGuarani` e `subtotalEmGuarani`, pela cotação do dia do envio (a mesma do total; só para mostrar, o gravado continua em Real; vazios sem cotação). O PDF da nota mostra, embaixo do preço e do subtotal em Real, o valor em Guaraní em letra menor. Testes: `RelatoriosDeMaletaTest` (com e sem cotação) e `pdf-nota.test.ts`. **Não feito:** a soma das linhas em Guaraní pode diferir do total em Guaraní por arredondamento de cada linha (o total continua sendo a conversão do total em Real).

## Passar a maleta para outro representante (30/11/2026)

Branch `feat/passar-maleta` (plano da orquestradora, aprovado pelo responsável; especificação §7.1, v1.40; ADR-0010, adendo). **Feito:** `POST /api/dona/remessas/{id}/passar` (só ADMIN; `novaRemessaId`, `vendedorId`, `motivo` opcional até 200): numa transação, cancela a maleta enviada e sem movimento (motivo "Pasada a <nome>") e cria e envia a nova pelos mesmos serviços do cancelamento e do envio; idempotente; auditoria `MALETA_PASSADA`; migração `V064__maleta_passada.sql` (`remessas.passada_de_id`, só da dona, fora do pull). No Corona Gestão, botão **Passar para outro representante** (ES: Pasar a otro representante) na ficha, com a confirmação, o aviso final e **Imprimir nota**; a ficha mostra "Veio da maleta" e "Passada para". Testes: `PassarMaletaTest`, `PullDoVendedorTest`, `gerir-maletas.test.tsx`, `validacao-maletas.test.ts`. **Decisão:** qualquer movimento na maleta, mesmo desfeito, impede passar (mais estrito que o cancelamento). **Não feito:** versão não mudada nem publicada (o servidor precisa ser publicado antes ou junto do Corona Gestão); o botão não está na tela que aparece logo depois do envio, só na ficha aberta pela lista; tela não conferida no app de verdade. **Achado à parte (já existia):** cancelar uma maleta que teve devolução desfeita é aceito, mas a conferência C12 passa a acusar diferença nela.

## O acesso ao Corona Vendas nasce com o representante, comando criar-admin e trocar o login (issues 323 e 322, 30/11/2026)

Branch `feat/acesso-nasce-com-representante` (as duas issues num PR só; especificação §11, v1.41; ADR-0004, linha datada). **Feito (#323):** salvar o representante (criar ou alterar) cria, na MESMA transação e pelo `ServicoDeUsuarios`, o usuário VENDEDOR quando há telefone (`telefone1` ou `whatsapp`) e documento (`cpfCnpj` ou `rgIe`), o representante está ativo e ainda não tem usuário (nem desativado); a resposta traz `acesso: { login, senhaTemporaria, venceEm }` só nessa hora (senha só como hash no banco; nada no log). Login sugerido `primeironome.sobrenome` (segunda palavra do nome), sem acento, com número no fim se já existir; a dona pode editar (`loginDoAcesso`; repetido dá 409 e nada é salvo). Rotas novas: `GET /api/dona/vendedores/login-sugerido` e `GET /api/dona/vendedores/{id}/acesso`; a "Nova senha temporária" reaproveita `POST /api/dona/usuarios/{id}/redefinir-senha`. Comando `criar-admin --login=<login> --nome="<nome>"` (ADMIN, senha temporária e troca obrigatória, senha só no terminal, auditoria com origem COMANDO, recusa login repetido ou fora do formato; `deploy/README.md`). Corona Gestão: prévia do usuário (editável) ou aviso do que falta no formulário, quadro "Acesso ao Corona Vendas" na ficha, senha com Copiar e "Copiar mensagem para o WhatsApp", aviso do CPF em espanhol, rótulo "RG o cédula (CI)". **Feito (#322):** `PUT /api/dona/usuarios/{id}/login` (só ADMIN, `{ login, version }`, formato de criação, único sem diferenciar maiúsculas, 409 para repetido ou versão velha, auditoria `USUARIO_LOGIN_TROCADO` com o login antigo e o novo; senha e sessões não mudam) e o botão "Alterar o usuário" / "Cambiar el usuario" na edição do usuário.

**Não feito / dúvidas:** o link do instalador do Corona Vendas NÃO entrou na mensagem do WhatsApp (o Corona Gestão não sabe o nome do arquivo do `latest.yml`; ler o arquivo no servidor pediria uma chamada nova no processo principal). Sem migração nova. Versões dos `package.json` não mudadas e nada publicado (é da orquestradora). O teste `varredura.test.ts` do Corona Gestão deixou de proibir o NOME "Corona Vendas" nos textos da tela (agora proíbe `seller-app` e `api-client-vendedor`), porque o quadro se chama "Acesso ao Corona Vendas".

## Excel e CSV do fechamento com as faltas peça por peça (Corona Gestão, 01/12/2026)

Branch `feat/excel-do-fechamento-com-faltas`. **Feito:** o Excel e o CSV do relatório Fechamento da maleta passam a levar a mesma tabela **Faltas registradas no fechamento** do PDF (peça, quantidade, preço da maleta, valor, decisão e motivo; totais a cobrar, da perda da loja, pago e falta pagar), em português e espanhol. No Excel, aba própria **Faltas**/**Faltantes**; no CSV, um bloco no fim, depois de uma linha em branco e do título. Sem falta, os arquivos ficam como eram. `gerarCsv` e `gerarXlsx` aceitam `anexos`, como `gerarPdf`; `TelaDeRelatorio.anexosDoPdf` virou `anexos`; `Celula.centavos` mantém as 2 casas no Excel em colunas sem "(R$)" no título. Só exportação: sem mudança de cálculo nem de API. Testes em `exportacao.test.ts` e `consignado.test.tsx`. **Não feito:** pago e falta pagar por peça (o PDF só traz os totais); Dólar e Guarani nessa tabela (o PDF também não traz). **Dúvidas:** nenhuma.
## Informes sem português no Corona Gestão em espanhol (revisão 2, item 3.1, 01/12/2026)

Branch `fix/informes-em-espanhol` (Refs #309): frases que faltavam na tabela, rótulos de totais e valores fixos que vêm do servidor traduzidos no app (API sem mudança; português igual); teste percorre todas as definições e os rótulos de total lidos do código da API.
- **Tabelas do Corona Gestão em 1366 px (Revisão 2, item 3.2; branch `fix/tabelas-1366`, Refs #309):** regra geral no CSS (menos respiro e cabeçalho menor até 1440 px, botão da linha quebra o texto) e coluna de ações presa à direita; nada foi escondido. Conferido com dados fictícios em es e pt.
## Os cinco informes de Maletas abriam com erro (Revisão 2, item 1.1, 01/12/2026)

Branch `fix/informes-de-maleta`. **Causa:** a tela do informe (e o Painel da semana) pedia `semanas.listar` com `situacao: TODOS`; semana não tem ativo/inativo, e o processo principal recusa o pedido antes de chegar à API ("Algo deu errado agora"). Os quatro informes do acerto antigo (hoje escondidos) usam a mesma carga e a correção vale para eles. Nos informes o aviso aparecia na tela; no Painel o erro era engolido e o filtro de semana ficava vazio. **Feito:** o pedido de semanas vai sem `situacao` nos dois lugares; os testes de componente dessas telas agora conferem cada pedido como o processo principal faz; e2e novo abre os cinco informes (`maleta-e-pdfs.test.ts`). **Não feito:** versão não mudada nem publicada (é da orquestradora).

## Pequenos detalhes do dia a dia no Corona Gestão (Revisão 2, item 3.3, 01/12/2026)

Branch `fix/detalhes-do-dia-a-dia` (Refs #309). **Feito:** o aviso de limite ao montar a maleta aparece no alto da tela e junto de "Enviar maleta" (saiu de dentro do quadro do limite); no fechamento, a linha "Peças que voltaram depois" some quando é zero; guardar um representante novo volta para a lista com "X foi cadastrado." no alto. Quando o salvar cria o acesso ao Corona Vendas, a senha temporária aparece numa janela que só fecha pelo botão "Já anotei, fechar" (Esc, clique fora e Tab não saem dela) e só depois volta para a lista. Editar um representante não mudou.

**Não feito:** sem versão nova e sem publicação (fica com a orquestradora); não conferido no aplicativo aberto, só por testes; as capturas do manual (`04-5`, `05-6`, `08-10`) continuam mostrando o jeito antigo.

## "Copiar senha" não copiava no Corona Gestão (defeito em produção, 01/12/2026)

Branch `fix/copiar-senha`. **Causa:** o processo principal nega todas as permissões do Chromium, e `navigator.clipboard.writeText` pede `clipboard-sanitized-write` (conferido num Electron de verdade: `NotAllowedError: Write permission denied`). Os testes da tela passavam porque o jsdom não tem permissões. **Feito:** os botões "Copiar senha" e "Copiar mensagem para o WhatsApp" (ficha do representante, janela da senha e Usuários) copiam pelo processo principal, por um canal novo da ponte que só escreve texto, até 2.000 caracteres, e só atende a janela do app; as permissões continuam negadas. Uma varredura proíbe `navigator.clipboard` na tela, e um e2e clica nos dois botões e lê a área de transferência do Windows.

**Não feito:** sem versão nova e sem publicação (fica com a orquestradora).

## Ordem das listas nos dois apps (pedido de 01/12/2026)

Branch `fix/ordem-das-listas`. Regra na especificação, §19 (v1.42).

**Feito, pelo código (menor no topo):** representantes (tela e relatório de cadastro), maletas (lista, rascunhos, fechamento da maleta; no Vendas, lista e escolha de maleta), peças (lista, estoque, contagem, sem foto, relatórios de cadastro), restrições, e as peças dentro da maleta e da compra (no Vendas, também dentro do pedido e da nota).

**Feito, o último cadastrado no topo:** clientes (nos dois apps), fornecedores, categorias, praças, usuários, categorias do caixa (as do sistema seguem primeiro), referências e documentos do representante, movimentos da maleta.

**Sem mudança:** conteúdo recebido pelo Vendas, sync e rotas `/api/vendedor` (a de clientes tem teto de linhas: mudar a ordem mudaria quais chegam; o app atual não a usa nas telas). Caixas de escolha seguem por nome. Migração nova `V065` (só a colação de ordenação).

**Não feito:** sem versão nova e sem publicação; não conferido no aplicativo aberto, só por testes. Publicar o Corona Gestão junto com o servidor, senão as caixas de escolha do Gestão antigo passam a vir na ordem nova.

## Código não encontrado: acrescentar o código lido a uma peça (issue #334, 01/12/2026)

Branch `feat/agregar-codigo-lido-a-uma-peca` (Closes #334). **Problema:** ao ler um código que não está cadastrado (ex.: código de barras de fábrica), a dona só via "Peça não encontrada" e tinha de abrir o produto e digitar o código em "Códigos da peça".

**Feito:** no leitor compartilhado do Corona Gestão (`LeitorDaMaleta`), o aviso de código não encontrado ganhou o botão **Acrescentar este código a uma peça** (em espanhol, "Agregar este código a una pieza"). A dona procura a peça pelo nome ou pelo código da etiqueta, escolhe, confirma ("Sim, acrescentar"), e o código lido vira mais um código da peça. O tipo vem do formato: 13 números que conferem no dígito verificador = EAN13; qualquer outro = FORNECEDOR (ADR-0007). Depois de gravar, a peça segue como se o código tivesse sido lido (entra na maleta, na devolução, na contagem ou no fechamento, com as mesmas recusas de sempre: peça inativa, sem estoque etc.). Como a API troca a lista inteira de códigos, a tela relê a peça (`produtos.ver`) antes de gravar e manda os códigos que já existem com os mesmos ids, mais o novo no fim e sem ser o principal. Código que já é de outra peça é recusado com a mensagem do servidor (que diz qual peça). **Onde vale:** montar maleta, devolver peças à dona, contagem do acerto e fechamento da maleta (todos usam o mesmo leitor). A devolução de peças passou a limpar o aviso antigo quando a peça é achada.

**Sem mudança no servidor:** a rota `produtos.codigos.gravar` já recusa código repetido e EAN13 que não confere; nada de migração. O Corona Vendas não muda. Testes: regras puras (`codigos.test.ts`), tela (`maletas.test.tsx`, 7 casos: só oferece quando não acha, grava e põe na maleta, tipo FORNECEDOR, código de outra peça, busca sem resultado, Voltar, peça sem estoque) e a devolução (`gerir-maletas.test.tsx`).

**Não feito:** sem versão nova e sem publicação (fica com a orquestradora); não conferido no aplicativo aberto, só por testes. Os outros leitores da dona **não ganharam** a oferta: receber compra (`LeitorDaCompra`, que já tem "Cadastrar" para peça nova), contagem do estoque (`ContagemAberta`, `ListaDeLancamentos`) e a consulta de produto (`ConsultaDeProduto`). Ficaram para a issue #346 (feita em seguida, ver abaixo).

## CI: aviso do cross-spawn no `npm audit` (issue #338, 01/12/2026)

O job `dependencias` ficou vermelho em todas as branches por um aviso novo (GHSA-ghv9-86vm-4v8m, `cross-spawn` 7.0.0 a 7.0.6, execução de comando no Windows). A causa era o `cross-spawn` 7.0.6 que vinha por `@hey-api/openapi-ts` (gerador dos clientes da API), `electron-builder` e `eslint`. Correção: `overrides` no `package.json` da raiz fixa o `cross-spawn` em 7.1.2 (mesma versão maior, sem mudar nenhuma ferramenta). O OSV-Scanner do mesmo job acusou também o `tar` 7.5.22 (GHSA-25mm-r35j-6hgm, nota 7,1, aviso de 01/12; vem só pelo `electron-builder`/`node-gyp`, ferramenta de empacotar): outro `overrides` fixa o `tar` em 7.5.21 (o defeito só existe a partir da 7.5.22). Tentei antes o `tar` 8, que corrige de vez, mas ele quebra o `node-gyp` (a CI compila o `better-sqlite3-multiple-ciphers` no Linux; no Windows o binário vem pronto e o erro não aparece). `npm audit --audit-level=high` voltou a passar; sobram só 6 avisos moderados do `minimatch` (cadeia do `electron-builder`), que não bloqueiam o CI. Conferido: `api:clientes`, `seller:build` + `seller:empacotar` + `barreira:varrer` e `owner:build` seguem funcionando; `owner:empacotar` não foi rodado por pedir o `.env.producao`. Sem `npm audit fix --force`.
## E2E do pedido e acerto: a comissão vem da meta (issue #344, 01/12/2026)

O teste `vendedor-pedido-e-acerto` (aceite do acerto na Cobrança do Corona Vendas) ainda digitava em "Comissão %", que agora é só leitura (ADR-0012). Não era defeito do app: o teste foi atualizado para conferir o que a tela mostra pela meta (campo com 30, sem poder editar, e a linha "Ainda não bateu a meta: comissão de 30%") e, no fim, o servidor confere o mesmo (pendência de R$ 12,00). A regra não mudou. Rodado local: `npm run e2e -- vendedor-pedido` (3 testes passam).

## A tela leva até a mensagem; caixa de marcar na mesma linha do texto (issues #340 e #342, 01/12/2026)

Branch `feat/levar-ate-a-mensagem` (Closes #340, Closes #342). Só interface; dinheiro, estoque e sync não mudaram.

**#340, levar a pessoa até a mensagem (nos dois apps, no componente comum `Aviso` de `packages/ui`).** Todo aviso verde (sucesso) ou vermelho (erro) que aparece, ou cujo texto muda, rola a tela até ele (`scrollIntoView`, `block: 'nearest'`, com "reduzir movimento" ligado vai sem animação, `behavior: 'auto'`) e recebe o foco (`tabIndex={-1}`, os `role` "alert"/"status" de antes). Informação e atenção não rolam (são avisos da própria tela). Prop nova `rolar` para forçar ou desligar. Regras para não atrapalhar: se a pessoa está digitando num campo, lista ou área de texto, só rola, não tira o foco; se há uma janela aberta por cima (`aria-modal`) e o aviso está fora dela, não faz nada (foi o que quebrou o teste da senha temporária na primeira tentativa). Quando o aviso some e volta (o normal: a tela limpa a mensagem ao começar a ação) rola de novo; se o mesmo componente ficar montado com o mesmo texto, não rola de novo.
**Telas que precisaram de ajuste manual:** só avisos de resultado que a tela já mostra ao abrir, marcados `rolar={false}`: `BlocosDaPrevia` (sobra e revisões da prévia do acerto) e `TelaConferenciaDiaria` (resultado da conferência passada e da última). Nenhuma outra das cerca de 190 telas com `Aviso` foi tocada.
**Erros de campo:** o `Campo` comum leva até o primeiro campo com erro da tela (rola e dá o foco; não toma o foco se a pessoa digita em outro campo). Os formulários que montam lista e área de texto à mão (`FormularioDeCampos` do representante, `FormularioDeCadastro` dos cadastros) usam o gancho novo `useLevarAteOPrimeiroCampoComErro`, que dispara ao tentar salvar (não a cada letra).
**Ficou de fora:** os outros campos feitos à mão fora desses dois formulários (por exemplo as linhas das compras, fechamento da maleta, maleta nova, usuário, ficha do produto: os `<span role="alert" className="cs-campo__erro">` espalhados) ainda não rolam sozinhos, só os que usam `Campo` ou esses dois formulários; vão precisar do mesmo gancho, tela por tela. Mensagens soltas (`<p role="status">` de "procurando", "copiada" etc.) também não rolam.

**#342, caixa de marcar na mesma linha.** Causa pelo CSS: `.cs-campo input` dá a toda caixa de marcar a altura mínima (3,25 rem), a margem interna e a borda dos campos de texto, e o texto ficava embaixo dela. Componente novo `CaixaDeMarcar` em `packages/ui` (rótulo ligado à caixa, texto clicável, `display: flex` com alinhamento ao centro) e regra de reserva em `componentes.css` para qualquer caixa ou botão de escolher solto dentro de `.cs-campo`. Usado em: "É estrangeiro" e as outras sim/não da ficha do representante, sim/não dos cadastros, "Sem limite" e "Não aprovar antes" da garantia, "Só os não vistos" dos avisos do consignado e "Só o que está acabando" do estoque. As seleções `gestao-opcao` (botões de escolher uma entre várias) não mudaram.

**Testes:** `packages/ui/src/componentes/levar-ate.test.tsx` (aviso novo rola e foca, fixo não rola, informação não rola, texto novo rola de novo, reduzir movimento, digitando não tira o foco, janela aberta não é atravessada, primeiro campo com erro, lista antes de campo de texto, caixa de marcar clicável pelo texto); `vendedores.test.tsx` (salvar com erro leva ao campo do limite). Rodado: `npm test` de `@corona/ui` (66), `@corona/owner-app` (1135) e `@corona/seller-app` (910, 1 ignorado de antes); `npm run lint`, `typecheck`, `format:check`; `seller:build`, `seller:empacotar` e `barreira:varrer` limpos. O jsdom não tem `scrollIntoView`: os testes usam um espião, e o componente ignora a falta dele.

**Não feito:** não conferido no aplicativo aberto nem em captura a 1366 px (não foi possível subir um servidor local nesta sessão); a caixa de marcar foi justificada pelo CSS. Versão não mudada, nada publicado.

## Ficha do representante: estado do RG e escolaridade em lista (issue #345, 01/12/2026)

Branch `feat/ficha-estado-do-rg-e-escolaridade` (Closes #345). Regra na especificação, §2 (cadastro de vendedora) e §9 (tabela `vendedores`), escrita antes do código.

**Feito:**
- **Estado do RG (fica na tela, por decisão do Caio):** vira uma lista pequena na mesma linha do RG (RG largo, estado estreito). Opções: as 27 siglas do Brasil e "Não informado" (em branco). Rótulo curto, "Estado" nos dois idiomas. Valor antigo que não é sigla (ex.: a cédula digitada por engano) aparece como opção extra, com o próprio valor, só no cadastro que o tem, e some da lista quando a dona escolhe outra coisa. A coluna `rg_uf` e o servidor não mudam: o servidor continua aceitando o texto (até 20 caracteres); a lista é só da tela.
- **Escolaridade vira lista de escolha:** grava um código estável (`PRIMARIA_INCOMPLETA`, `PRIMARIA_COMPLETA`, `SECUNDARIA_INCOMPLETA`, `SECUNDARIA_COMPLETA`, `TECNICO`, `UNIVERSITARIO_INCOMPLETO`, `UNIVERSITARIO_COMPLETO`, `POS_GRADUACAO`) e a tela mostra o texto no idioma (português e espanhol, com o texto pedido na issue). Em branco = "Não informada". Texto livre antigo continua aparecendo como está, como opção extra só naquele cadastro.
- **Validação na API (decisão):** o servidor aceita a escolaridade só se for um dos códigos da lista, OU se for exatamente o texto que o próprio cadastro já tinha gravado. Assim um cadastro antigo com texto livre continua salvando os outros campos (a tela devolve o texto antigo como está) e a dona não fica travada; um texto novo fora da lista é recusado ("Escolha uma das opções da lista.") mesmo que alguém fale direto com a API. Depois que a dona escolhe da lista, o texto antigo deixa de valer. Código novo: `Escolaridade.java`; conferência em `ServicoDeVendedores.conferir`. Sem migração e sem mudança no contrato da API (continua um texto), então os clientes gerados não mudam. Hoje nenhum representante da produção tem escolaridade preenchida.
- **Relatórios e exportações:** procurei `rgUf`/`escolaridade` no backend, no app da dona e nos testes e2e: só a ficha, o cadastro do servidor e o teste da API usam os campos; nenhum relatório os mostra. O teste da API que gravava "Médio" passou a gravar um código.
- As listas são lidas no idioma de agora a cada desenho da tela (não ao abrir o programa), então trocar de idioma muda os textos na hora.

**Testes:** API (`VendedoresDaDonaTest`: os 8 códigos, em branco, texto novo recusado, cadastro antigo salva outros campos, troca pela lista, estado do RG livre no servidor) e tela (`vendedores.test.tsx`: estado na mesma linha com as 27 siglas, valor antigo do estado, escolaridade com código, texto antigo, espanhol). O Corona Vendas não foi tocado (não recebe esses dados).

**Não feito:** sem versão nova e sem publicação (fica com a orquestradora); não conferido no aplicativo aberto, só por testes (o visual da linha RG + estado não foi visto em tela). O servidor não restringe o estado do RG às siglas (o pedido só falava da tela; um valor antigo precisa continuar salvando). O campo `sexo` da ficha lê seus textos ao abrir o programa, não a cada desenho (já era assim; não mexi).

## Acrescentar o código lido também na compra, na contagem do estoque e na consulta (issue #346, 01/12/2026)

Branch `feat/agregar-codigo-nos-outros-leitores` (Closes #346). Continuação da #334: a oferta **Acrescentar este código a uma peça** ("Agregar este código a una pieza", em espanhol) agora aparece também nas telas que liam código e ficaram de fora.

**Feito:** um único componente novo, `AcrescentarCodigoLido` (botão + quadro de procurar e confirmar), que usa o mesmo quadro da #334 (`AcrescentarCodigoAUmaPeca`) e os mesmos textos (português e espanhol já existiam); o leitor da maleta passou a usá-lo também, sem copiar código. Depois de gravar, cada tela segue como se o código tivesse sido lido ali:
- **Receber compra** (`LeitorDaCompra`): a peça entra na compra; o botão "Cadastrar esta peça agora" continua ao lado.
- **Contagem do estoque** (`ContagemAberta`): o servidor recusa o código desconhecido com o mesmo erro de "peça fora da contagem"; por isso, quando a leitura é recusada (400/422), a tela confere por `produtos.porCodigo` se o código é de alguma peça e só oferece acrescentar se não é (404). Depois de gravar, a leitura é refeita com um identificador novo e soma 1 como sempre; se a peça não faz parte da contagem, a recusa de sempre aparece.
- **Entradas e saídas** (`ListaDeLancamentos`, filtro "Peça (código)"): filtra pela peça.
- **Consulta de produto** (`ConsultaDeProduto`): abre o cadastro da peça.

Código que já é de outra peça é recusado com a mensagem do servidor (que diz qual peça), e a tela não segue. Sem mudança no servidor nem no Corona Vendas.

**Testes:** um bloco por tela (oferece só quando não acha; grava e segue; código de outra peça recusado; Voltar e "Não acrescentar"); na contagem, mais um caso para a peça que existe mas não faz parte da contagem (sem oferta).

**Não feito:** sem versão nova e sem publicação (fica com a orquestradora); não conferido no aplicativo aberto, só por testes.

## Revisão geral 3 dos dois apps (issue #341, 01/12/2026)

Só revisão e relatório, sem mudar código: [`docs/revisoes/revisao-3-01-12.md`](revisoes/revisao-3-01-12.md) com 34 capturas em `docs/revisoes/capturas-3/`. Feita no e2e isolado (banco e API descartáveis), Gestão em espanhol e Vendas nos dois idiomas, 1366 x 768. **Achados principais:** hora em 12 horas sem "p. m." em espanhol (18:42 vira 06:42; `dataEHora`); quatro informes financeiros abrem com erro vermelho antes de escolher as datas; representante repetido e maleta em armado repetida sem aviso; "Pasar a otro representante" recusa com mensagem que não é a causa (cierre em andamento); textos em português no espanhol (categorias da caixa, auditoria, "Tentar de novo", Painel da semana); lista "Estado" do RG cortada; mensagens de erro que não levam até a tela em Armar maleta, Novo produto e Receber compra. **Sem número de estoque errado**; diferença de dinheiro a decidir: o Resultado do período fica em zero com R$ 50,00 na Caja. Formulários: proposta de grade com campos lado a lado, larguras e listas, com antes e depois. **Não testado:** leitor de tela, outros tamanhos de janela, programa instalado, Reposição/Troca do Vendas, importações, PDF/Excel, listas longas.

## Hora em 24 horas nos dois apps (issue #355, 01/12/2026)

Branch `fix/hora-em-24-horas` (Closes #355). Em espanhol a hora depois do meio-dia aparecia sem "p. m." (18:42 virava 06:42), porque `dataEHora` (`telas/sincronizacao/dados.ts`) usava o relógio de 12 horas do `es-PY`.

**Feito:** `dataEHora` e os outros três formatadores de hora dos dois apps (`cotacao-da-loja.ts`, `chamadas.tsx`, `IndicadorDeEnvio.tsx`) passam a usar `hourCycle: 'h23'` (24 horas, sem "24:05" à meia-noite), em português e em espanhol. Não havia formatador de hora em `packages/*`. Um teste por app confere 18:42 e 00:05 em `es-PY` e `pt-BR` e varre o código para que nenhum formatador de hora fique sem 24 horas.

**Não feito:** capturas antes e depois das telas 01, 02 e 03 (só por testes). Apps mudados: Gestão e Vendas.

## Estado do RG: largura, rótulo e servidor recusando sigla inválida (issue #357, 01/12/2026)

Branch `fix/estado-do-rg` (Closes #357). Continuação da #345 (o que a #345 diz do servidor aceitar texto livre no estado do RG deixa de valer).

**Feito:** a lista "Estado" ao lado do RG passou de 8 rem para 12 rem (cabe "No informado" e as siglas, RG na mesma linha em 1366 px); rótulo "Estado do RG" em português e "Estado del RG" em espanhol; o servidor (`ServicoDeVendedores` + `EstadoDoRg`) só aceita uma das 27 siglas (maiúsculas) ou vazio e recusa o resto com "Escolha uma das opções da lista." no campo `rgUf`; um cadastro antigo com valor fora da lista continua salvando os outros campos (o valor igual ao já gravado vale), como a escolaridade. Sem migração. Testes: `VendedoresDaDonaTest` (27 siglas, vazio, inválidas recusadas, cadastro antigo) e `estado-do-rg.test.ts` + `vendedores.test.tsx`.

**Não feito:** captura em 1366 x 768 (a largura foi conferida só pelo CSS e por teste). Apps mudados: Gestão e servidor.

## Erro de campo leva a tela até o primeiro campo com erro (issue #360, 01/12/2026)

Branch `feat/erro-de-campo-leva-ate-o-campo` (Closes #360). Continuação da #340: o `Aviso` já levava até a mensagem, mas os erros de campo escritos à mão não.

**Feito:** componente comum `ErroDeCampo` no `packages/ui` (mesma regra do `Aviso`: ao aparecer ou mudar de texto, leva até o primeiro campo com erro e dá o foco; sem campo marcado, leva até a própria mensagem; respeita "reduzir movimento", não tira o foco de quem digita nem age atrás de janela modal). O `Campo` comum passou a usá-lo, e as 17 telas do Gestão que escreviam `cs-campo__erro` à mão (Nova maleta, Montagem, Repor, Passar, Devolver peças, Receber pela leitura, Cabeçalho da compra, Cadastro rápido, Importação de compra, Fechamento da maleta, Ficha do produto, Formulário de usuário, entre outras) também. Produto novo: o erro da lista de códigos agora leva ao Código (antes o foco ia ao Nome). O Corona Vendas não tinha erro solto; os campos dele usam o `Campo` comum. Um teste de varredura proíbe `cs-campo__erro` escrito à mão nas telas.

**Testes:** `ErroDeCampo.test.tsx`, Maleta nova e Produto novo vazios levam ao primeiro campo com erro, varredura.

**Não feito:** capturas 12, 13 e 14; as mensagens soltas em `<p role="status">` da seção 4 da revisão (a issue pede só `cs-campo__erro`); quando se envia com Enter dentro de um campo de texto, o foco fica nele (a tela rola até o erro, mas o foco não sai de quem digita). Apps mudados: Gestão e Vendas.

## Informes de dinheiro incluem o consignado ao cliente (issue #358, 02/12/2026)

Branch `feat/informes-com-consignado` (Closes #358). Tarefa crítica: plano em Opus (ADR-0017 e §12/§13 da especificação), testes antes da regra, servidor calcula. Sem migração (a última continua a V065).

**Feito (servidor):** `VendidoLiquido` virou a união de duas origens (`VENDA` e `NOTA`; uma linha por item do acerto da nota, VD = DX − DV pelo preço da maleta, no dia do acerto; acerto estornado fica `ESTORNADA` e sai dos totais). Com isso Resultado do período, Lucro por produto e por representante, curva ABC, Vendas feitas e o "Vendido na semana" contam o consignado pela mesma consulta. No Resultado: comissão da cliente (acertos da nota ativos), perdas pelo custo de toda falta do Fechamento da maleta e cobrado = faltas cobradas, no dia da conclusão; a linha Caixa continua lendo só lançamentos `MANUAL` (o pagamento da cobrança não conta duas vezes; o recibo da cliente não é receita). Parcelas a receber ganham o débito de cada acerto da nota e cada falta cobrada (nunca vencidas; Inadimplência não muda). Recebimentos por forma ganham os recibos e pagamentos da cobrança, Débito e Crédito, filtro `origem` e dois totais separados ("Entrou no caixa da loja" e "Recebido pelo representante das clientes"). O bloco "Recebido no acerto" do painel não mudou (`origem=REPRESENTANTE`). Nova conferência C13 (a conferência do dinheiro passa a 12 e a diária a 14).

**Feito (Corona Gestão):** Resultado do período, Registros do resultado, Lucro por produto e Lucro por representante abrem com o mês atual preenchido e sem o aviso vermelho (sem período não chamam o servidor e dizem o que escolher); colunas "De onde veio", filtros e totais novos; avisos de que a parte do representante não entra no resultado; textos em espanhol.

**Testes:** `ConsignadoNosInformesTest` (cenário da Rosa e da Ana com os números do plano, três casos de estorno, comparações obrigatórias, C13 acusando defeito plantado), contagens de conferências ajustadas, e `relatorios-consignado.test.tsx` no Gestão. `./mvnw verify`: 2104 testes verdes.

**Dúvidas para a dona (padrão seguro já vale):** D1 a parte do representante sai do resultado? (padrão: não, e a tela avisa); D2 a venda conta no dia do acerto da nota?; D3 a falta cobrada conta pelo valor cobrado no dia do fechamento?; D4 o que a cliente ficou devendo tem prazo? (padrão: sem prazo, fora da Inadimplência); D5 o que a cliente pagou ao representante aparece em Recebimentos? (padrão: sim, separado do caixa). Dúvida para o Caio: o acerto da nota estornado sai do período original (padrão, como a venda estornada) ou entra como estorno no dia do estorno?

**Não feito:** capturas em espanhol. Apps mudados: Gestão e servidor (Vendas não muda).

## Textos em português na versão em espanhol e Corona Vendas em "usted" (issue #356, 02/12/2026)

Branch `fix/textos-em-espanhol-e-usted` (Closes #356). Achados 1.3, 1.7, 1.8 e 1.11 (tratamento) da revisão 3.

**Feito:**
- **Corona Vendas em "usted":** todos os textos em espanhol do Vendas (`textos-es.ts`, `erros-es.ts`, prazo) passaram do "vos" para "usted" ("Cree su contraseña", "Lea el código", "Haga doble clic", "Revise el código"). Um teste de voseo (`packages/shared/src/voseo.ts`, `voseo.test.ts`, mais `usted.test.ts` em cada app) barra "vos", "tenés/podés/querés/sos", "tu/tus" dirigido à pessoa e os imperativos agudos nos textos `es` dos dois apps. Regra registrada no `docs/glossario-interface.md`.
- **Auditoria em palavras da loja (achado 1.8):** o servidor troca o id pelo nome ou número ("Nota 0000047-01") e não mostra mais pares "chave: valor" crus (`TextoDaAuditoria`, `NomesDosIdsDaAuditoria`).
- **Painel da semana:** sem semana para hoje, o servidor diz o que fazer ("Registre la semana en Registros › Semanas") e fala de "representante", não de "vendedor".
- **Tudo que o servidor escreve em português e aparece na tela passa pela tradução** (`idioma/es/valores-do-servidor.ts`): categorias da caixa criadas pelo sistema, ações da auditoria, "Tentar de novo" e outros, com varredura e testes.

**Testes:** `voseo.test.ts`, `usted.test.ts` (Gestão e Vendas), `TextoDaAuditoriaTest`, `ControleDeAuditoriaTest`, `PainelSemanalTest`, `tentar-de-novo.test.tsx`.

**Não feito:** capturas das telas 04 a 07 depois da correção. Apps mudados: Gestão, Vendas e servidor.

## Atualização automática: andamento, pergunta ao fechar e "Atualizar agora" (issue #367, 02/12/2026)

Branch `feat/andamento-da-atualizacao` (Closes #367). A dona ficou presa na 1.2.9/1.2.10 porque fechava o programa no meio do download (~122 MB) e porque clicou no atalho durante a instalação.

**Feito (Gestão e Vendas):** `ServicoDeAtualizacao` ganhou os estados `baixando` (percentual), `pronta` e `erro`; faixa discreta "Baixando atualização… 45 %" com "Não feche o programa até terminar"; ao fechar durante o download o programa pergunta "Esperar / Fechar assim mesmo" (o download recomeça na próxima abertura); pronta: botão **Atualizar agora**, que fecha, instala e **abre sozinho** (`quitAndInstall(false, true)`: o instalador mostra a janela de andamento, para a pessoa ver que está instalando); erro em português simples, com o motivo técnico num registro em arquivo (`registro-atualizacao.txt` na pasta de dados, que gira em 256 KB). No Vendas, o envio das vendas termina e o banco fecha antes de instalar. Textos em português e em espanhol (usted).

**Item 6 (por que entrou a 1.2.10):** o electron-updater só reaproveita o instalador guardado em `pending` se o sha512 do `latest.yml` bater; uma 1.2.10 antiga não entra no lugar da 1.2.16. Ao fechar, ele instala em silêncio e sem reabrir: o desinstalador apaga pasta e atalhos e o instalador os recria, e o clique no atalho nesse intervalo explica o aviso do Windows. Não achei defeito no nosso código; a causa exata da 1.2.10 não foi provada (não dá para ver a pasta `pending` dela). O novo registro em arquivo vai mostrar na próxima vez. Hipótese que não mudei: depois de `pronta` o serviço para de procurar versão; se o programa ficar dias aberto pode instalar uma versão já baixada mais antiga.

**Item 5 (versão de cada computador):** já existe. O servidor recebe `X-App-Versao` em toda chamada e grava em `dispositivos.versao_app` (V031); o relatório de controle de computadores/acessos já mostra "Versão do programa". Sem migração e sem tela nova.

**Não feito:** capturas em espanhol (há testes de renderização dos três avisos nos dois apps); teste manual com o instalador real (precisa de uma publicação de teste). Apps mudados: Gestão e Vendas.

## CI: exceção documentada para o `tar` no `npm audit` (issue #366, 02/12/2026)

Branch `chore/audit-tar` (Closes #366). O `npm audit --audit-level=high` falhava por `tar <=8.0.1` (13 avisos altos). Os caminhos de atualizar não servem: o `node-gyp` mais novo (13.1.0) ainda pede `tar ^7.5.7`, o `@electron/rebuild` depende dele, e forçar `tar` 8.0.5 quebra o `node-gyp install` (`extract needs input or file`, a API mudou). Decisão provisória da conta 2 (a confirmar pelo Caio): `scripts/auditar-dependencias.mjs` roda `npm audit --json` e reprova qualquer aviso alto ou crítico, menos os do `tar`, e só enquanto o `tar` não estiver nas dependências de produção e até 31/01/2027. O `tar` só é usado para empacotar (`npm ls tar --omit=dev` vazio). Regra e como remover: `docs/excecao-audit-tar.md`. Testes: `scripts/lib/auditoria.test.mjs` (dentro do `npm run scripts:test`). Dependências não mudaram. Nenhum app muda.

## Cadastro do cliente sem Comissão % (issue #283, 02/12/2026)

Branch `feat/cliente-sem-comissao-propria` (Closes #283). A dona respondeu à P2 em 02/12 ("La regla por el momento igual para todas"): a comissão da cliente é a mesma regra para todas (30% abaixo da meta, 40% na meta), sem exceção por cliente.

**Feito:** o campo **Comissão %** saiu do cadastro do cliente no Corona Gestão e no Corona Vendas (formulário, ficha, textos em português e espanhol), e nenhum cálculo o lê mais (o acerto já era decidido só pela meta). **Compatibilidade com o app antigo, sem migração (a última continua a V065):** a coluna `clientes.comissao_percentual` fica como legado; a API e o sync continuam aceitando `comissaoPercentual` se um app antigo o mandar (ignorado, sem erro 400/422, sem mudar dinheiro) e o pull ainda devolve o valor gravado. Num `CLIENTE_ALTERADO` o campo é descartado. Mudança visível no Vendas: a coluna "Comis. %" das notas ainda sem acerto fica em branco até o acerto (antes mostrava a do cliente). Especificação §23.5/§23.13 (v1.44), glossário, plano D9 e adendo no ADR-0016 atualizados.

**Testes:** `AcertoDaNotaPelaMetaTest` (cliente a 10, 40 e 0 dá a mesma comissão), `ConciliacoesDoConsignadoTest`, `SyncDoConsignadoTest` (cliente novo com e sem o campo do app antigo), `CadastrosBasicosTest`, `ClientesDaDonaNoConsignadoTest`, telas da Gestão e do Vendas sem o campo, e o cenário duas pontas do consignado.

**Não feito:** apagar a coluna do banco (seria uma migração nova, V066 ou posterior, quando não houver mais app antigo). Apps mudados: Gestão, Vendas e servidor.

## Arrumação dos formulários, parte 1 (issue #359, 02/12/2026)

Branch `feat/arrumacao-dos-formularios` (Refs #359; a parte 2 fecha a issue). Só arrumação: nenhuma regra nem campo mudou.

**Feito:** solução comum no `packages/ui`: `GradeDeCampos` (12 colunas; abaixo de 720 px vira uma coluna), `Campo` com `largura` (`inteira`, `larga`, `metade`, `terco`, `estreita`, `data`, `valor`) e `prefixo` ("R$" dentro do campo), `classeDaCelula` para o que não é `Campo`, `BlocoDoFormulario` (fieldset com título pequeno) e `BarraDoFormulario`/`RodapeDeAcoes presa` (Cancelar e Guardar presos no pé da janela). No Corona Gestão: ficha do representante (blocos Dados pessoais, Contato e Consignado na aba Registro; todas as abas em grade), fornecedor e cliente (endereço em bloco), usuário, "Registrar na caixa" e produto; `CampoDeDinheiro` mostra "R$" dentro do campo em todas as telas; o formulário vai até 960 px. Capturas depois em `docs/revisoes/capturas-3/` (`20`, `21`, `21b`–`21e`, `22`–`25`, `27`, sufixo `-depois`), em espanhol a 1366 x 768, no ambiente isolado.

**Testes:** `packages/ui/src/componentes/formulario.test.tsx` (larguras, grade, "R$", bloco, barra presa) e `telas/vendedores/arrumacao.test.ts`.

**Não feito (fica para a parte 2):** Cliente novo do Vendas, filtros dos informes, item I e os defeitos do achado 1.11; foto grande do produto à direita; botões Dona/Representante no usuário; Entrou/Saiu em botões na caixa; títulos grandes com "Voltar para a lista". Listas no lugar de texto livre (Departamento, Tipo de moradia, Parentesco, Como conheceu) esperam as opções da dona. Apps mudados: Gestão (e o `packages/ui`, que o Vendas também usa).

## Arrumação dos formulários, parte 2 (issue #359, 02/12/2026)

Branch `feat/arrumacao-dos-formularios-2` (Closes #359). Só arrumação, com a API comum da parte 1; nenhum valor gravado mudou.

**Feito:**
- **Corona Vendas, Cliente novo e edição:** grade com blocos (Dados pessoais, Contato, Endereço, Consignado, Fotos), larguras pelo conteúdo, fotos lado a lado e barra presa; a página caiu de ~3.500 px para ~1.930 px.
- **Filtros dos informes:** grade compacta de 12 colunas (2 linhas em vez de 3; a tabela aparece na primeira tela).
- **Achado 1.11:** título repetido na nota (a legenda da tabela fica só para o leitor de tela); "Maleta cancelada" no título da maleta cancelada; espaço entre os botões da compra; códigos, número da nota e valores em reais não quebram de linha nas tabelas; a troca de senha cabe em 1366 x 768.
- **O que faltou da parte 1:** foto grande do produto à direita (`PainelDeFotos`); no usuário, botões Dona/Representante (mesmo valor ADMIN/VENDEDOR) e a lista de representante só quando é o caso; na caixa, Entrou/Saiu em dois botões grandes (mesmo valor ENTRADA/SAIDA); título grande com "Voltar para a lista" nos cadastros (todos os cadastros genéricos ganharam o título grande).
- **Item I:** campos obrigatórios dos cadastros com " *" e a frase "Os campos com * são obrigatórios."

**Testes:** telas mexidas (Cliente novo do Vendas, filtros, tabela sem quebra, nota, maleta cancelada, compra, troca de senha, produto, usuário e caixa mantendo o valor salvo, asterisco). Capturas depois em espanhol a 1366 x 768 no ambiente isolado (`26`, `26b`, `31`, `34`, `02`, `13`, `15`, `32`, `40`, e refeitas `22`–`25`, `27`).

**Não feito:** botões de período e "Mais filtros" nos informes (proposta da revisão; ficou a grade compacta); "Estado" do Vendas continua texto livre (trocar por lista mudaria o valor gravado); largura mínima pelo texto mais longo das listas ("Cualquier lugar" aparece cortado no filtro estreito, a lista aberta mostra inteiro); " *" fora dos cadastros genéricos (representante, produto, usuário, caixa); listas que esperam a dona. Apps mudados: Gestão e Vendas.

## Componente comum para os botões de escolha (issue #377, 02/12/2026)

Branch `feat/botoes-de-escolha` (Closes #377). Só o componente: nenhum texto, regra nem valor gravado mudou.

**Feito:** `EscolhaEmBotoes` em `packages/ui` (opções de marcar do próprio navegador num `role="radiogroup"`: Tab entra na marcada, setas andam e marcam; marcado em texto escuro sobre champanhe; tom de entrada e de saída; tamanho pequeno). Usado em: usuário (Dona/Representante), caixa (Entrou/Saiu), Fechamento da maleta (Cobrar/Perda, agora lado a lado), lista de maletas (Todas/Por representante) e o seletor ES/PT dos dois apps. Estilos antigos removidos dos dois apps.

**Muda na tela:** a lista de maletas passa a usar o mesmo botão marcado das outras escolhas (antes vinho); o seletor ES/PT fica igual nos dois apps e maior (alvo de 2,75 rem); nele, as setas do teclado já trocam o idioma (a Gestão continua perguntando se há algo por salvar).

**Testes:** `EscolhaEmBotoes.test.tsx` (clique, setas, marcado, `radiogroup`); testes de tela e e2e ajustados. lint, typecheck, format:check, vitest de ui/owner-app/seller-app, `scripts:test`, `seller:empacotar` + `barreira:varrer` e e2e inteiro (isolado) passaram. Capturas antes e depois em `docs/capturas/377/` (espanhol, 1366 x 768, só dados de teste).

**Não feito:** listas de opções com bolinha em coluna (acerto, pendência, contagem e ajuste do estoque, código principal), abas e a escolha de maleta na Cobrança (são botões de ação) continuam como eram. O e2e usa nome de projeto Docker e portas fixos: duas rodadas ao mesmo tempo no computador se atrapalham. Apps mudados: Gestão e Vendas.

## Salvar com Enter leva o foco ao primeiro erro e capturas pendentes (issue #379, 02/12/2026)

Branch `fix/enter-leva-ao-erro` (Closes #379). Decisão do Caio (02/12): ao salvar com Enter dentro de um campo, o foco também vai para o primeiro campo com erro, igual ao clique em "Guardar".

**Feito:** `levar-ate.ts` (`packages/ui`) passa a mover o foco ao primeiro campo com erro quando o erro vem de um envio do formulário, mesmo com a pessoa num campo de texto; a validação enquanto se digita continua sem roubar o foco. Ao levar até o campo, a tela deixa visíveis o rótulo e a mensagem acima dele (o campo vai para o meio da tela se não estava à vista). Testes do utilitário e de Enter em Maleta nova e Produto novo. Capturas depois, em espanhol a 1366 x 768 no ambiente isolado, em `docs/revisoes/capturas-3/`: `01`–`03` (hora em 24 horas), `04`–`07`, `06b` e `07b` (espanhol sem português e Vendas em "usted"), `12`–`14` e `14b` (erro levando ao campo, inclusive com Enter). Apps mudados: Gestão e Vendas (pelo `packages/ui`).

## Acerto da nota desfeito entra como estorno no dia do estorno (issue #378, 02/12/2026; crítica)

Branch `feat/estorno-da-nota-no-dia-do-estorno` (Closes #378). Decisão do Caio (02/12): o acerto da nota estornado não sai mais do período original; entra como estorno, negativo, no dia em que foi desfeito. Plano (Opus) comentado na issue; especificação (§12, C13 da §13, §22 v1.45) e adendo de 02/12/2026 no ADR-0017 atualizados antes do código.

**Feito:** `VendidoLiquido.FONTE` ganha as colunas `estorno` e `dia_do_custo`; a linha do acerto da nota fica sempre concluída no dia do acerto e o estorno ganha, por item, uma linha negativa no dia do estorno, com a cotação e o custo do acerto (o par soma zero em Real, Dólar, Guarani e custo). Resultado: custo pelo `dia_do_custo`, comissão da cliente estornada uma vez por acerto no dia do estorno; Perdas, Cobrado, Caixa, Recebimentos, Parcelas e Fechamento da maleta não mudam. Vendas da dona: a linha de estorno não conta como venda (quantidade, ticket médio, painel); "Vendas canceladas" mostra também os acertos desfeitos, com o total `acertosDesfeitos`. Curva ABC: peça com líquido negativo fica "Fora da curva", sem classe nem percentual. C13 confere todo acerto da nota (ativo sem linha de estorno; estornado com o par somando zero em vendido, peças e comissão). Gestão: situação "Acerto desfeito" / "Feita (desfeita em dd/mm)", total novo, "Fora da curva" e textos em pt e es explicando a diferença para a venda cancelada do Vendas (que continua saindo do mês dela). Clientes da API gerados de novo. Sem migração (última V065).

**Testes (antes da regra):** `EstornoDaNotaNoDiaDoEstornoTest` (casos A, B e C, nas três moedas, conferindo com a caixa, vendas, por produto, curva, painel e C13); `ConsignadoNosInformesTest` com o teste renomeado para `acertoRefeitoNoMesmoMesSomaSoOConferido`; vitest das telas de relatórios e das traduções. `api:test` completo, typecheck, eslint, format:check e vitest do owner-app passaram. Apps mudados: Gestão e servidor.

**Para o Caio decidir:** (1) peça com líquido negativo na curva fica "Fora da curva" (sem classe); (2) a conferência de comissão da C13 não tem teste com defeito plantado (as duas linhas saem do mesmo valor gravado no acerto).

## Atualização continua procurando versão nova mesmo com uma já pronta (issue #381, 02/12/2026)

Branch `fix/procurar-versao-mesmo-pronta` (Closes #381). Decisão do Caio na #367 (02/12): o programa continua procurando versão nova mesmo com uma já pronta, e baixa a mais nova.

**Feito:** `ServicoDeAtualizacao` (`packages/conexao-segura/src/atualizacao.ts`) não para mais de procurar quando está `pronta`: segue conferindo a cada 2 a 6 horas. Se aparece uma versão diferente da pronta (o atualizador nunca volta versão), a faixa volta a "baixando" e fica `pronta` com a nova; "Atualizar agora" e a instalação ao fechar usam a mais nova. Se a conferência acha a mesma versão já pronta, o aviso não pisca. Enquanto baixa a nova, "Atualizar agora" espera; depois de pedir para instalar, não procura mais. Textos e o resto do aviso não mudam. Teste "depois de pronta, para de procurar" trocado pelo comportamento novo, mais os testes de pronta 1.2.17 → 1.2.18, da mesma versão e do botão durante o download. Apps mudados: Gestão e Vendas.

## Sobras da arrumação dos formulários (issue #380, 02/12/2026)

Branch `fix/sobras-dos-formularios` (Closes #380). Só arrumação: nenhuma regra, campo nem valor gravado mudou.

**Feito**

- **Informes (Gestão):** nos que têm período, uma linha com a busca, o **Período** em botões (`EscolhaEmBotoes`: Todo · Hoy · Esta semana · Este mes · Elegir fechas) e **Más filtros (n)**, que abre o resto e diz quantos filtros escondidos estão em uso. Os botões só preenchem o De e o Até; "Esta semana" vai de segunda-feira até hoje (Brasília). Informe com período obrigatório abre em "Este mes" e não tem "Todo". Aberto pelo painel da semana com filtro escolhido, já vem com os filtros à vista. Informe sem período mostra tudo direto.
- **Largura das listas:** nos filtros, cada lista tem a largura do texto mais longo ("Cualquier lugar" inteiro).
- **" *" obrigatório:** também no representante (cadastro e referência), usuário (e na troca de usuário), produto, cadastro rápido de peça na compra, lançamento no caixa, maleta nova e cabeçalho da compra, com "Los campos con * son obligatorios.".
- **Departamento/Estado:** o campo de endereço (representante, cadastros com endereço, cliente no Gestão e no Vendas) sugere os departamentos do Paraguai e as siglas dos estados do Brasil. Continua texto livre.
- Capturas antes e depois (espanhol, 1366 x 768, ambiente isolado) em `docs/revisoes/capturas-4/`.

**Não feito:** Tipo de vivienda, Parentesco e Cómo conoció continuam texto livre (as opções são da dona; "Como conheceu" é texto livre na especificação). " *" nos formulários de operação (pagar conta, registrar recebimento, devoluções, trocas, acertos antigos).

**Verificação local:** testes de todos os pacotes, lint, typecheck, format, `barreira:varrer` (depois de `seller:empacotar`) e `npm run e2e` (17 passaram, 2 de fotos pulados).

## "Ajustar el stock" na falta de estoque da montagem da maleta (issue #388, 03/12/2026)

Branch `feat/ajustar-estoque-na-montagem` (Closes #388). Só no Corona Gestão; sem mudança de regra, de API nem de migração.

**Feito:** na montagem da maleta, quando a peça lida está sem estoque (inclusive "Sin stock en la tienda. Está en la maleta de…") ou passa do estoque ("Solo hay N…"), aparece o botão **Ajustar el stock** logo abaixo da mensagem. Ele abre o mesmo `LancarNoEstoque` da ficha da peça, no modo `AJUSTE` ("Yo conté" / diferença, motivo obrigatório), que grava pela rota de sempre (`estoque.ajustar` → `POST /api/dona/estoque/ajustes`, ServicoDeEstoque, ADR-0008), com histórico e auditoria como hoje. Concluído o ajuste, a tela lê a peça de novo (`produtos.ver`) e segue como uma leitura: entra na maleta se agora há estoque, ou mostra a recusa de novo. Cancelar fecha sem chamar nada e o foco volta ao leitor. Peça inativa não mostra o botão. O texto de "sin stock" agora cita o botão ("Si tiene la pieza en la mano, use "Ajustar el stock". Si llegó una compra, recíbala antes."), em pt e es.

**Testes (antes do código):** `maletas.test.tsx`, bloco "Ajustar o estoque na montagem": botão nas duas mensagens (e na de "está na maleta de"), não na peça inativa; ajuste concluído manda `estoque.ajustar` com a nova quantidade e o motivo e a peça entra (sem estoque) ou soma (acima do estoque); cancelar não chama ajuste, leitura nem maleta. Capturas antes e depois (espanhol, 1366 x 768, ambiente isolado) em `docs/capturas/388/`.

**Verificação local:** lint, typecheck, format:check e vitest do owner-app (1257 testes). Numa das rodadas completas falhou o "colar (Ctrl+V)" das fotos, que é a #389 (instável, sem relação). App mudado: Gestão.

## Teste instável: colar (Ctrl+V) na foto do produto (issue #389, 03/12/2026)

Branch `fix/teste-instavel-colar-foto` (Closes #389). Só o teste mudou; a tela de foto não tinha defeito.

**Causa:** o teste "colar (Ctrl+V) e arrastar também enviam" colava a foto assim que a ficha mostrava o nome da peça. Nessa hora o painel de fotos (`PainelDeFotos`) ainda podia estar esperando `produtos.fotos.listar`; sem a lista, o painel acha que a peça não tem foto e diz "Foto enviada." em vez de "Foto trocada.", e o `findByText('Foto trocada.')` estourava. É uma corrida entre a resposta da lista de fotos e o teste: na rodada completa (muitos arquivos ao mesmo tempo) a lista às vezes chegava depois. Reproduzido sempre com a lista atrasada em 300 ms (mesmo erro, mesma linha; a tela mostrava "Foto enviada."). Para a dona as duas frases são verdadeiras, então não é defeito da tela.

**Feito:** o teste espera o botão "Trocar foto" (o painel já sabe que a peça tem foto) antes de colar. Saíram os tempos limite aumentados antes (`timeout: 5000` nas esperas e 30 s no teste), que não tratavam a causa.

**Verificação local:** o arquivo `produtos.test.tsx` 20 vezes seguidas sem falha e a rodada completa do owner-app 3 vezes seguidas sem falha; lint, typecheck e format:check. App mudado: nenhum (só teste do Gestão).

## Visual do Corona Gestão, parte 1: base, menu e barra de cima (issue #394, 04/12/2026)

Branch `feat/visual-gestao-base` (Parte de #394). Só aparência e a ordem do menu, mais o menu da conta pedido pela orquestradora; nenhuma regra, cálculo nem valor gravado mudou. O Corona Vendas não muda (capturas iguais pixel a pixel).

**Feito**

- **Base de estilo:** variáveis novas em `packages/ui/src/tema.css` (letras 14/15/17/20/26/34, espaços 5 e 10, cantos, `--sombra-suave` e cores do Gestão: fundo do menu, vinho claro, linha alternada, contorno de botão), com os pares novos no `contraste.test.ts` (mínimo 4,5:1). Os estilos só do Gestão ficam em `apps/owner-app/src/renderer/estilos.css`.
- **Ícones:** `Icone.tsx` em `packages/ui` (SVG de linha, sem biblioteca); o `IconeDoAtalho` do início usa o mesmo conjunto.
- **Menu lateral:** ordem nova dos grupos (Início e Painel da semana · Maletas · Cadastros · Relatórios · Consignado · Pessoas · Estoque · Financeiro · Computadores; Acerto e Devoluções por último, escondidos como antes pelo `menuDoGestao()`), ícone em cada item, item aberto em vinho com barra dourada, título do grupo aberto em vinho, títulos de grupo em 15 px cinza escuro. Sem barra de rolagem à vista: rola com a rodinha e o teclado, e um esmaecido no pé avisa que há mais itens. O menu vai só até o pé da janela.
- **Barra de cima (versão "a", escolhida):** vinho escuro, "Corona Semijoias" grande em dourado com o selo "Corona Gestión", filete dourado embaixo, mesma altura de antes.
- **Menu da conta** (`MenuDaConta.tsx`, no lugar de ES/PT, nome e "Salir"): a inicial num círculo dourado e o nome; abre com nome e tipo de conta, **Idioma** (Español / Português, o atual marcado) e **Salir** por último. Fecha com Esc, clique fora e ao escolher; setas, Home, End e Enter; `role="menu"`. Com algo por salvar, "Salir" pergunta antes (a mesma janela de trocar de tela pelo menu). O tipo de conta vem do servidor pelo processo principal (`UsuarioLogado.perfil`), sem mudança na API.
- **Componentes no Gestão:** botões secundários discretos (contorno leve, vinho ao passar o mouse), principal vinho com sombra leve; campos com borda que escurece ao passar o mouse, halo vinho no foco e erro com halo vermelho e mensagem em negrito de 15 px; tabelas com cabeçalho de 15 px cinza escuro, linhas alternadas, linha sob o mouse em champanhe, números com algarismos da mesma largura e cartão próprio (cantos arredondados) quando não estão dentro de outro cartão. Nenhuma medida mudou: os botões e campos ficam no mesmo lugar.
- **Testes:** `MenuDaConta.test.tsx` (abre, fecha com Esc e clique fora, teclado, troca idioma, Salir e a pergunta com algo por salvar), `rotas.test.ts` (ordem dos grupos, menu sem o acerto antigo, ícone em todo item); testes de tela que procuravam "Estoque" e "Compras" pelo primeiro botão do menu usam `itemDoMenuForaDosRelatorios`. E2e: apoios `botaoDaConta`, `sairDoGestao` e `idiomaPeloMenuDaConta`; passo de "Salir" do manual ajustado; `zz-capturas-do-visual.test.ts` tira as capturas do antes e depois (só com `CORONA_CAPTURAS`); `CORONA_E2E_PORTA_API` troca a porta da API do e2e quando a 8099 está ocupada.
- Glossário (partes da tarefa 1.8 e 21) atualizado. Capturas (espanhol, 1366 x 768, só dados de teste) em `docs/capturas/394/` (`antes-*` e `pr1-*`).

**Não feito:** "Cambiar contraseña" no menu da conta: hoje o servidor só aceita a troca com a senha temporária ("a troca voluntária não existe ainda") e a dona não redefine a própria senha; decisão do Caio (04/12): fica de fora e vira issue separada (servidor + app, pedindo a senha atual).

**Verificação local:** vitest de `packages/ui` (109) e do owner-app (1266), lint, typecheck, format:check, `seller:build`, `seller:empacotar` + `barreira:varrer` e as capturas no ambiente isolado do e2e. Apps mudados: Gestão (e `packages/ui`, sem mudança visível no Vendas).

## Visual do Corona Gestão, parte 2: o meio das telas (issue #394, 04/12/2026)

Branch `feat/visual-gestao-telas`, a partir da parte 1 (Closes #394). Só CSS em `apps/owner-app/src/renderer/estilos.css`, tudo sob `:root[data-app='gestao']`: nenhum JSX, texto, regra ou cálculo mudou, e os botões e campos ficam na mesma ordem. O `packages/ui` não muda nesta parte, e o Corona Vendas fica igual (capturas iguais pixel a pixel).

**Feito**

- **Filtros:** o botão ao lado dos campos ("Actualizar", "Limpiar") fica alinhado pelo pé dos campos.
- **Abas:** inativas em cinza escuro, aba aberta em vinho e negrito.
- **Escolhas em botão** (Todas las maletas / Por representante...): a escolhida em vinho, com fundo vinho claro.
- **Blocos e cartões:**
  - Os blocos com borda (lista de maletas, nova maleta...) ficam brancos, com canto e sombra leve.
  - Um formulário dentro do bloco perde a segunda moldura, mas mantém o respiro.
  - A coluna presa dos botões da tabela acompanha o branco, a linha alternada e a linha sob o mouse.
- **Resumos (caixa, compras):** cartão branco com filete dourado em cima, rótulo de 15 px e valor de 20 px em negrito, com algarismos da mesma largura.
- **Painel da semana:** cartões com filete dourado, canto e sombra leve, e as outras moedas mais discretas. São as mesmas informações, na mesma ordem.
- **Lista vazia:** a frase que já existia aparece centrada e com mais respiro.
- **Capturas:** a massa das capturas ganhou uma semana com o dia de hoje, para o Painel aparecer com semana. Capturas `depois-*` em `docs/capturas/394/`.

**Não feito:** o mesmo da parte 1 ("Cambiar contraseña" vira issue separada).

**Verificação local:**
- vitest de `packages/ui` (109) e do owner-app (1266)
- lint, typecheck e format:check (avisos só em `.playwright-mcp/`, que não é versionada)
- `seller:build`
- capturas no ambiente isolado do e2e, com o Vendas comparado pixel a pixel

Apps mudados: Gestão.

## Visual do Corona Vendas no padrão do Gestão (issue #398, 05/12/2026)

Branch `feat/visual-vendas` (Closes #398). Só aparência. Nenhuma regra, cálculo, texto, fluxo, sync ou banco local mudou, e os botões e campos ficam no mesmo lugar e na mesma ordem. Os estilos ficam em `apps/seller-app/src/renderer/estilos.css`, tudo sob `:root[data-app='vendas']`; o `packages/ui` não muda (só ganhou dois pares no teste de contraste). O Corona Gestão fica igual: a captura do Início antes e depois é idêntica pixel a pixel.

**Feito**

- **Barra de cima (clara, escolhida pela orquestradora):** champanhe, "Corona Semijoias" grande em ouro escuro, selo "Corona Vendas" e filete dourado embaixo. Nome, ES/PT e Salir continuam como antes (sem o menu da conta do Gestão, por causa dos vídeos das revendedoras).
- **Barras de rolagem finas e douradas**, a mesma regra do Gestão (#399).
- **Botões, campos e erros:**
  - Os secundários têm contorno leve e fundo champanhe ao passar o mouse; o principal ganha sombra leve.
  - Os campos escurecem a borda ao passar o mouse e mostram um halo dourado no foco. O erro aparece com borda e halo vermelhos e mensagem em negrito de 15 px.
  - A lista "Ver la semana" passou a ter o tamanho dos outros campos.
- **Cartões:**
  - O cabeçalho da semana, as maletas, os totais da semana, o total a cobrar, as formas de pagamento e as listas curtas (clientes, maletas, recibo) ficam em cartões brancos, com canto e sombra leve.
  - Abas com a aberta em negrito sobre o filete dourado.
- **Tabelas:**
  - Cabeçalho de 15 px em cinza escuro e negrito, sobre o filete dourado.
  - Linhas alternadas bem leves (só nas linhas sem cor de situação, que continuam), linha sob o mouse um pouco dourada e dinheiro à direita com algarismos da mesma largura.
  - Uma tabela solta ganha cartão próprio.
- **Resumos de valores** (totais da semana, conta do acerto): o nome à esquerda, o dinheiro à direita, com uma linha fina entre um item e outro.
- **Tela estreita (390 px, para o celular):**
  - A barra de cima fica em duas linhas.
  - As ações aparecem duas por linha, na mesma ordem, e a busca ocupa a linha inteira.
  - O leitor encolhe o campo para o botão caber.
  - Cada linha de tabela vira um cartão, com o nome da coluna à esquerda e o valor à direita. Para isso cada `<td>` ganhou o atributo `data-rotulo`, com o mesmo texto já traduzido do cabeçalho; nada mudou de lugar.
  - A entrada e a troca de senha cabem na tela.
  - Nada rola para o lado, exceto a folha do relatório (ver "Não feito").
  - No computador (1366 x 768) nada disso vale, e a largura mínima da janela (900 px) não mudou.
- **Capturas:**
  - `testes-e2e/testes/zz-capturas-do-vendas.test.ts` tira as telas em espanhol a 1366 x 768 e a 390 x 844, mais o Início do Gestão. Só roda com `CORONA_CAPTURAS`, no banco e na API isolados do e2e, com dados de exemplo.
  - As montagens antes × depois de 18 telas ficam em `docs/capturas/398/`.

**Não feito**

- A **folha do relatório** (a página que imprime, vira PDF e vai para o WhatsApp) continua mais larga que a tela do celular e rola por dentro da janela do relatório, como antes. Ela não foi mexida de propósito, para não mudar o papel, o PDF nem a imagem.
- As telas de **sem conexão, programa desatualizado e computador desligado** e a **faixa de atualização** não têm captura (difíceis de montar no e2e). Elas usam os mesmos botões, avisos e cartões, e a faixa ganhou só um filete embaixo.

**Verificação local:**
- lint, typecheck e format:check
- vitest do seller-app (925 e 1 pulado; numa primeira rodada, logo depois do e2e, um teste falhou e não repetiu em duas rodadas seguidas), do owner-app (1270) e de `packages/ui` (111)
- `owner:build`, `seller:build`, `seller:empacotar` e `barreira:varrer` (limpa)
- capturas antes e depois no ambiente isolado do e2e; o Gestão foi comparado pixel a pixel

Apps mudados: Vendas.

## README com capa e telas dos dois aplicativos (05/12/2026)

**Feito**

- `README.md` reescrito no estilo do README do projeto CaseCell: capa, selos das tecnologias, atalhos, uma seção para o **Corona Gestão** e outra para o **Corona Vendas** (cada uma com o que faz e as telas), cuidados do sistema, arquitetura com diagrama, estrutura, como executar, testes e documentação. As instruções longas (banco, login e tokens, instaladores) ficam em blocos que abrem com um clique.
- Capa nova `docs/readme/capa.png` (1280 × 640): fundo vinho quase preto, dourado só no logo, títulos e detalhes; a tela inicial do Gestão numa janela de computador e o Vendas num celular.
- Imagens em `docs/readme/`: 6 telas do Gestão (de `docs/capturas/394/`), 5 do Vendas e uma com três telas estreitas (a metade "depois" de `docs/capturas/398/`). Todas só com dados de exemplo ("Dona dos Testes", "Ana Ejemplo", "Representante Ejemplo", peças "EJ-001").
- Aprovado pelo Caio pelos prints da prévia (markdown convertido pelo GitHub e aberto no navegador).

**Não feito**

- Não há versão das imagens para o tema escuro do GitHub (o CaseCell tem); a capa escura funciona nos dois temas.

**Verificação local:** `npm run format:check`.

Apps mudados: nenhum (só documentação).

## Semana de hoje criada sozinha e aviso quando faltar semana (issue #405, 07/12/2026)

Branch `fix/semana-automatica` (Closes #405). Tarefa crítica: o plano passou pela orquestradora antes do código. A regra entrou primeiro na especificação (§7.4, §9, §12, §17 item 8; v1.46) e no glossário. Sem migração nova (a última continua a V065).

**Feito**

- **A semana de hoje existe sempre.** Quando nenhuma semana cadastrada contém o dia de hoje (Brasília), o servidor cria a semana: de segunda a domingo, aberta, com o maior número já usado + 1. As semanas que faltam desde a última cadastrada nascem junto (até 53; acima disso, só a de hoje). O buraco antes da última cadastrada não é preenchido.
- **A semana da dona manda.** Se ela contém hoje, nada nasce; a automática começa no dia seguinte ao fim da anterior e termina na véspera da próxima, mesmo que fique mais curta. Semana já cadastrada não muda, e semana fechada nunca reabre (o servidor só insere).
- **Quando nasce:**
  - às 00:05 de Brasília e quando a API sobe (`AgendaDaSemanaDeHoje`);
  - na hora do uso: painel sem semana escolhida, lista de semanas e começar acerto sem maleta.
  - Sempre numa transação própria, antes da leitura; nunca dentro da transação do acerto ou da consulta do painel.
- **Uma por vez:** trava de transação, a mesma do cadastro à mão de semana; o banco ainda recusa número repetido e dias em duas semanas. Se falhar, tenta uma vez de novo e depois só registra no log: a lista de semanas responde com o que existe, e o painel responde 409 `SEMANA_DE_HOJE_NAO_CADASTRADA`.
- **Auditoria:** cada semana criada grava `SEMANA_CRIADA_SOZINHA` pelo servidor ("Semana criada pelo sistema" / "Semana creada por el sistema").
- **Telas do Corona Gestão:**
  - O Início e o Painel da semana mostram "Esta semana ainda não está cadastrada..." (ES: "Esta semana todavía no está registrada...") com o botão **Cadastrar semana** / **Registrar semana**, no lugar dos traços. No Painel, os filtros continuam para escolher outra semana.
  - Nova maleta e Repor (pela lista de representantes) já vêm com a semana de hoje escolhida, quando ela está aberta. Repor pela ficha da maleta continua com a semana da maleta, como antes.
- **Chaves:** `corona.semanas.criar-sozinha` e `corona.semanas.agendada` (ligadas na produção). A base dos testes de integração desliga as duas, porque o banco é de todos os testes; `SemanaDeHojeTest` liga a criação e usa o relógio parado a partir do ano 6000.
- **Testes:**
  - `PlanoDaSemanaDeHojeTest`: a conta das datas e da numeração, sem banco.
  - `SemanaDeHojeSemBancoTest`: nunca lança e tenta duas vezes.
  - `SemanaDeHojeTest`: cria quando falta, não repete, 8 pedidos ao mesmo tempo com a dona cadastrando junto, buracos, limite, semana fechada intacta, semana da dona com outras datas, painel 200 e painel com o código, lista, acerto sem maleta, e a semana do representante do consignado (`semanas_vendedor`) sem mudança.
  - Gestão: Início, Painel, Nova maleta e Repor.

**Não feito**

- O `npm run e2e` e o `test:duas-pontas` não rodaram. As massas deles criam semanas em anos distantes (2700, 2800...) ou em novembro de 2026, que não se sobrepõem à semana criada sozinha.
- No worktree, o teste `varredura-do-pacote` do Corona Vendas falha porque falta `@electron/asar` no `node_modules` do worktree. Na pasta principal, o mesmo teste passa, e este PR não mexe no Corona Vendas.

**Na produção**

- Ao subir a versão nova, nascem as semanas de 30/11 a 06/12 e de 07/12 a 13/12, com os números seguintes ao da semana de 23 a 29/11. A dona não precisa fazer nada; se quiser outras datas, edita a semana (excluir faz a semana de hoje nascer de novo).

## Imprimir a nota da maleta direto e maletas em aberto na ficha do representante (issue #406, 07/12/2026)

**Feito**

- **Imprimir nota** abre a janela de impressão do Windows com a nota pronta. A nota é desenhada uma vez só (`desenharNota` em `pdf-nota.ts`: textos, traços, fundo e linhas da tabela em pontos de PDF); o mesmo desenho vira o PDF de sempre e uma folha A4 em SVG (`folha-da-nota.ts`). Um teste guarda a impressão digital (SHA-256) do PDF de antes em seis notas de exemplo: o arquivo do "Guardar em PDF" saiu idêntico, byte a byte.
- Processo principal (`main/impressao.ts`): a folha abre numa janela escondida, sem script, sem ponte e numa sessão própria que só aceita a própria folha (`data:`); `webContents.print` com a janela de impressão. Sem impressora (`getPrintersAsync` vazio), a tela diz o que fazer. Canal novo `corona:imprimir-folha` (só a janela do app; só aceita uma folha HTML de até 5 MB).
- **Guardar em PDF** / **Guardar en PDF**: botão secundário na ficha e na gestão da maleta, com o comportamento de antes.
- Lista de Maletas: **Abrir** e **Imprimir nota** lado a lado numa linha só a 1366 px (antes o **Imprimir nota** descia para baixo do **Abrir**); o aviso fica embaixo, sem alargar a coluna.
- Ficha do representante: bloco **Maletas em aberto** / **Maletas abiertas** (enviadas e ainda não acertadas: Enviada, Conferida, Em acerto) com **Abrir** e **Imprimir nota**. Com alterações por salvar, **Abrir** pergunta antes, como **Voltar**.
- Textos novos em `textos-impressao.ts` (PT e ES) e no glossário; testes de tela, da ponte, da folha e dos textos em espanhol. Capturas em `docs/capturas/406/` (dados de exemplo), tiradas pelo e2e novo `zz-capturas-da-nota` (só roda com `CORONA_CAPTURAS`; troca o `print` da janela escondida por um que a mostra, para fotografar a folha).

**Não feito**

- A nota do acerto (`FichaDoAcertoFechado`) continua só em PDF, fora do escopo. Sugestão: o mesmo caminho serve, desenhando o PDF do acerto em `Desenho[]` e reaproveitando `gerarFolha`/`imprimirFolha`.
- A janela de impressão do Windows não aparece nas capturas (é do próprio Windows): a captura mostra a folha que vai para a impressora.

**Verificação local:** `npm run typecheck`, `npm run lint`, `npm run format:check`, testes do Corona Gestão (101 arquivos, 1301 testes) no PowerShell em C:\.

Apps mudados: Corona Gestão.

## Assinatura da dona na nota da maleta em espanhol (issue #410, 07/12/2026)

**Feito**

- Na nota da maleta em espanhol (PDF e folha de impressão), a linha de assinatura da dona saía "Vendedor"; agora sai **Dueña**, como no glossário. Só mudou o texto em `idioma/es/maletas.ts`; em português continua **Dona**.
- Teste novo em `folha-da-nota.test.ts`: com o idioma em espanhol, o desenho da nota (que vira o PDF e a folha) e a folha trazem "Dueña" e não trazem "Vendedor". O teste recarrega os módulos da nota depois de trocar o idioma, porque `pdf-nota.ts` lê os textos quando carrega (no app, trocar o idioma recarrega a tela, então a nota sai sempre no idioma certo). As impressões digitais do PDF (issue #406) não mudaram: as seis notas de exemplo são em português.

**Verificação local:** `npm run typecheck`, `npm run lint`, `npm run format:check`, testes do Corona Gestão (101 arquivos, 1308 testes) no PowerShell em C:\.

Apps mudados: Corona Gestão.

## Escolher a semana da maleta ao enviar e trocar a semana da maleta enviada (issue #414, 10/12/2026)

**Feito**

- Especificação §7.1 (v1.47): a confirmação de envio do rascunho mostra a semana e deixa trocar por outra **aberta**; "Cambiar la semana" na maleta enviada sem movimento (só ADMIN) cancela a original e envia uma nova, com as mesmas peças, para o mesmo representante.
- API: `POST /api/dona/remessas/{id}/enviar` aceita `semanaId` opcional (o rascunho muda de semana e o envio grava com ela; semana fechada 409, inexistente 400; maleta já enviada não muda). Operação nova `POST /api/dona/remessas/{id}/trocar-semana` (`trocarSemanaDaMaleta`), que reaproveita `ServicoDePassarMaleta` (mesma regra de movimento, idempotência pelo UUID da maleta nova, auditoria `MALETA_SEMANA_TROCADA`, motivo "Cambio de semana a la semana N"). Erro novo `MALETA_MESMA_SEMANA`. A ficha da maleta cancelada traz `passadaPara.semanaTrocada`. Nenhuma migração.
- Corona Gestão: o envio ganha o campo "Semana da maleta"; a ficha da maleta enviada ganha o botão "Trocar a semana" e mostra "Semana trocada (maleta X)"; textos em português e espanhol.
- Testes: `SemanaDaMaletaTest` (backend, escritos antes do código) e testes de tela e de validação no Corona Gestão.

**Verificação local:** `npm run typecheck`, eslint, `format:check` e testes do Corona Gestão passam (PowerShell em C:\). No backend passam `SemanaDaMaletaTest` (11), `PassarMaletaTest` (11), `RemessasDaDonaTest` (29) e `ClientesDoOpenApiEmDiaTest`, com o cliente regerado por `npm run api:clientes`.

Apps mudados: Corona Gestão (API).

## Lista vazia ao continuar um rascunho de maleta (14/12/2026)

**Feito**

- Defeito: "Continuar montando" abria a montagem com o resumo que vem na lista de maletas (total de peças e valor, sem as peças). A tela dizia "A maleta está vazia" e não deixava enviar; as peças estavam salvas no servidor.
- Corona Gestão: a tela Maletas busca a maleta inteira (`maletas.ver`) antes de abrir a montagem. Se a busca falhar, avisa e continua na lista, sem mostrar uma maleta vazia.
- Testes em `gerir-maletas.test.tsx`, escritos antes do código: rascunho com peças abre com elas e deixa enviar; falha na busca mostra o erro e não abre a montagem.

**Verificação local:** `npm run typecheck`, `npm run lint`, `npm run format:check` e testes do Corona Gestão (PowerShell em C:\).

Apps mudados: Corona Gestão (1.2.24).

## Caça a defeitos no Corona Gestão e no Corona Vendas (14/12/2026)

**Corrigido** (só telas; cada um com teste que falhava antes)

- Rascunho de maleta: "Cancelar maleta" → "Voltar" reabria a montagem com a maleta de quando ela foi aberta, sem as peças lidas depois. Agora busca a maleta de novo.
- Clientes dos representantes (Gestão): a lista parava nos 50 primeiros, sem aviso nem páginas.
- Quando a busca falhava, 12 listas do Gestão diziam "Nenhum …" como se estivessem vazias (pendências, rascunhos, acertos, devoluções, trocas, créditos, autorizações, categorias do caixa, computadores, envios com problema, vendas bloqueadas, clientes alterados).
- Textos em português na tela em espanhol: "Tentar de novo" sem conexão, "Próxima" nas páginas e "contas" em Contas a pagar.
- Reposição a partir de uma maleta de semana fechada já vinha com essa semana escolhida, que o servidor recusa.
- Corona Vendas, Novo Pedido: a Data do retorno voltava atrás a cada tecla e não dava para digitar (15/02/2027 virava 22/02/0007 no teste em Electron).

**Relatado, sem corrigir**

- Leitor da montagem da maleta: a segunda leitura feita enquanto a primeira ainda grava se junta ao código anterior e é descartada sem aviso (mexe na quantidade da maleta).

**Verificação local:** `npm run typecheck`, `npm run lint`, `npm run format:check`, testes do Corona Gestão, do Corona Vendas e da interface; `npm run e2e` (17 passam, 5 de capturas pulados), com o passo novo de sair do rascunho e voltar e o da nota em PDF atualizado para o botão "Guardar em PDF".

Apps mudados: Corona Gestão, Corona Vendas e `packages/ui`. Versões não mudaram; nada publicado.

## Peças lidas mais rápido que a internet (14/12/2026)

**Feito**

- Defeito: nos leitores do Corona Gestão, a peça lida enquanto a anterior ainda era procurada se perdia sem aviso (o Enter era ignorado, os códigos grudavam no campo e o campo era limpo no fim). A maleta podia sair com uma peça a menos no registro.
- Fila de leituras (`nucleo/fila-de-leituras.ts`): o campo fica livre na hora e cada leitura espera a sua vez. Vale para montar a maleta, devolver, acerto, fechamento da maleta, receber compra e contagem do estoque. Na consulta de produto vale a última peça lida.
- Lista "Peças que não entraram": quando outra peça é lida, o código que não entrou continua na tela até entrar ou a dona apagar a lista. Sem internet, a fila para e as que faltavam vão para essa lista.
- Enviar a maleta, confirmar a devolução, concluir o fechamento e fechar a contagem esperam a fila terminar.
- Na montagem, a leitura espera a quantidade digitada ser gravada antes de somar.
- Contagem: "Tentar de novo" depois de falha de internet repete a mesma leitura (mesmo identificador, não soma duas vezes); antes só tirava o aviso.

Apps mudados: Corona Gestão.

## Caminhos que faltavam conferir no programa real (14/12/2026)

Só testes (`testes-e2e/`), com o Electron e a API de teste: nada de código dos programas mudou e nenhuma versão mudou.

**Conferidos na tela e na API:** três peças lidas seguidas na montagem, sem esperar a tela (com o leitor de antes do PR 421 o teste falha); passar a maleta para outro representante; trocar a semana da maleta enviada; escolher outra semana no envio; devolver peças; fechamento da maleta até o fim (falta cobrada do representante); cadastrar representante, cliente (com as três fotos) e semana; ajustar o estoque pela ficha (contando e pela diferença); e a Data do retorno digitada tecla a tecla no Corona Vendas (sem a correção de 14/12 o teste falha: grava outra data).

**Defeito aberto, relatado sem corrigir (estoque e dinheiro):** fechamento de maleta que teve "Devolver peças à dona" antes de fechar. A leitura do fechamento (`ServicoDoFechamentoDaMaleta.ler`) não desconta essas peças do esperado, mas a conclusão desconta. A tela mostra falta a mais e pede uma decisão para peça que não falta; o servidor recusa ("Esta peça não falta na maleta") e a maleta não fecha. No teste: saíram 5 + 5, voltaram 2 + 3, lidos 3 + 1; a tela pede decisão para 6 peças, falta 1. O teste fica marcado com `test.fail` e acusa quando for corrigido.

**Defeito aberto, relatado sem corrigir (leitura no fechamento):** 5 leituras seguidas no fechamento da maleta guardaram 4, em duas rodadas seguidas, sem aviso na lista "Peças que não entraram". A tela inteira é refeita depois de cada leitura gravada (o `key` de `TelaDeRelatorio` em `TelaFechamentoDaMaleta` leva a versão da leitura), e o campo do leitor é trocado no meio da leitura seguinte; a fila de leituras não cobre isso. Digitando a 40 ms por tecla, as 5 entraram. Sem teste no e2e, porque depende do tempo de resposta.

**Ainda sem conferir:** Troca, Reposição, "Perda da loja" no fechamento, peças que voltam depois de fechada, PDF do Corona Vendas e o espanhol nestes caminhos.

**Verificação local (com o PR 421 já na branch):** `npm run typecheck`, `npm run lint`, `npm run format:check`; testes do Corona Gestão (1338) e do Corona Vendas (926, 1 pulado); `npm run e2e` (28 passam, 5 de capturas pulados); `npm run api:test` (2157); `npm run test:duas-pontas -w @corona/testes-sync` (32).

## Fechamento da maleta: devolução antes de fechar e leituras seguidas (14/12/2026)

**Feito** (os dois defeitos que a conferência no programa real tinha deixado abertos)

- API: a leitura do fechamento desconta do esperado as peças que já tinham sido devolvidas à dona antes da conclusão. Antes a tela pedia decisão para peça que não faltava e o servidor recusava a conclusão. A conclusão e o estoque já faziam a conta certa e não mudaram. Sem migração. Especificação §23.10 (v1.48).
- Corona Gestão: a tela do fechamento não é mais refeita a cada peça gravada; só os dados do relatório são buscados de novo (`versao` em `TelaDeRelatorio`). O campo do leitor era trocado no meio da leitura seguinte, e a peça se perdia sem aviso.
- Testes: `FechamentoDaMaletaTest`, `consignado.test.tsx` e o e2e do fechamento com devolução, que agora lê cinco peças seguidas e conclui.

Apps mudados: Corona Gestão e API.

## Últimos caminhos conferidos no programa real (14/12/2026)

Electron e API de teste, só com dados de teste. Sem mudança de versão nem de API.

**Conferidos na tela e na API** (estoque, valores e situação): Troca e Reposição do consignado no Corona Vendas, até o servidor; Reposição de maleta no Corona Gestão, que chega ao computador do representante; fechamento com "Perda da loja" (pede o motivo, não cobra o representante); pagamento de parte da cobrança e desfazer (o caixa entra e sai); peça ainda com a cliente recusada depois de fechada; devolução no acerto, leitura da peça que voltou e estoque; os seis PDFs do Corona Vendas, abertos e conferidos; o PDF do WhatsApp; impressão nos dois programas com impressora fingida e sem impressora; estes caminhos e os da maleta em espanhol.

**Defeitos de tela corrigidos no Corona Vendas** (com teste que falhava antes)

- Sem impressora instalada, o relatório dizia "Nada foi salvo nem impresso". Agora diz que o computador não tem impressora e manda salvar em PDF.
- O aviso da cotação ficava no idioma anterior ao trocar o idioma, até sair da tela.

**Observado, sem corrigir**

- Na janela de abertura do Corona Gestão (1200 de largura), a lista "Todas as maletas" rola um pouco para o lado, nos dois idiomas; os botões continuam à vista. A 1366 não rola.
- No Corona Vendas, um aviso que já está na tela ("Peça lida: ...", "sem impressora") fica no idioma anterior se a pessoa troca o idioma sem sair dela.
- Depois de concluir o fechamento aparecem dois avisos verdes parecidos ("Fechamento concluído em ..." e "Fechamento concluído. ...").

**Só a loja pode testar:** a janela de impressão do Windows e a folha saindo na impressora de verdade (margens, tamanho do papel, quebra de página), o leitor de código de barras, e anexar o PDF no WhatsApp.

**Testes novos:** `testes-e2e/testes/maleta-fechamento-perda-e-voltas`, `vendedor-troca-e-reposicao`, `vendedor-relatorios-em-pdf` e `maleta-espanhol-caminhos`; conferências reutilizáveis em `testes-e2e/conferencias.ts`.

## Pequenos defeitos de tela que tinham sobrado (15/12/2026)

- Corona Gestão: "Todas as maletas" não rola mais de lado na janela de abertura (1200 px). Até 1280 px, "Abrir" e "Imprimir nota" ficam um embaixo do outro; a 1366 px nada muda.
- Corona Gestão: ao concluir o fechamento aparece um aviso só. O da data ("Fechamento concluído em ...") aparece quando a maleta fechada é aberta depois, ou quando o aviso verde sai.
- Corona Vendas: o aviso que já está na tela troca de idioma junto com ela. A tela guarda como ler a frase, não a frase pronta (`mensagens.ts`: `useFrase` e `useMensagem`), e um pedaço de `TEXTOS` guardado numa constante também acompanha o idioma.
- Testes: `consignado.test.tsx` (um aviso só), `telas-do-consignado.test.tsx` (troca de idioma) e `maleta-espanhol-caminhos.test.ts` (lista a 1200 px no programa real).

## Avisos de campo em espanhol e título da coluna presa (15/12/2026)

- Corona Gestão em espanhol: o aviso de cada campo recusado, de todas as áreas, passa a sair em espanhol (`idioma/campos-es.ts`). O teste `campos-em-espanhol.test.ts` lê o código da API e acusa o aviso novo sem tradução.
- Corona Gestão: com uma tabela rolada para o lado, o título "Abrir" (coluna presa) não se embaralha mais com os outros títulos.
- Corona Vendas: o motivo de campo que o servidor junta à frase geral (`comMotivos`) não mudou: as chamadas pela internet que as telas fazem hoje (cotação e foto) não recusam campo.
- Corona Vendas em espanhol: o motivo de um envio não aceito passa a sair pelo código da recusa (`erros-es.ts`), e acompanha a troca de idioma. Sem código conhecido, fica o texto do servidor.

## Envios não aceitos no idioma da tela (15/12/2026)

- Corona Vendas em espanhol: o que foi o envio não aceito ("Venta para Ana") e a frase de quando falta o motivo passam a sair em espanhol, e acompanham a troca de idioma. O computador manda o tipo e o nome do cliente; a tela escreve a frase (`TEXTOS.envio.oQueFoi`).
- Corona Vendas, nos dois idiomas: um envio do consignado não aceito (pedido, reposição, troca, cobrança, pagamento, estornos, nova semana) aparecia como "Conferência da maleta". Agora diz o que é e de qual cliente.

## Revisão geral do Corona Gestão: dinheiro e estoque conferidos valor por valor (15/12/2026)

- Defeito de tela corrigido: no resumo do Caixa, a 1200 px, o valor de "Saídas" aparecia embaixo do rótulo "Entradas". O Caixa era a única tela com rótulos e valores soltos na grade; agora cada par fica junto, como nas outras. Testes: `zz-resumo-do-caixa-alinhado` e `tabelas-largas.test.ts`.
- Testes novos de ponta a ponta, que calculam o esperado à mão e comparam com a tela, a API e o banco (centavos inteiros): `zz-dinheiro-compra-caixa-estorno` (compra em 7 parcelas, pagamento parcial e inteiro, estorno, caixa do dia, compra desfeita), `zz-dinheiro-acerto-comissao-meta` (vendas com desconto e devolução, acerto com comissão pela meta, Real, Dólar e Guarani, estornos), `zz-dinheiro-fechamento-maleta-e-duplo` (fechamento com falta cobrada e perda da loja, cobrança paga em PIX e Guarani, clique duplo e resposta perdida), `zz-dinheiro-exportacoes-iguais-a-tela` (CSV e Excel de 10 relatórios de dinheiro iguais à tela, com os totais). Massa em `testes-e2e/massa-de-dinheiro.ts`. Começam por `zz-` porque mudam a senha da dona e as configurações, e têm de rodar depois dos outros.
- `testes-e2e/apoio.ts`: `chamarApi` aceita resposta vazia.
- Nenhuma diferença de valor encontrada entre tela, API e banco nesses caminhos.

## Revisão geral do Corona Vendas: clique duplo (15/12/2026)

- "Finalizar pedido" e "Abrir semana nova" (e "Começar a semana") ignoram o segundo clique enquanto o primeiro não responde. Antes, o segundo abria outra semana, ou deixava um erro velho na tela do próximo pedido.
- Testes novos de duas pontas: cenários 26 (reposição, troca e remarcar sem internet) e 27 (a dona tira peças antes de o pedido chegar: aceito, com alerta).
- O teste da reposição no programa real tinha limite menor que a espera pelo ciclo de um minuto; agora são 180 s.

## Aviso de custo maior que a venda e de preço zerado (15/12/2026)

- Pedido do Caio: o Corona Gestão avisa quando o custo é maior que o preço de venda ou quando o preço de venda é zero, na ficha da peça, no cadastro rápido, em Receber compra e nas prévias das planilhas de produtos e de compra. Só avisa: a dona pode gravar do mesmo jeito. Custo igual à venda e custo zero não avisam. Sem mudança no servidor.
- Regra em `nucleo/aviso-de-preco.ts` (centavos inteiros). Versões: Corona Gestão 1.2.27 e Corona Vendas 1.3.10.

## Detalhes que faltavam: valores com ponto, relatórios largos e datas depois das 21h (15/12/2026)

- Valor em dinheiro com ponto e 1 ou 2 números ("100.50") passa a valer como vírgula, nos dois programas; com 3 números o ponto é de milhar ("1.500").
- Defeito corrigido na cotação: "1350.5" guaranis virava 13505. Agora vale 1350,5.
- Defeito corrigido nos filtros de relatório (preço e limite): "1.500,00" era ignorado sem avisar.
- Defeito corrigido nas datas depois das 21h: a nota de saída, o relatório do acerto e as listas do Corona Vendas, e a data de envio e de conferência da maleta no Corona Gestão, mostravam o dia seguinte (o dia em UTC). `dataParaTela` agora lê um instante pelo dia de Brasília. Só a tela errava: o que está gravado sempre esteve certo.
- Servidor: o período dos relatórios e da lista do estoque passa a contar o dia de Brasília; antes, o que foi feito depois das 21h caía no dia seguinte.
- O Corona Gestão abre ocupando a tela toda. Relatórios com letra de 15 px (títulos em 14) até 1440 px de largura. Medidos os relatórios com tabela, em português e espanhol, com valores comuns: a 1366 px todos cabem, menos "Acertos por representante e semana" (13 colunas, ainda rola). Com a janela reduzida a 1200 px, uns 12 ainda rolam um pouco. Teste: `zz-relatorios-cabem`.

## Pasta dos PDFs em espanhol e relatório de acertos inteiro na tela (15/12/2026)

- Corona Vendas: a pasta dos PDFs do WhatsApp segue o idioma ("Informes" em espanhol, "Relatórios" em português). PDFs antigos ficam onde estão.
- "Acertos por representante e semana": semana, percentual e cotação aparecem embaixo de outro dado (`embaixoDe` na coluna), com letra de 14 px. Medido a 1366 px com valores de R$ 12.345,67: cabe. PDF, Excel e CSV seguem com as 13 colunas. Este relatório é do acerto antigo: só aparece no menu quando o servidor manda mostrar (ADR-0016, item 15).
- Testes de duas pontas (envio com internet ruim) rodados na 1.3.11: 34 de 34.
- Com a janela do Gestão reduzida a 1200 px, alguns relatórios ainda rolam um pouco.

## Passar a maleta para quem ainda não tem cadastro (16/12/2026)

- Corona Gestão, janela "Passar para outro representante": botão "Registrar representante novo" abre um cadastro curto na própria janela (os mesmos campos, regras e limite da ficha; o limite nunca vem preenchido) e a foto da cédula, opcional, vai para os documentos.
- Antes de salvar, confere cédula e nome na lista de representantes (ativos e desativados). Mesma cédula: só oferece usar aquele cadastro. Mesmo nome: oferece usar ou "É outra pessoa: cadastrar".
- Antes de confirmar aparece o resumo, com o valor enviado e, quando mudou, o valor com os preços de hoje. O servidor passou a devolver `valorComPrecosDeHoje` em `GET /api/dona/remessas/{id}/maleta` (só ADMIN, só preço de venda). Sem migração.
- No fim, tela "Pronto" com o número da maleta nova, o aviso de que a folha antiga não vale e os botões da nota. A senha temporária do Corona Vendas aparece na mesma janela da ficha.
- **Depende do servidor:** publicar o servidor junto com o Corona Gestão; com o servidor antigo o resumo não mostra o valor de hoje. Versões não mudaram.
- Não feito: praça, endereço e outras abas continuam só na ficha do representante.

## Corona Gestão: atualizar antes de entrar (21/12/2026)

- Pedido do Caio: a Lucia ficava em versões antigas (na última vez vista, 15/12, estava na 1.2.25; a publicada era a 1.2.30). Agora, ao abrir, o Corona Gestão pergunta ao servidor se há versão nova antes de mostrar qualquer tela. Havendo, só deixa entrar depois de atualizar: tela com a barra do download e, ao terminar, um único botão "Atualizar" (fecha, instala e abre sozinho). No canto, "Fechar o programa" fecha tudo (com download em andamento, a pergunta de sempre aparece antes).
- Nunca prende ninguém do lado de fora: sem internet, sem resposta em 10 segundos, erro no download ou download parado por 2 minutos, a pessoa entra e a faixa segue como antes. Versão achada depois de entrar continua só na faixa. A tela também desiste sozinha depois de 15 segundos procurando.
- `ServicoDeAtualizacao` (`packages/conexao-segura`) ganhou a opção `conferirAoAbrir` (estado `procurando` e a marca `obrigatoria`); o Corona Vendas não usa a opção e não muda de comportamento. Ponte do Gestão: canal `corona:fechar-programa`. Tela `PortaDaAtualizacao`. Glossário atualizado.
- Corona Gestão 1.2.31. Só vale a partir da versão seguinte a esta: a Lucia ainda recebe a 1.2.31 do jeito antigo (faixa ou ao fechar).
- Verificação local: typecheck, lint, format:check, testes do Corona Gestão (1.381), do Corona Vendas (988) e de `conexao-segura` (70).

## Máscaras nos campos, PR 1 (24/12/2026)

- Celular, cédula, CPF, CNPJ e CEP ganham pontos e espaços enquanto se digita, no Corona Gestão e no Corona Vendas, e aparecem assim nas listas, fichas, relatórios e PDF. A planilha exportada continua como era.
- A máscara é só de tela: valor reconhecido é gravado só com dígitos (e o `+`, se digitado); valor não reconhecido fica como foi digitado; campo não tocado vai igual ao que veio. A máscara nunca impede salvar.
- Busca de telefone, WhatsApp e documento e o aviso de cédula repetida comparam só os dígitos (servidor e programas, inclusive sem internet). Só quando o texto buscado não tem letra. Sem migração.
- Funções em `packages/shared/src/mascaras.ts`; componente `CampoComMascara` em `packages/ui`.
- **Depende do servidor:** publicar o servidor para a busca e o aviso valerem com os programas online. Versões não mudaram.
- Ficou para o PR 2: máscaras de dinheiro e de metas. Fora da tarefa: cotação, datas, porcentagens e o link de WhatsApp sem o zero.

## Máscaras nos campos, PR 2: dinheiro e metas (24/12/2026)

- Campos de dinheiro e as duas metas em Guarani aparecem formatados ao abrir e ao sair do campo: Real e Dólar `1.500,00`, Guarani `5.000.000`. Com o cursor no campo aparece o texto de sempre; o que a tela guarda e envia não mudou. Sem mudança no servidor.
- O ponto é interpretado como antes (PR 433). Texto que não é valor fica como digitado.
- Diferença mantida: a meta de Comissão e meta do acerto aceita `0`; a do consignado não.
- Testes do valor enviado, campo a campo, escritos e rodados no código anterior antes da máscara.
- Corona Gestão 1.2.32 e Corona Vendas 1.3.13.
