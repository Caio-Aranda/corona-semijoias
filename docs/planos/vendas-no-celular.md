# Plano: Corona Vendas no celular (Android)

Issue #412 (conta-2, **crítica**). Este documento é **só o plano**: nenhum código de produção. A decisão de arquitetura está no [ADR-0018](../decisoes/ADR-0018-vendas-no-celular.md), em rascunho. A especificação **não foi editada**: a mudança proposta está na seção 10 e entra depois da aprovação (tarefa C1).

Pedido: as representantes passam a usar o Corona Vendas no celular a partir de ~22/12/2026, Android primeiro. O Corona Gestão continua só no computador. As seções 1 a 9 respondem aos pontos 1 a 9 da issue; o ponto 10 (as tarefas) é a seção 13, no fim.

**Quem usa (suposição deste plano).** A issue diz "as revendedoras". No sistema, **revendedora** é o **Cliente** do consignado, que não acessa o sistema (§23.2, §23.12). Este plano entende que o celular é para **quem já usa o Corona Vendas hoje** (perfil VENDEDOR; na tela, **Representante**). Dar acesso ao Cliente seria outro projeto, com perfil e filtro novos, e não está aqui (dúvida R1).

## Resumo das decisões

| # | Decisão | Por quê |
| --- | --- | --- |
| D1 | Aplicativo Android de verdade (`.apk`), com uma casca nativa fina (Capacitor) que abre **o mesmo React e o mesmo motor** do `apps/seller-app`. Fora da loja, baixado da VPS | Um só código de regras; instalar por um link; dá para fixar o certificado e usar o cofre do Android |
| D2 | O motor roda num **trabalhador** separado da tela; a tela usa as mesmas 15 funções de `window.corona` | Mantém "a tela nunca toca no banco" e as telas não mudam a forma de chamar |
| D3 | Banco local: a **versão WebAssembly da mesma biblioteca** do computador (SQLite3 Multiple Ciphers), mesmo formato SQLCipher 4, com a API síncrona que o motor já usa. **Vale se a prova C0 passar**; senão, banco nativo com motor assíncrono e plano novo | O motor tem 222 consultas síncronas; reescrever para assíncrono é reescrever a parte crítica |
| D4 | As bordas do motor (arquivo, cifra, abertura do banco) viram **portas**; no computador a implementação é o código de hoje | O mesmo miolo roda no Electron, nos testes e no celular |
| D5 | Chave do banco como hoje (embrulhada pela senha, 5 erros bloqueiam), com a cópia de resgate no **Android Keystore** no lugar do DPAPI | Mesma proteção do ADR-0005, com o cofre do aparelho |
| D6 | **Cópia cifrada de cada envio** num arquivo nativo, fora do WebView, apagada só depois da resposta do servidor | Celular cheio pode limpar o armazenamento do WebView; a venda guardada nunca se perde |
| D7 | Mesma regra do certificado fixado (ADR-0009): só a chave pública fixada, atual e reserva | Sem domínio, sem exceção nova |
| D8 | Atualização pelo mesmo canal `/atualizacoes/`, com SHA-512: um toque quando a casca muda; **sem tela de instalação** quando só o conteúdo muda (C8b) | Pessoa leiga, internet ruim, muitas versões por semana |
| D9 | **Um aparelho por pessoa**, como hoje: celular **ou** computador. Passar de um para o outro é a troca que já existe | O banco garante um aparelho ativo; a nota nasce numerada no aparelho |
| D10 | Ler o código pela **câmera** é mais um jeito de preencher o mesmo campo; digitar e o leitor Bluetooth continuam valendo | Nada de regra nova na leitura |
| D11 | A barreira varre o `.apk` e cada pacote de conteúdo antes de publicar | ADR-0003 vale para qualquer pacote do Corona Vendas |

## 1. Como roda no celular

Comparação completa no ADR-0018, item 9. Em uma frase cada:

- **A. Casca nativa fina + mesmo motor (recomendado).** Um `.apk` instalado por link. Dentro dele, as mesmas telas e o mesmo motor. Para a representante: parece um aplicativo comum, funciona sem internet, atualiza quase sozinho. Custo: registrar o pacote na console do Android (regra do Google no Brasil desde 30/09/2026) e manter um projeto Android.
- **B. Aplicativo web instalável (PWA).** Nada para baixar e atualização sempre automática. Mas os dados moram dentro do navegador (um "limpar dados do Chrome" apaga notas ainda não enviadas), o link aberto de dentro do WhatsApp vira outro aparelho vazio, não há cofre do Android, e o certificado fixado no IP deixa de funcionar: exigiria domínio e certificado público (muda o ADR-0009).
- **C. Casca nativa + banco nativo.** O armazenamento mais sólido, ao preço de reescrever o motor para assíncrono. É a reserva se a prova do A falhar.

**O que existe hoje e facilita o A:** só 3 arquivos importam `electron`; `montarCoronaVendas` recebe tudo de fora e já roda no Node nos testes de duas pontas; a tela só fala pela ponte fixa. **O que atrapalha:** o motor usa a API síncrona do banco e 16 arquivos usam `node:fs`, `node:path`, `node:crypto` ou `node:os`.

**Onde o código fica (proposta, dúvida O6):** tudo dentro de `apps/seller-app`, para continuar sendo um aplicativo só:

