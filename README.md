<div align="center">

<img alt="Corona Semijoias: sistema para semijoias consignadas, com o Corona Gestão no computador e o Corona Vendas no celular" src="docs/readme/capa.png" width="100%">

<br>

**Dois aplicativos e uma API para semijoias consignadas:** a dona cuida da loja no **👑 Corona Gestão** e as revendedoras vendem pelo **👜 Corona Vendas**, que funciona mesmo sem internet.

<br>

[![Java](https://img.shields.io/badge/Java_21-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](https://openjdk.org)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot_4-6DB33F?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL_18-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Flyway](https://img.shields.io/badge/Flyway-CC0200?style=flat-square&logo=flyway&logoColor=white)](https://flywaydb.org)
[![Electron](https://img.shields.io/badge/Electron-47848F?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org)
[![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![SQLite](https://img.shields.io/badge/SQLCipher-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://www.zetetic.net/sqlcipher/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com)
[![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev)

[Sobre](#-sobre-o-projeto) ·
[Corona Gestão](#-corona-gestão-o-programa-da-dona) ·
[Corona Vendas](#-corona-vendas-o-programa-das-revendedoras) ·
[Arquitetura](#-arquitetura) ·
[Como executar](#-como-executar) ·
[Testes](#-testes) ·
[Documentação](#-documentação)

</div>

---

## 💎 Sobre o projeto

A **Corona Semijoias** trabalha com **consignado**: a loja entrega uma **maleta** de peças a cada revendedora, ela vende para as suas clientes durante a semana e, no **acerto**, devolve o que sobrou e paga o que vendeu. O sistema acompanha esse caminho inteiro, peça por peça, com **dois aplicativos separados**:

<table>
<tr>
<td width="50%" valign="top">

### 👑 Corona Gestão

**O programa da dona.** Fica no computador da loja, sempre conectado. Nele a dona cadastra os produtos, monta e envia as maletas, faz o acerto e vê o financeiro e os relatórios.

[Ver as telas ↓](#-corona-gestão-o-programa-da-dona)

</td>
<td width="50%" valign="top">

### 👜 Corona Vendas

**O programa das revendedoras.** Cada uma usa o seu, com os seus dados. **Funciona sem internet**: vende, cobra e cadastra clientes, e **envia tudo sozinho** quando a conexão volta.

[Ver as telas ↓](#-corona-vendas-o-programa-das-revendedoras)

</td>
</tr>
</table>

Por trás dos dois há uma **API** única, que guarda os dados, confere as permissões e **recalcula totais, parcelas e comissões** antes de gravar. As telas falam a língua da loja (maleta, acerto, revendedora, cliente) e aparecem em **espanhol ou português**. Os valores são gravados em **Real** e mostrados também em **Dólar** e **Guarani**, pela cotação do dia.

> As telas deste README usam **dados de exemplo** ("Dona dos Testes", "Ana Ejemplo", peças "EJ-001"...). Nenhum dado de cliente real aparece neste repositório.

## 👑 Corona Gestão: o programa da dona

O Corona Gestão é o centro da loja. Tudo o que a revendedora vende chega aqui, e é aqui que a dona fecha a semana.

- **Produtos** com foto, código da etiqueta, categoria e fornecedor; importação por planilha e de fotos em lote
- **Estoque central** com entrada de compras e histórico de cada movimento
- **Armar maleta** lendo as peças com o leitor de código de barras, e imprimir a nota
- **Painel da semana**: o que foi enviado, devolvido e vendido, revendedora por revendedora
- **Fechamento da maleta** com conferência das peças e do dinheiro
- **Revendedoras** com limite, restrições, comissão por meta e praça
- **Relatórios** de vendas, ranking, curva ABC e financeiro
- **Conferência diária**: compara estoque, maletas e dinheiro e avisa quando algo não fecha

<table>
<tr>
<td width="50%">
<img alt="Tela inicial do Corona Gestão" src="docs/readme/gestao-inicio.webp">
<p align="center"><b>Início</b><br><sub>Atalhos do dia, resumo da semana e cotação</sub></p>
</td>
<td width="50%">
<img alt="Lista de produtos" src="docs/readme/gestao-produtos.webp">
<p align="center"><b>Produtos</b><br><sub>Foto, código, categoria e preço de cada peça</sub></p>
</td>
</tr>
<tr>
<td width="50%">
<img alt="Lista de maletas" src="docs/readme/gestao-maletas.webp">
<p align="center"><b>Maletas</b><br><sub>Valor em Real, Dólar e Guarani</sub></p>
</td>
<td width="50%">
<img alt="Armar maleta" src="docs/readme/gestao-montar-maleta.webp">
<p align="center"><b>Armar maleta</b><br><sub>Separar as peças com o leitor de código</sub></p>
</td>
</tr>
<tr>
<td width="50%">
<img alt="Painel da semana" src="docs/readme/gestao-painel-da-semana.webp">
<p align="center"><b>Painel da semana</b><br><sub>Enviado, devolvido e vendido por revendedora</sub></p>
</td>
<td width="50%">
<img alt="Relatórios de vendas" src="docs/readme/gestao-relatorios.webp">
<p align="center"><b>Relatórios</b><br><sub>Vendas, rankings e financeiro</sub></p>
</td>
</tr>
</table>

## 👜 Corona Vendas: o programa das revendedoras

O Corona Vendas vai com a revendedora para onde ela for. **Não precisa de internet para funcionar**: cada venda fica guardada no próprio computador, criptografada, e é **enviada sozinha** à loja quando a conexão volta. A revendedora vê só os próprios dados, **nunca o preço de custo** nem as outras revendedoras.

- **Gerenciamento semanal**: os pedidos da semana e os atalhos de tudo
- **Novo pedido**: escolher a cliente e ler as peças que saem da maleta
- **Cobrança**: receber as peças devolvidas e o pagamento, à vista ou em parcelas
- **Reposição** e **troca** de peças
- **Clientes** com foto, documento e o que cada uma deve
- **Maleta**: quantas peças saíram, voltaram e ainda estão disponíveis
- **Tela estreita**: as listas viram cartões quando a janela é pequena

<table>
<tr>
<td width="50%">
<img alt="Tela principal do Corona Vendas" src="docs/readme/vendas-inicio.webp">
<p align="center"><b>Gerenciamento semanal</b><br><sub>Os pedidos da semana e os atalhos</sub></p>
</td>
<td width="50%">
<img alt="Novo pedido" src="docs/readme/vendas-venda.webp">
<p align="center"><b>Novo pedido</b><br><sub>Escolher a cliente e ler as peças</sub></p>
</td>
</tr>
<tr>
<td width="50%">
<img alt="Cobrança" src="docs/readme/vendas-acerto.webp">
<p align="center"><b>Cobrança</b><br><sub>Peças devolvidas e forma de pagamento</sub></p>
</td>
<td width="50%">
<img alt="Clientes" src="docs/readme/vendas-clientes.webp">
<p align="center"><b>Clientes</b><br><sub>Quem são e quanto cada uma deve</sub></p>
</td>
</tr>
<tr>
<td width="50%">
<img alt="Maleta da revendedora" src="docs/readme/vendas-maleta.webp">
<p align="center"><b>Maleta</b><br><sub>Peças enviadas, com clientes, vendidas e disponíveis</sub></p>
</td>
<td width="50%">
<img alt="O Corona Vendas em tela estreita: tela principal, novo pedido e cobrança" src="docs/readme/vendas-tela-estreita.webp">
<p align="center"><b>Em tela estreita</b><br><sub>As mesmas telas, com as listas em cartões</sub></p>
</td>
</tr>
</table>

## 🔒 Cuidados que o sistema toma

- **Dinheiro sem erro de arredondamento:** todo valor é gravado com duas casas decimais exatas, nunca como número "quebrado".
- **Nada se apaga:** vendas, pagamentos e movimentos de maleta não são alterados nem apagados; um erro se corrige com um **estorno**, e o histórico fica completo.
- **O servidor confere tudo:** os aplicativos mostram os valores, mas é a API que recalcula totais, parcelas e comissões antes de gravar.
- **Dois instaladores separados:** o Corona Vendas não leva nenhum código da dona. Uma verificação automática (`npm run barreira:varrer`) confere isso no pacote pronto.

## 🧱 Arquitetura

```mermaid
flowchart LR
    G["👑 Corona Gestão<br/>(sempre online)"] -- HTTPS --> API["⚙️ API Spring Boot<br/>Java 21 + Flyway"]
    V["👜 Corona Vendas<br/>SQLite criptografado"] -- "sincroniza quando<br/>tem internet" --> API
    API --> DB[("🗄️ PostgreSQL")]
```

Os aplicativos **nunca acessam o banco direto**, só a API. No Corona Vendas, cada venda fica primeiro no banco local (SQLCipher) e numa fila de envio; o motor de sincronização manda a fila quando há internet e traz de volta o que mudou, sem perder nem repetir registros.

| Camada                    | Tecnologias                                | Destaques                                                                          |
| ------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| **Aplicativos**           | Electron, React, TypeScript, electron-vite | Dois instaladores separados para Windows, com atualização automática               |
| **Corona Vendas offline** | SQLite com SQLCipher, fila de envio        | Funciona dias sem internet; dados criptografados no computador                     |
| **API**                   | Java 21, Spring Boot 4, Flyway, OpenAPI    | Permissões validadas no servidor, mensagens de erro em português simples           |
| **Banco**                 | PostgreSQL 18                              | Valores em `NUMERIC(14,2)`, datas em UTC, IDs UUID, exclusão lógica (`deleted_at`) |
| **Servidor**              | Docker Compose, Nginx, HTTPS               | Backup e restauração documentados                                                  |

### Decisões de projeto

As decisões importantes ficam registradas como ADRs em [docs/decisoes/](docs/decisoes/README.md). Algumas delas:

- **Tudo em Real**, com Dólar e Guarani só na tela, pela cotação do dia do lançamento ([ADR-0006](docs/decisoes/ADR-0006-moedas-e-cotacao.md)).
- **Código da peça livre**: código da loja, do fornecedor ou EAN-13 ([ADR-0007](docs/decisoes/ADR-0007-codigos-das-etiquetas.md)).
- **Separação Gestão × Vendas** em dois pacotes ([ADR-0003](docs/decisoes/ADR-0003-separacao-gestao-vendas.md)).
- **Sincronização e uso sem internet** ([ADR-0013](docs/decisoes/ADR-0013-sincronizacao-e-offline.md)).
- **Consignado ao cliente final** ([ADR-0016](docs/decisoes/ADR-0016-consignado-ao-cliente.md)).

## 🗂️ Estrutura do repositório

```text
corona-semijoias/
├── apps/
│   ├── owner-app/          # Corona Gestão (Electron + React; só online)
│   └── seller-app/         # Corona Vendas (Electron + React; funciona offline)
├── backend/                # API Spring Boot (Maven wrapper em backend/mvnw)
├── packages/
│   ├── ui/                 # componentes de interface compartilhados
│   ├── shared/             # validações e formatadores compartilhados
│   └── conexao-segura/     # conexão HTTPS dos aplicativos
├── testes-e2e/             # testes de ponta a ponta (Playwright + Electron)
├── testes-sync/            # o motor do Corona Vendas contra a API real, com rede ruim
├── infra/postgres/         # papéis do banco de desenvolvimento
├── deploy/                 # arquivos do servidor de produção
├── scripts/                # auxiliares dos comandos npm
├── docs/                   # especificação, glossário, decisões (ADRs) e progresso
└── docker-compose.yml      # PostgreSQL de desenvolvimento
```

## 🚀 Como executar

### Pré-requisitos

Versões fixadas no [ADR-0001](docs/decisoes/ADR-0001-stack-e-versoes.md):

- **Node.js 26.13** (o arquivo `.nvmrc` indica a versão) e **npm 11.20**
- **JDK 21** (Temurin)
- **Docker Desktop**

### 1. Preparar o computador

```bash
npm run setup
```

Faz tudo de uma vez no primeiro uso: confere Node, Java 21 (e se `JAVA_HOME` aponta para ele) e Docker, roda `npm ci`, cria o `.env` com senhas e chaves de desenvolvimento geradas (nunca sobrescreve um `.env` que já existe) e sobe o banco. Pode rodar de novo sem estragar nada.

### 2. Subir a API

```bash
npm run api:run
```

A API sobe em `http://localhost:8080` com o perfil `dev`, aplica as migrações e liga a documentação:

- Swagger: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI: `http://localhost:8080/v3/api-docs/dona` e `http://localhost:8080/v3/api-docs/vendedor`
- saúde: `http://localhost:8080/actuator/health`

Em desenvolvimento, a API cria uma revendedora de teste (variáveis `DEMO_VENDEDOR_*` do `.env`) para entrar no Corona Vendas. Fora do perfil `dev`, o Swagger fica desligado.

### 3. Abrir os aplicativos

```bash
npm run owner:dev     # Corona Gestão
npm run seller:dev    # Corona Vendas
```

O passo a passo do Corona Gestão está em [apps/owner-app/README.md](apps/owner-app/README.md).

<details>
<summary><b>🗄️ Banco de desenvolvimento</b></summary>

<br>

O PostgreSQL 18.6 roda num container do Docker, acessível só neste computador (`127.0.0.1`).

| Comando            | O que faz                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `npm run db:up`    | Sobe o banco e espera ficar saudável. Na primeira vez cria os usuários e o schema `corona` |
| `npm run db:down`  | Para o banco **sem apagar** os dados                                                       |
| `npm run db:reset` | **Apaga todos os dados de desenvolvimento** e recria o banco do zero                       |

Há três usuários do banco com nomes diferentes: administrador, migrações (`DB_MIGRACAO_USER`, dono do schema) e aplicação (`DB_APP_USER`, que lê, insere e atualiza, mas não apaga linhas nem cria tabelas). Se a porta 5432 já estiver em uso, troque `DB_PORT` no `.env`.

> [!WARNING]
> **Nas senhas do `.env`, não use `$`, `\` nem aspas.** O Docker Compose lê `$` como início de variável e a senha chega cortada ao banco, sem nenhum erro. Use só letras, números e `-` `_` `.`.

</details>

<details>
<summary><b>🔐 Login, tokens e senha da dona</b></summary>

<br>

A API precisa, no `.env`:

- `JWT_CHAVE_ATUAL_ID` e `JWT_CHAVE_ATUAL`: a chave que assina os tokens (gere com `openssl rand -base64 32`; o comando do PowerShell está no `.env.example`);
- `SESSAO_SEGREDO_RENOVACAO`: o segredo dos tokens de renovação (sessão de 30 dias), **diferente** das chaves do token;
- `CORONA_PROXIES_CONFIAVEIS` (opcional): o endereço do Nginx na frente da API, usado no limite de tentativas;
- `ADMIN_NOME`, `ADMIN_LOGIN` e `ADMIN_SENHA`: a conta da dona, criada só na primeira subida sem administrador no banco.

Para testar no Swagger: `POST /api/auth/login`, copie o `tokenDeAcesso` e use o botão **Authorize**. A conta inicial nasce com troca de senha obrigatória (`POST /api/auth/trocar-senha`). Depois de 5 erros seguidos do mesmo usuário no mesmo endereço, o login fica bloqueado por 15 minutos.

Se a dona esquecer a senha e não houver outro administrador: `npm run api:redefinir-senha -- <login>` em desenvolvimento, e o passo a passo de produção em [docs/redefinir-senha-da-dona.md](docs/redefinir-senha-da-dona.md).

</details>

<details>
<summary><b>📦 Instaladores e publicação</b></summary>

<br>

| Comando                                                | O que faz                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `npm run owner:empacotar` / `vendas:empacotar`         | Gera o instalador de produção ([ADR-0009](docs/decisoes/ADR-0009-implantacao-certificado-atualizacao-e-backup.md)) |
| `npm run owner:publicar` / `vendas:publicar`           | Publica a versão nova no servidor                                                                                  |
| `npm run seller:empacotar` + `npm run barreira:varrer` | Confere que o pacote do Corona Vendas não leva código da dona                                                      |

</details>

## 🧪 Testes

| Tipo                                                            | Onde                   | Como rodar                                                  |
| --------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------- |
| **API** (JUnit + Testcontainers, PostgreSQL de verdade)         | `backend/src/test`     | `npm run api:test`                                          |
| **Aplicativos e pacotes** (Vitest)                              | `apps/*`, `packages/*` | `npm test --workspaces --if-present`                        |
| **Ponta a ponta** (Playwright + Electron, banco e API isolados) | `testes-e2e/`          | `npm run e2e`                                               |
| **Sincronização** (vários computadores e rede ruim)             | `testes-sync/`         | `npm run test:duas-pontas -w @corona/testes-sync`           |
| **Qualidade do código**                                         | todo o repositório     | `npm run lint`, `npm run typecheck`, `npm run format:check` |

Os testes da API, de ponta a ponta e da sincronização **precisam do Docker Desktop aberto**. Detalhes em [backend/README.md](backend/README.md), [testes-e2e/README.md](testes-e2e/README.md) e [testes-sync/README.md](testes-sync/README.md).

> [!NOTE]
> Os workflows do GitHub Actions (`.github/workflows/`) rodam lint, testes, migrações e auditoria de dependências. **Não se faz merge com verificação vermelha.**

## 📚 Documentação

| Documento                                              | Conteúdo                                         |
| ------------------------------------------------------ | ------------------------------------------------ |
| [Especificação](docs/ESPECIFICACAO.md)                 | Regras de negócio, telas e fases de entrega      |
| [Decisões (ADRs)](docs/decisoes/README.md)             | Por que cada escolha técnica foi feita           |
| [Glossário da interface](docs/glossario-interface.md)  | As palavras usadas nas telas                     |
| [Progresso](docs/PROGRESSO.md)                         | O que já foi entregue, fase a fase               |
| [Restauração de backup](docs/restauracao-de-backup.md) | Como voltar um backup sem perder a sincronização |

## 👨‍💻 Autor

Desenvolvido por **Caio Aranda** para a Corona Semijoias.

[![GitHub](https://img.shields.io/badge/GitHub-Caio--Aranda-181717?style=flat-square&logo=github)](https://github.com/Caio-Aranda)

<div align="center">
<br>
<sub>Feito com ☕ e muitas maletas conferidas peça por peça.</sub>
</div>