| Pasta | O que tem |
| --- | --- |
| `src/main/**` | o motor, como hoje, sem `node:*` fora das portas |
| `src/main/portas/` | os contratos (`Arquivos`, `Cripto`, `AbridorDoBanco`) e as implementações do computador (Node) |
| `src/celular/` | a entrada do trabalhador (monta `montarCoronaVendas` com as portas do celular), a ponte por mensagens e as portas do celular |
| `android/` | o projeto Android gerado pelo Capacitor (versionado), com o plugin do cofre e a configuração de rede |
| `src/renderer/**` | as telas, as mesmas, com os ajustes de toque da seção 7 |

## 2. Banco local criptografado e a chave

Hoje (ADR-0005 e `src/main/banco/`): `dados/banco.sqlite` em SQLCipher 4 pelo `better-sqlite3-multiple-ciphers`, WAL e `synchronous=FULL`; chave de 256 bits em `dados/chave.json`, embrulhada pela senha (scrypt N = 2^17, r = 8, p = 1, e AES-256-GCM), com cópia de resgate pelo `safeStorage` (DPAPI); 5 erros seguidos bloqueiam até entrar com internet; fotos de cliente cifradas por chave derivada (HKDF); cópia do arquivo antes de cada migração; banco que não abre vira `.ilegivel`, nunca é apagado.

| Item | Computador (não muda) | Celular |
| --- | --- | --- |
| Biblioteca | `better-sqlite3-multiple-ciphers` | SQLite3 Multiple Ciphers em WebAssembly, no trabalhador |
| Formato do arquivo | SQLCipher 4, chave bruta | **O mesmo** (a prova C0 abre no celular um banco criado no computador) |
| Onde fica o banco | pasta de dados do usuário | armazenamento privado do aplicativo dentro do WebView (OPFS) |
| Diário | WAL, `synchronous=FULL` | o modo sai da C0; `synchronous=FULL` sempre |
| Chave embrulhada pela senha | scrypt e AES-256-GCM | os mesmos, pela porta `Cripto`, com os mesmos vetores de teste |
| Cópia de resgate | DPAPI | **Android Keystore**, chave não exportável |
| `chave.json`, token de renovação, identificador do aparelho | arquivos na pasta de dados | arquivos no armazenamento **nativo** privado do aplicativo (nunca no armazenamento do navegador) |
| Fotos de cliente | arquivos cifrados | iguais, pela porta `Arquivos` |
| Cópia antes de migrar, `.ilegivel`, banco mais novo | como hoje | iguais |
| Disco cheio | transação desfeita, texto do glossário | igual, com o texto dizendo "celular" |
| Pedir a senha | ao abrir | ao abrir **e** ao voltar depois de 15 min em segundo plano |
| Cópia para a nuvem do sistema | não existe | desligada (`allowBackup="false"`) |

Regras que não mudam: migração publicada nunca é editada (a lista de `migracoes.ts` é a mesma nos dois); a outbox não é migrada; chave perdida não gera chave nova sobre banco antigo.

**Novo no celular: a cópia de segurança dos envios** (ADR-0018, item 8). Cada operação da outbox ganha um arquivo nativo cifrado com os mesmos bytes; some só depois da resposta do servidor. Se o banco se perder, o aplicativo pede internet, recomeça o banco, devolve as operações à fila e envia. Reenviar não duplica: a chave de idempotência e os bytes são os mesmos (§10, regra 4).

## 3. O motor de sync no celular

### O que se reaproveita sem mudar

Tudo o que é regra: a outbox e seus tipos e formatos, o lote de 50 operações ou 512 KB, a resposta por item, a ordem push depois pull, o cursor, a regra da `version`, as cópias provisórias, a camada de pendentes de cliente, a fila de fotos (miniatura, depois média), a hora corrigida pelo servidor, o prazo sem internet de 10 dias, a quarentena, o "desligando" e o apagar. São `src/main/sync`, `src/main/local`, `src/main/offline` e `src/main/fotos`. As fórmulas do consignado continuam em `packages/shared/consignado`.

**No servidor não há rota nova de dados.** O celular usa `/api/vendedor/**`, com o `vendedor_id` e o `dispositivo_id` do token.

### O que muda

| Parte | Mudança |
| --- | --- |
| Bordas do motor | `node:fs`, `node:path`, `node:crypto`, `node:os` e `Buffer` saem do miolo e entram pelas portas (tarefa C2). Arquivos afetados: `banco/banco-local.ts`, `banco/chave-do-banco.ts`, `banco/servico-do-banco.ts`, `dispositivo.ts`, `idioma-guardado.ts`, `arquivo-de-texto.ts`, `montagem.ts`, `fotos/cache-de-fotos.ts`, `fotos/fila-de-fotos.ts`, `fotos/fotos-dos-clientes.ts`, `offline/apagar-dados.ts`, `sync/ciclo.ts`, `sync/uuid.ts`, `saida-dos-relatorios.ts`, `seguranca.ts` |
| Onde roda | trabalhador do WebView, no lugar do processo principal |
| Saber se há internet | o aviso de rede do Android é só dica; quem decide continua sendo a rota de saúde (ADR-0013, item 18) |
| Aplicativo em segundo plano | o Android pausa o WebView: o ciclo para e recomeça ao voltar, com o gatilho de "abrir" |
| Aplicativo morto pelo sistema | a transação do banco é atômica; o envio em andamento volta como `JA_RECEBIDO` no reenvio |
| Nota pela metade | hoje mora só na memória da tela; no celular, trocar para o WhatsApp pode matar o aplicativo. Um **rascunho local** (tabela nova só do aparelho, nunca sincronizada) guarda o Novo Pedido e a Cobrança em andamento (tarefa C10) |
| Plataforma do aparelho | o login passa a dizer se é computador ou celular, para a dona ver "Celular da Maria" (seção 8) |

### Troca de aparelho

É o fluxo que já existe (ADR-0013, item 13), com o nome **Trocar aparelho** no lugar de "Trocar computador":

1. A representante instala o Corona Vendas no celular e entra com o login e a senha de sempre.
2. O celular nasce **aguardando liberação**: "Este celular ainda não foi liberado pela dona."
3. A dona libera no Corona Gestão. O aparelho antigo vira **substituído**: ainda envia o que guardou, não recebe nem grava nada novo e, com a fila zerada, apaga os dados.
4. O celular faz a carga inicial e segue a numeração das notas a partir do que o servidor tem.

Conselho que vai no manual: **antes de trocar, abrir o aparelho antigo com internet** até aparecer "Tudo enviado". O que ele enviar depois da troca continua sendo aceito (linha datada de 12/11/2026 do ADR-0013).

### Aparelho perdido ou roubado

- A dona **bloqueia o aparelho** no Corona Gestão. No próximo contato ele recebe a ordem de apagar, manda antes o que aguardava para a quarentena e apaga (primeiro a chave, inclusive a do Keystore).
- Se nunca mais conectar: o banco está cifrado, a chave depende da senha, 5 erros bloqueiam, e depois de 10 dias sem internet nada novo é gravado.
- **O que se perde:** as notas ainda não enviadas daquele aparelho. A defesa é a de hoje: enviar cedo, mostrar quantas aguardam, e o aviso à dona "há 3 dias sem enviar".
- **Diferente do computador:** desinstalar o aplicativo no Android **apaga os dados**. O pacote pede ao sistema para oferecer "manter os dados", o indicador de envios aguardando fica sempre à vista, e o manual avisa para nunca desinstalar com envios aguardando.

## 4. Segurança e a barreira

### O que continua igual

- Permissão por perfil na API; o servidor recalcula totais, comissão e situação; o filtro do pull com lista explícita de colunas; `produtos_custos` fora do pull. **Nada novo sai do servidor**, então o celular não abre caminho novo para custo ou dado de outro vendedor.
- Token de acesso só na memória do motor; token de renovação cifrado pelo cofre; nada em `localStorage`, `sessionStorage`, cookies ou IndexedDB (ADR-0004, item 3).
- Cabeçalhos de versão e de tipo de aplicativo; a API recusa versão muito antiga sem prender envios (ADR-0013, item 17).

### O que é novo no celular

| Risco | Tratamento |
| --- | --- |
| Tela e motor no mesmo WebView (separação de código, não de processo) | o WebView só carrega o pacote local; política de conteúdo do computador; sem `eval`; links de fora abrem no navegador do sistema; inspeção do WebView desligada em produção |
| Celular destravado na mão de outra pessoa | senha ao abrir e depois de 15 min em segundo plano; recomendar bloqueio de tela do aparelho |
| Cópia do aparelho para a nuvem | `allowBackup="false"` |
| Chave de assinatura do `.apk` vazada ou perdida | fora do repositório e da VPS, com cópia guardada pelo responsável; registrada na console do Android |
| Atualização falsa | canal fixado, SHA-512, e o Android só instala por cima com a mesma assinatura |
| Segredo ou dado pessoal no repositório (ele é público) | endereço, impressões digitais e chave de assinatura só em `.env.producao` e em arquivo local; `.env.producao.example` com valores falsos |

### A barreira no Android (ADR-0003, item 4)

1. **Lint:** as regras de hoje já cobrem `apps/seller-app` inteiro, inclusive `src/celular`. O `package.json` continua sem `api-client-dona`.
2. **Pacote final:** `npm run barreira:varrer` aprende a abrir o `.apk` (é um arquivo zip) e varre o conteúdo web e o resto do pacote com os mesmos marcadores de `scripts/marcadores-proibidos.json`. Sem argumentos, passa a achar também o `.apk` mais novo. Mapas de código desligados, como no Windows.
3. **Pacote de conteúdo (C8b):** o script de publicar varre o pacote **antes** de enviar e recusa publicar se achar marcador.
4. **Pastas compartilhadas:** `packages/shared`, `packages/ui` e `packages/conexao-segura` continuam varridas.

Teste novo: um `.apk` de exemplo com um marcador plantado precisa reprovar.

## 5. Instalação e atualização

**Regra do Google (Brasil, desde 30/09/2026).** Para instalar sem o "fluxo avançado", o pacote `br.com.coronasemijoias.vendas` e a chave de assinatura precisam estar registrados na Android Developer Console. Duas formas (dúvida R2): **distribuição limitada** (sem verificação de identidade, até 50 aparelhos, a pessoa aceita um convite) ou **completa** (com verificação de identidade do responsável, sem limite). A §6.2 fala em "dezenas de vendedores, no máximo", então a limitada pode bastar para começar. O que a pessoa vê em cada caminho é conferido na C0.

**Instalar (o que a representante faz):**

1. Recebe da dona um endereço curto da página de instalação.
2. Toca em **Baixar o Corona Vendas**.
3. O Android pergunta se pode instalar; ela confirma (na primeira vez, permite instalar a partir do navegador).
4. Abre, entra com o login e a senha, e espera a dona liberar o celular.

**Atualizar:**

| O que mudou | O que acontece | O que ela faz |
| --- | --- | --- |
| A casca (`.apk`) | o aplicativo baixa o arquivo novo, confere o SHA-512, envia o que aguardava, fecha o banco e abre o instalador do Android | toca em **Atualizar** |
| Só o conteúdo (telas e motor), a partir da C8b | baixa, confere, e troca na próxima abertura; se a versão nova não abrir, volta para a anterior | nada |

Regras herdadas do ADR-0009: só o canal fixado; sem rebaixar versão; o arquivo sobe antes do que anuncia a versão; as 3 últimas versões ficam na VPS; a versão mínima da API só sobe depois que todas atualizaram, e nunca prende envios. Texto: "Há uma versão nova do Corona Vendas. Toque em Atualizar."

**Comandos novos (nomes propostos):** `npm run vendas:empacotar-android` (gera o `.apk` assinado, lendo `apps/seller-app/.env.producao`) e `npm run vendas:publicar-android` (varre, calcula o hash e publica). Rodam na máquina do responsável: o GitHub Actions está bloqueado (dúvida O7).

## 6. Câmera como leitor de código; foto do produto

**Ler o código.** Hoje o código entra por um campo de texto (leitor USB ou digitado) em Novo Pedido, Reposição, Troca e Cobrança. No celular, o mesmo campo ganha três jeitos de preencher, e a regra depois da leitura é a mesma (§23.6 e §23.7):

1. **Câmera:** botão **Ler com a câmera** abre a câmera de trás com uma mira; leu, soma 1 e continua aberta para a próxima peça, com som e vibração. Código que não está na maleta mostra a mensagem de hoje.
2. **Digitar:** o campo continua, com o teclado certo para o código.
3. **Leitor Bluetooth de bolso:** funciona como teclado, sem mudança no aplicativo.

O que a prova C0 mede com **etiquetas de verdade da loja**: se a câmera lê o código pequeno da etiqueta de joia, a que distância e com que luz, e qual leitor (o nativo do Android ou um da web) é mais firme **sem internet**. Se a câmera não ler bem as etiquetas, a recomendação passa a ser o leitor Bluetooth, e a câmera fica como apoio (dúvida L1).

**Proposta à dona (L3):** escolher a peça **tocando na lista da maleta**, com a foto, sem ler o código. Só entra se ela aprovar.

**Foto do produto.** Igual ao computador: toda leitura mostra a foto do cache local; miniatura primeiro, média depois, grande só sob demanda e com internet; **a falta de foto nunca trava** a nota nem o acerto (§20; ADR-0013, item 9). O cache passa pela porta `Arquivos`.

**Foto do cliente e do documento.** `CapturaDeFoto.tsx` já usa a câmera e já reduz para 1600 px. No celular passa a abrir a **câmera de trás** por padrão e a oferecer a câmera do próprio Android (melhor foco e flash). Continuam cifradas no aparelho e só a representante dona do cliente e a dona veem.

**Permissões pedidas:** câmera, e só. Nada de contatos, localização ou arquivos.

## 7. O que muda nas telas

As tabelas já viram cartões abaixo de 720 px (PR #400). Falta:

| Tema | Mudança |
| --- | --- |
| Toque | alvos de pelo menos 48 px; nada que dependa de passar o mouse; **um toque** onde hoje são dois cliques (abrir o acerto da nota na lista de Pedidos) |
| Botão Voltar do Android | volta uma tela; com nota ou acerto em andamento, pergunta antes; na tela inicial, só minimiza |
| Teclado | campos com o teclado certo (número, telefone, valor); o campo em edição sobe para ficar visível; letra de 16 px ou mais nos campos; o botão principal de cada tela fica fixo embaixo |
| Aparelho pequeno | largura mínima de 360 px; áreas seguras (entalhe e barra de gestos); funciona em pé; deitado não quebra |
| Palavras | "este computador" vira "este celular" no celular: cerca de 138 linhas do `seller-app` e os textos do glossário. Os textos passam a receber o aparelho; o glossário ganha a coluna do celular **antes** de usar |
| Indicador de envio | o mesmo, sempre visível no topo |
| Senha | campo com "mostrar a senha", porque no celular se erra mais |
| Atalhos de teclado | continuam só no computador |
| Idiomas | espanhol (padrão) e português, como hoje |

### A folha do relatório no celular

Decisão do responsável de 05/12/2026: uma versão **só para a tela pequena**, sem mudar o papel nem o PDF.

- **Na tela:** os seis relatórios do Corona Vendas (§23.11) ganham uma leitura estreita: cabeçalho em linhas e cada linha da tabela como cartão, com as três moedas como hoje. Os números vêm do mesmo lugar (`packages/shared/consignado` e o banco local).
- **PDF:** continua a folha A4, igual à do computador. Como o Android não tem o "salvar em PDF" do Electron, a C0 escolhe entre gerar o PDF da mesma folha pelo sistema de impressão do Android (preferido: uma folha só, como manda a §23.11) e desenhar o PDF por código.
- **WhatsApp:** no celular o botão abre o **compartilhar do Android com o PDF já anexado** e a mensagem pronta; ela escolhe o WhatsApp e a conversa. Fica mais simples que no computador e continua valendo "nada é enviado sozinho". Sem internet, o PDF fica guardado e a tela avisa.
- **Imprimir:** só se a dona disser que alguém imprime pelo celular (dúvida L2). Na primeira versão do celular ficam **Enviar pelo WhatsApp** e **Guardar o PDF**.

Antes de programar, as telas principais do celular vão à dona em desenho ou captura (§19, "Como garantir que ficou fácil").

## 8. O computador continua igual; computador e celular juntos?

**O computador continua igual.** O instalador do Windows, o banco, o cofre e a atualização não mudam. A troca das bordas por portas (C2) não altera comportamento e é provada pelos testes que já existem.

**Um aparelho por pessoa (proposta para a primeira versão).** Hoje o banco garante um aparelho ativo por usuário, a nota nasce numerada no aparelho (`semana-sequência`, §23.6), só há uma semana aberta por representante e o saldo da maleta é calculado no aparelho. Com dois aparelhos sem internet ao mesmo tempo:

- duas notas nasceriam com o mesmo número;
- a mesma peça poderia sair em duas notas, e uma delas seria recusada depois;
- "Nova semana" poderia ser aberta nos dois.

Por isso a representante usa **o celular ou o computador**, e passa de um para o outro pela troca de aparelho (seção 3). Usar os dois ao mesmo tempo fica fora desta versão e pede ADR próprio (dúvida R4).

**O que o servidor ganha (tarefa C6):** a plataforma do aparelho (`dispositivos.plataforma`, migração nova, vazio nos antigos = computador), informada no login; o Corona Gestão mostra "Computador" ou "Celular" e troca "Trocar computador" por "Trocar aparelho"; os textos que hoje dizem "este computador" ao vendedor saem certos para cada aparelho. A versão do Corona Vendas é uma só nos dois pacotes (a do `package.json`).

## 9. Testes

Regras de dinheiro e de estoque não mudam, então não há fórmula nova para testar. O que precisa de prova é que **o mesmo motor se comporta igual** em cima do banco do celular, e que a casca faz o que promete.

| Camada | O que prova | Como |
| --- | --- | --- |
| Unidade (vitest, como hoje) | o motor não mudou | os testes atuais do `seller-app` passam **sem alteração** depois da C2 |
| Contrato das portas (novo, escrito antes) | banco, arquivo e cifra do celular fazem o mesmo que os do computador | uma só suíte roda contra as duas implementações: transação desfeita inteira, chave errada falha na hora, disco cheio, troca atômica de arquivo, vetores de scrypt, AES-GCM e HKDF |
| Compatibilidade do arquivo | o banco é o mesmo formato | cada `exemplos-do-banco/banco-vN.sqlite` (criado no computador, com envios aguardando) abre no banco do celular, migra e envia sem perder nem duplicar; e o caminho inverso |
| Cópia dos envios (novo, escrito antes) | D6 | banco apagado com 3 envios aguardando: recupera, envia uma vez só, a ordem se mantém; cópia some só depois da resposta; sem internet, não deixa gravar |
| Duas pontas (`testes-sync`) | o caminho inteiro, com rede ruim | um "aparelho celular" (o motor no trabalhador, num Chromium sem janela, contra a API real pelo proxy de rede ruim) entra nos cenários e no estresse curto: queda no meio do envio, relógio errado, troca de aparelho computador → celular, bloqueio com quarentena |
| Barreira | D11 | `.apk` com marcador plantado reprova; o pacote de verdade passa |
| Ponta a ponta das telas | toque, um toque, Voltar, textos do celular | os testes de Playwright que já existem, com a janela em 390 × 844 e o aparelho marcado como celular |
| Servidor | plataforma do aparelho, textos por aparelho | testes de integração com PostgreSQL de verdade, como os demais |
| Atualização | D8 | versão N instalada, N+1 publicada: baixa, confere o hash, recusa hash errado, prepara o banco, instala; conteúdo que não abre volta para o anterior |

### Num Android de verdade

O que só o aparelho prova: instalar pelo link, o cofre do Android, o certificado fixado, a câmera, o compartilhar, a atualização, o sistema matando o aplicativo.

- **Preparar:** Android Studio e SDK no computador do responsável, um celular com a depuração por USB ligada, e etiquetas de verdade da loja. A versão de teste aponta para o servidor de teste.
- **Aparelhos:** pelo menos dois, o mais fraco e antigo que alguma representante tenha e um atual (dúvida R3).
- **Roteiro** (novo, `docs/roteiro-teste-vendas-no-celular.md`, no modelo dos roteiros que já existem): instalar; entrar; ser liberada; receber a maleta; modo avião; Novo Pedido lendo com a câmera; matar o aplicativo no meio; reabrir; acerto; enviar a nota pelo WhatsApp; voltar a internet e ver "Tudo enviado"; relógio errado; pouco espaço; atualizar com envios aguardando; trocar de aparelho nos dois sentidos; bloquear o celular pela Gestão e ver os dados apagados.
- **Autodiagnóstico:** ao abrir, o aplicativo grava no registro local a versão do WebView, se o armazenamento é permanente, se o cofre respondeu e se o certificado fixado conferiu. Serve ao teste e ao suporte; nada de dado pessoal no registro.
- **Teste com uma representante de verdade**, de preferência sem internet, antes de liberar para todas (§19).

## 10. Mudança proposta na especificação

Nada abaixo foi aplicado. Entra na tarefa C1, depois da aprovação, como **v1.47**.

| Seção | Hoje | Proposta |
| --- | --- | --- |
| §16 | "... loja virtual, aplicativo de celular, multiloja ..." | Tirar "aplicativo de celular". Acrescentar: "Corona Vendas para iPhone, Corona Gestão no celular, uso do Corona Vendas em dois aparelhos ao mesmo tempo, envio com o aplicativo fechado e acesso do cliente." |
| §4, última frase | "São dois builds separados, dois instaladores, no mesmo repositório." | "São **dois aplicativos separados**, no mesmo repositório. O Corona Vendas tem dois pacotes do mesmo código, o instalador do Windows e o aplicativo do Android (ADR-0018); nenhum pacote do Corona Vendas leva código da dona, e a barreira vale para os dois." |
| §5, tabela | "Apps desktop: Electron + React + TypeScript (dois instaladores .exe, só Windows)" | Manter, e acrescentar a linha "**Corona Vendas no celular:** Android, casca nativa (Capacitor) com o mesmo React e o mesmo motor (ADR-0018)". Na linha do banco local: "SQLite criptografado (SQLCipher 4), o mesmo formato no computador e no celular". Na linha da atualização: "no Android, arquivo `.apk` e pacote de conteúdo no mesmo canal, fora da loja" |
| §5, desenho | "App do Vendedor: React → SQLite local + outbox" | Igual, com a nota "no computador e no celular" |
| §6.13 | "Roda só em Windows." | "O Corona Gestão roda só em Windows. O Corona Vendas roda em Windows e em Android." |
| §6.15 | "Cada vendedor usa o próprio notebook, um aparelho por vendedor." | "Cada vendedor usa **um aparelho por vez**, computador ou celular. Passar de um para o outro é a troca de aparelho, liberada pela dona." |
| §8 | (não lida nesta tarefa) | Uma linha: no celular, a câmera é um leitor de código; o leitor Bluetooth e a digitação continuam. A C1 confere a seção antes de escrever |
| §10, componentes locais | "motor de sincronização no processo principal do Electron" | "... no processo principal do Electron (computador) ou num trabalhador separado da tela (celular); nos dois, a tela nunca toca no banco" |
| §10, componentes locais | (não tem) | "No celular, cada operação da outbox tem uma cópia cifrada fora do banco, apagada só depois da resposta do servidor (ADR-0018, item 8)." |
| §10, limitações | "Uma maleta é vinculada a um dispositivo." | Igual, mais: "O dispositivo pode ser um computador ou um celular." |
| §10, testes obrigatórios | lista atual | Acrescentar: "banco criado no computador aberto no celular e o inverso; troca de aparelho entre computador e celular; banco do celular perdido com envios aguardando" |
| §11, banco local | "notebook de vendedor pode ser perdido ou roubado ... segunda proteção pelo DPAPI do Windows ..." | "o aparelho do vendedor (notebook ou celular) ... segunda proteção pelo cofre do sistema (DPAPI no Windows, Android Keystore no celular) ...". Acrescentar: "No celular, a senha é pedida também ao voltar depois de 15 minutos em segundo plano, e a cópia do aparelho para a nuvem fica desligada." |
| §11, assinatura | "Assinatura de código do instalador (certificado) ..." | Acrescentar: "O aplicativo do Android é assinado por uma chave guardada fora do repositório e do servidor, e registrado na console do Android." |
| §19, princípio 8 | "Mouse e leitor de código de barras são os principais meios de entrada ..." | Acrescentar: "No celular, o toque e a câmera." |
| §19, princípio 11 | texto de conexão | Acrescentar: "Os textos dizem 'este computador' ou 'este celular' conforme o aparelho." |
| §20 | (não lida nesta tarefa) | Sem mudança de regra; a C1 confere se algum texto diz "computador" |
| §23.6, item 1 | "nasce sozinho no computador do representante (um aparelho por representante, §6 item 15 ...)" | "... no aparelho do representante (um aparelho por vez, §6 item 15 ...)" |
| §23.9 | "... gerado no computador" | "... gerado no aparelho" |
| §23.11, "Como saem" | PDF numa pasta, mostrar a pasta e abrir `wa.me` | Manter para o computador e acrescentar: "No celular, a folha tem uma leitura estreita na tela; o PDF é a mesma folha A4; **Enviar pelo WhatsApp** abre o compartilhar do Android com o PDF anexado e a mensagem pronta. Nada é enviado sozinho." |
| §22 | histórico | Linha v1.47 com o resumo acima |
| `docs/glossario-interface.md` | textos com "computador" | Coluna ou linha do celular para cada texto que cita o aparelho; "Trocar aparelho" |
| ADR-0003, ADR-0004, ADR-0005, ADR-0009, ADR-0013 | falam em Electron, `safeStorage`, computador | Não se reescrevem: cada um ganha uma linha datada apontando para o ADR-0018 |

Observação: o cabeçalho da especificação ainda diz "Versão 1.38", e o índice de `docs/decisoes/README.md` não tem a linha do ADR-0017. A C1 acerta os dois (este PR só acrescenta a linha do 0018 ao índice).

## 11. Dúvidas

Cada uma tem o padrão seguro que o plano já assumiu.

### Da orquestradora

| # | Dúvida | Padrão assumido |
| --- | --- | --- |
| O1 | Aceitar "prova primeiro, com critério de corte" (C0) e a reserva C (banco nativo) se a prova falhar? | Sim |
| O2 | A C2 mexe em código crítico do computador (`chave-do-banco.ts`, `banco-local.ts`, fotos cifradas) sem mudar comportamento. Aceitar, em vez de um segundo motor só para o celular? | Sim, com os testes atuais passando sem alteração |
| O3 | A cópia de segurança dos envios (D6) entra já na primeira versão do celular? | Sim |
| O4 | Se o scrypt N = 2^17 passar de 3 s no celular mais fraco, pode reduzir? Até quanto? | Não reduz sem decisão; a C0 traz a medida |
| O5 | Pedir a senha de novo depois de 15 min em segundo plano? | 15 min |
| O6 | O projeto Android fica em `apps/seller-app/android` ou num workspace novo? | Em `apps/seller-app` |
| O7 | Com o Actions bloqueado, o `.apk` é gerado e conferido só na máquina do responsável (Android Studio, SDK). Algum passo no CI? | Só local, com a barreira antes de publicar |
| O8 | Texto por aparelho nas mensagens que vêm do servidor: o servidor escolhe pela plataforma do aparelho, ou o aplicativo troca pelo código do erro? | O aplicativo troca pelo código; o servidor só onde não há código |

### Do responsável (Caio)

| # | Dúvida | Padrão assumido |
| --- | --- | --- |
| R1 | "Revendedoras" na issue são as **representantes** que já usam o Corona Vendas, e não os Clientes do consignado? | São as representantes |
| R2 | Registro na Android Developer Console: distribuição **limitada** (sem verificar identidade, até 50 aparelhos) ou **completa** (com a sua identidade)? Quem guarda a chave de assinatura? | Limitada para começar; a chave fica com você, fora do repositório e da VPS |
| R3 | Quais celulares as representantes têm (modelo e versão do Android)? Quantos? Do lado do Brasil ou do Paraguai? | A C0 precisa de pelo menos o mais fraco deles |
| R4 | Na primeira versão, cada pessoa usa **o celular ou o computador**, trocando pela Gestão. Alguém precisa dos dois ao mesmo tempo? | Um por vez |
| R5 | Mantém IP com certificado fixado no celular (sem domínio)? | Sim; domínio só se a C0 não conseguir fixar |
| R6 | 22/12 como **piloto com 1 ou 2 representantes**, e o resto depois? Pela conta da seção 13, a primeira versão completa não cabe em 14 dias | Piloto em 22/12 se a C0 passar até 11/12 |
| R7 | Tem Android Studio e um celular de teste? | Necessário para a C0 |

### Da dona (Lucia)

| # | Dúvida | Padrão assumido |
| --- | --- | --- |
| L1 | Qual é o código de barras da etiqueta da joia e o tamanho? As representantes aceitam um leitor Bluetooth de bolso se a câmera não ler bem? | A C0 testa com etiquetas de verdade; a câmera entra e o leitor é recomendado |
| L2 | Só com o celular, sem impressora: a Nota de saída e o Relatório do acerto vão só pelo WhatsApp? A assinatura da nota continua no papel? | Vão pelo WhatsApp; assinatura na tela fica fora |
| L3 | Pode escolher a peça tocando na lista da maleta, com a foto, sem ler o código? | Não entra sem aprovação |
| L4 | O celular começa em espanhol, como o computador? | Sim |

## 12. O que fica de fora

iPhone; Corona Gestão no celular; dois aparelhos ao mesmo tempo para a mesma pessoa; enviar com o aplicativo fechado; desbloqueio por digital no lugar da senha (bom candidato para depois: a chave do Keystore pode exigir a digital); assinatura do cliente na tela; publicar na Play Store; acesso do cliente; baixar fotos médias só no Wi-Fi.

## 13. Tarefas, na ordem

Modelo: **crítica** = plano em Opus alto e código em Sonnet médio; o resto em Sonnet médio. Tamanho: **P** (até meia sessão), **M** (uma sessão), **G** (duas ou mais). Cada tarefa é uma issue, uma branch e um PR em rascunho até passar tudo localmente (Actions bloqueado). Em tarefa crítica, os testes vêm primeiro.

| # | Tarefa | O que entrega | Crítica | Modelo | Tam. |
| --- | --- | --- | --- | --- | --- |
| C0 | **Prova no aparelho** (descartável, em `spikes/vendas-android/`, fora dos workspaces, como a do ADR-0005) | Medidas no celular de verdade: banco cifrado em WebAssembly abrindo um banco do computador; aplicativo morto 50 vezes; tempos de carga; armazenamento permanente; scrypt; Android Keystore; certificado fixado aceitando e recusando; instalar pelo link com o registro na console; atualizar o `.apk`; câmera lendo etiquetas reais; PDF e compartilhar; Android e WebView mínimos. Termina com uma linha datada no ADR-0018: **segue** ou **vai para a reserva C** | Sim | Código Sonnet médio; a conclusão é revista pela orquestradora | G |
| C1 | Especificação e ADR | Aplica a seção 10 (v1.47), o glossário do celular, as linhas datadas nos ADRs 0003, 0004, 0005, 0009 e 0013, o índice dos ADRs; ADR-0018 de Proposto para Aceito pelo responsável | Não | Sonnet médio | P |
| C2 | **Portas do computador** (sem mudança de comportamento) | `Arquivos`, `Cripto` e `AbridorDoBanco` com as implementações do Node; miolo sem `node:*`, `Buffer` nem import direto do banco; regra de lint; todos os testes atuais, as duas pontas e o estresse curto passando **sem alteração**; pacote do Windows varrido pela barreira | Sim | Plano Opus alto, código Sonnet médio | G |
| C3 | **Banco e portas do celular** | Suíte de contrato das portas (escrita antes, rodando contra as duas implementações); adaptador do banco em WebAssembly; `Arquivos` e `Cripto` do celular; teste de compatibilidade com cada `exemplos-do-banco` | Sim | Plano Opus alto, código Sonnet médio | G |
| C4 | **Casca Android** | Projeto Capacitor em `apps/seller-app/android`; entrada do trabalhador e ponte por mensagens com a validação do lado do motor; cofre no Android Keystore; rede com o certificado fixado; `.env.producao` e exemplo; política de conteúdo, `allowBackup="false"`, inspeção desligada; `vendas:empacotar-android`. Resultado: abre, entra, recebe a maleta e funciona sem internet | Sim | Plano Opus alto, código Sonnet médio | G |
| C5 | **Barreira no Android** | `barreira:varrer` abre e varre o `.apk`; teste com marcador plantado; documentação do comando no CLAUDE.md | Sim | Plano Opus alto, código Sonnet médio | M |
| C6 | Plataforma do aparelho no servidor e na Gestão | Migração nova (`dispositivos.plataforma`); login informa a plataforma; Gestão mostra "Computador" ou "Celular" e "Trocar aparelho"; textos por aparelho; testes de integração. Pode andar em paralelo com a C2 e a C3 | Não | Sonnet médio | M |
| C7 | **Cópia de segurança dos envios** | D6: gravação, limpeza depois da resposta, recuperação com internet, bloqueio de gravação sem internet; testes escritos antes | Sim | Plano Opus alto, código Sonnet médio | M |
| C8 | **Instalar e atualizar** | Página de instalação e pasta de atualizações na VPS (`deploy/`); `vendas:publicar-android` (varre, hash, arquivo antes do anúncio, 3 últimas); conferência e download no aplicativo com SHA-512; preparo do banco antes de instalar; teste de versão N para N+1 e de hash errado | Sim | Plano Opus alto, código Sonnet médio | G |
| C9 | **Duas pontas com o celular** | "Aparelho celular" nos cenários e no estresse curto de `testes-sync`; troca computador → celular e celular → computador; bloqueio com quarentena | Sim | Plano Opus alto, código Sonnet médio | G |
| C10 | Telas no toque | Alvos, um toque, botão Voltar, teclado, áreas seguras, textos "este celular", senha depois de 15 min, "mostrar a senha"; testes de ponta a ponta em 390 × 844. Desenhos à dona antes | Não | Sonnet médio | G |
| C11 | Rascunho da nota e do acerto | Tabela local só do aparelho (migração local nova, com o teste de migração e um `exemplos-do-banco` novo); Novo Pedido e Cobrança voltam de onde pararam | Não | Sonnet médio | M |
| C12 | Câmera como leitor | Botão **Ler com a câmera** nas quatro telas, leitura contínua, som e vibração; câmera de trás na foto do cliente; (se a L3 for aprovada) escolher a peça na lista | Não | Sonnet médio | M |
| C13 | Relatórios no celular | Leitura estreita dos seis relatórios; PDF da mesma folha A4; **Enviar pelo WhatsApp** pelo compartilhar; **Guardar o PDF** | Não | Sonnet médio | G |
| C14 | Entrega | Roteiro de teste no celular executado e registrado; manual da representante (instalar, atualizar, trocar de aparelho, celular perdido, nunca desinstalar com envios aguardando); `docs/entrega-corona-vendas.md` e `docs/PROGRESSO.md` | Não | Sonnet médio | M |
| C8b | **Atualizar o conteúdo sem reinstalar** | Pacote de conteúdo com SHA-512, troca na abertura, volta para o anterior se não abrir, barreira antes de publicar. Depois do primeiro uso | Sim | Plano Opus alto, código Sonnet médio | M |

**Ordem e o que pode andar junto.** C0 → aprovação → C1 → C2 → C3 → C4 com C5 → C7 → C9 → C8 → C14. A C6 anda junto com a C2 e a C3 (só servidor e Gestão). As de tela (C10 a C13) começam depois da C4 e andam juntas, uma por sessão. A C8b fica para depois do primeiro uso.

**Piloto de 22/12 (se a C0 passar até 11/12):** C1 a C9, mais a C10 no essencial e a C14, instalando o `.apk` em 1 ou 2 celulares. As tarefas C11, C12 e C13 entram nas semanas seguintes; até lá, no celular, o código é digitado ou lido por leitor Bluetooth e os relatórios são lidos na tela do jeito que estão. São nove tarefas, sete delas críticas e cinco de tamanho G: **o prazo é apertado**, e a primeira coisa a ceder, se faltar tempo, é a data do piloto, não a C7 nem a C9.

**Nenhum código do celular chega a uma representante antes de:** C5 (barreira) passando no `.apk`, C7 e C9 passando, e o roteiro da C14 executado num aparelho de verdade.
