# ADR-0018: Corona Vendas no celular (Android)

- **Status:** Proposto (rascunho de 08/12/2026, issue #412). Só o plano: nenhum código de produção. A decisão do item 3 (banco local) **depende de uma prova no aparelho de verdade** (tarefa C0 do plano); se a prova falhar, vale a alternativa escrita no item 9 e este ADR é corrigido com uma linha datada, como no ADR-0009
- **Data:** 08/12/2026
- **Tarefas que implementam:** C0 a C14 de [`docs/planos/vendas-no-celular.md`](../planos/vendas-no-celular.md)
- **Relação com a especificação:** a §16 lista "aplicativo de celular" como fora do escopo, a §5 e a §6.13 dizem "só Windows" e a §6.15 diz "cada vendedor usa o próprio notebook". Este ADR **não muda a especificação**: a mudança proposta está escrita no plano (seção 10) e só entra depois de aprovada, em tarefa própria (C1)

## Contexto

As representantes (quem usa o Corona Vendas; na conversa do dia a dia, "as revendedoras") vão usar o Corona Vendas no celular a partir de ~22/12/2026, Android primeiro. O Corona Gestão continua só no computador. Quem usa é pessoa leiga, muitas vezes sem internet boa, e o celular se perde com mais facilidade que um notebook.

O que não pode mudar: o Corona Vendas é **offline-first** (§10, ADR-0013), a venda guardada nunca se perde, o banco local é criptografado com a chave protegida pela senha (§11, ADR-0005), o servidor recalcula tudo, e o aplicativo do vendedor nunca leva código da dona, preço de custo nem dados de outro vendedor (§4, ADR-0003).

### O que o código tem hoje (medido em 08/12/2026, `origin/main` em 45ee099b)

| Fato | Onde | O que significa para o celular |
| --- | --- | --- |
| Só 3 arquivos importam `electron`: `src/main/index.ts`, `src/main/ipc.ts` e `src/preload/index.ts` | `apps/seller-app` | O resto do "processo principal" não conhece o Electron |
| `montarCoronaVendas(d)` recebe tudo de fora (`pastaDeDados`, `cofre`, `fetch`, `relogio`, avisos) e "nunca importa `electron`" | `src/main/montagem.ts` | A mesma montagem já roda fora do Electron: os testes de duas pontas (`testes-sync`) a montam no Node |
| O motor usa a API **síncrona** do `better-sqlite3`: 222 chamadas `.prepare(` fora dos testes (118 em `src/main/sync`, 93 em `src/main/local`), sobre o tipo `BancoAberto` | `src/main/banco/banco-local.ts` | É o ponto que mais pesa na escolha: um banco **assíncrono** obriga a reescrever o motor |
| 16 arquivos fora dos testes importam `node:fs`, `node:path`, `node:crypto` ou `node:os`; 13 usam `Buffer`; 1 importa o `better-sqlite3-multiple-ciphers` | `src/main/**` | São as bordas (arquivo, cifra, pasta): precisam virar portas, como `Cofre` e `Relogio` já são |
| A tela fala com o motor só por `window.corona`, uma lista fixa de 15 funções | `src/shared/ponte.ts` | As telas não mudam a forma de chamar |
| 10 telas, já em cartões abaixo de 720 px (PR #400); a foto do cliente já usa a câmera (`getUserMedia`) e já reduz a foto para 1600 px | `src/renderer/telas/consignado` | A tela é a parte menor do trabalho |
| Um aparelho **ATIVO** por pessoa, garantido por índice único no banco (`dispositivos_um_ativo_por_usuario`) | V031 | "Computador e celular ao mesmo tempo" não existe hoje, por regra do banco |

### Fatos de fora que pesam (conferidos em 08/12/2026)

1. **Verificação de desenvolvedor do Android.** Desde 30/09/2026, no Brasil, um aplicativo só instala sem atrito em aparelho Android certificado se estiver **registrado** por um desenvolvedor na Android Developer Console (vale também para quem distribui fora da loja). Há três caminhos: distribuição completa (com verificação de identidade), **distribuição limitada** (sem verificação de identidade, **até 50 aparelhos**, a pessoa aceita um convite) e aplicativo não registrado (a pessoa passa por um "fluxo avançado", com espera, feito para desencorajar). No Paraguai a regra ainda não vale (previsão de 2027). Fonte: [guia do Android](https://developer.android.com/developer-verification/guides).
2. **Certificado.** A produção usa `https://<IP>` com certificado autoassinado e a **chave pública fixada** no aplicativo (ADR-0009, item 2). Um navegador não aceita esse certificado nem deixa fixar a chave: um aplicativo web instalável exigiria **domínio próprio e certificado público**, mudança que o responsável deixou para "um PR novo" (ADR-0009, resposta 1).
3. **Biblioteca do banco.** O `better-sqlite3-multiple-ciphers` do computador embrulha o **SQLite3 Multiple Ciphers**, que publica também um pacote **WebAssembly** (versão 2.7.1, de 15/11/2026). Fonte: [lançamentos do projeto](https://github.com/utelle/SQLite3MultipleCiphers/releases). Não achei documento que prove a cifra junto com o armazenamento de arquivos do navegador (OPFS) dentro do WebView do Android: **é o que a tarefa C0 prova**.

## Decisão

### 1. Uma casca Android fina, com o mesmo React e o mesmo motor

O Corona Vendas no Android é um **aplicativo Android de verdade** (um `.apk`), feito com **Capacitor** (versão maior atual, fixada sem `^` na tarefa C4): uma casca nativa pequena que abre, dentro do WebView do sistema, **o mesmo React** de `apps/seller-app/src/renderer` e **o mesmo motor** de `apps/seller-app/src/main` (sessão, banco local, outbox, push, pull, fotos, prazo sem internet, apagar os dados). Não existe um segundo código de regras.

- **Um código, dois pacotes.** O `apps/seller-app` passa a gerar dois pacotes do Corona Vendas: o instalador do Windows (Electron, como hoje) e o `.apk` do Android. O Corona Gestão não ganha pacote de celular.
- **O computador não muda de comportamento.** O Electron continua com o `better-sqlite3-multiple-ciphers`, o `safeStorage` e o `electron-updater`. A única mudança no código do computador é passar as bordas (arquivo, cifra, abertura do banco) para **portas**, sem mudar o que elas fazem (item 4).
- **Fora da loja de aplicativos.** O `.apk` é baixado da VPS da loja, pelo mesmo canal `/atualizacoes/` (item 7). Para instalar sem o "fluxo avançado" no Brasil, o pacote é **registrado na Android Developer Console** pelo responsável (distribuição limitada, até 50 aparelhos, ou completa; dúvida R2).

### 2. O motor roda num trabalhador separado da tela

No Electron o motor mora no processo principal e a tela fala com ele pela ponte (ADR-0004, item 3; ADR-0013, item 7). No Android o motor mora num **Web Worker** e a ponte é a troca de mensagens com ele:

- a tela continua chamando `window.corona` com as mesmas 15 funções de `FUNCOES_DA_PONTE`; a implementação da ponte troca `ipcRenderer` por mensagens ao trabalhador, e a validação de cada chamada (`validarChamada` e as demais) roda **do lado do motor**, como hoje;
- **a tela nunca toca no banco, na chave nem no token**: só o trabalhador abre o banco e guarda o token de acesso na memória dele;
- um ciclo de envio e recebimento por vez, primeiro o push e depois o pull, com os mesmos gatilhos (abrir, internet voltar, a cada 60 s, 2 s depois de gravar).

**Limite que este ADR assume:** no Electron, a separação entre a tela e o motor é entre dois processos; no WebView, o trabalhador e a tela são do mesmo aplicativo e da mesma origem, então a separação é de código, não de processo. A proteção passa a ser: o WebView **só carrega o pacote local** (nenhuma página de fora, nenhum script de fora), com a mesma política de conteúdo do computador (`POLITICA_DE_CONTEUDO`), sem `eval`, navegação para fora sempre no navegador do sistema, e a inspeção do WebView desligada no pacote de produção.

**O motor só trabalha com o aplicativo aberto**, como no computador. Enviar em segundo plano (com o aplicativo fechado) fica fora desta versão.

### 3. Banco local: o mesmo arquivo cifrado, pela versão WebAssembly da mesma biblioteca (a provar)

- **Biblioteca:** SQLite3 Multiple Ciphers em WebAssembly, na mesma configuração do computador: `cipher=sqlcipher`, `legacy=4`, chave bruta de 256 bits. O arquivo é o mesmo formato SQLCipher 4 do ADR-0005.
- **API síncrona preservada.** A biblioteca roda dentro do trabalhador e oferece a mesma forma de uso que o motor já tem (`prepare`, `get`, `all`, `run`, `transaction`, `pragma`, `exec`). Um adaptador pequeno entrega o tipo `BancoAberto` ao motor, que **não é reescrito**.
- **Onde o arquivo fica:** no armazenamento de arquivos privado do aplicativo dentro do WebView (OPFS), aberto com acesso síncrono pelo trabalhador. Uma só conexão, uma só aba: não há segundo leitor.
- **Modo do diário:** o do computador é WAL com `synchronous=FULL`. No celular o modo (WAL com trava exclusiva, ou `DELETE`) sai da prova, mantendo `synchronous=FULL` e `foreign_keys=ON`.
- **Migrações:** a mesma lista de `migracoes.ts`, com `_migracoes`, `user_version`, cópia antes de migrar e "banco mais novo que o aplicativo não abre" (ADR-0013, item 16).

**Condição de validade (tarefa C0, no aparelho de verdade).** Vale este item se, no celular mais fraco entre os das representantes:

1. um banco de `apps/seller-app/exemplos-do-banco/` (criado pelo computador) abre com a chave certa, migra e lê; com a chave errada, falha na hora;
2. o aplicativo morto no meio de uma gravação, 50 vezes seguidas, reabre com `integrity_check = ok` e nenhuma transação pela metade;
3. a carga inicial de uma maleta de 500 produtos (cerca de 5 mil linhas) leva menos de 30 s, e uma nota de 30 peças grava em menos de 1 s;
4. o WebView mínimo exigido existe nos celulares reais das representantes (dúvida R3).

**Se qualquer uma falhar, vale a alternativa C do quadro abaixo** (banco nativo, motor assíncrono), com plano novo.

### 4. Portas: nada de `node:*` no miolo do motor

Para o mesmo motor rodar no Node (Electron e testes) e no trabalhador do WebView, as bordas viram portas, no padrão que `Cofre`, `Relogio` e `ArquivoDoToken` já usam:

| Porta | O que faz | No computador | No celular |
| --- | --- | --- | --- |
| `AbridorDoBanco` | abre o arquivo cifrado e devolve um `BancoAberto` | `better-sqlite3-multiple-ciphers` (como hoje) | SQLite3 Multiple Ciphers em WebAssembly (item 3) |
| `Arquivos` | ler, gravar com troca atômica (grava temporário, renomeia), apagar, listar, espaço livre | `node:fs` (como hoje) | armazenamento privado do aplicativo |
| `Cripto` | SHA-256, bytes aleatórios, scrypt, AES-256-GCM, HKDF | `node:crypto` (como hoje) | biblioteca JavaScript auditada, com os mesmos vetores de teste |
| `Cofre` (já existe) | cifra a cópia de resgate da chave e o token de renovação | `safeStorage` (DPAPI) | chave do **Android Keystore**, não exportável (item 5) |
| `fetch` (já existe) | rede com o certificado fixado | rede do Chromium com `setCertificateVerifyProc` | item 6 |
| `DependenciasDaSaida` (já existe) | imprimir, PDF e WhatsApp | janela do Electron | compartilhar do Android (plano, ponto 7) |

- A troca é **sem mudança de comportamento** no computador: as implementações do Node são o código de hoje, movido. A prova são os testes que já existem (vitest do `seller-app`, duas pontas e o estresse curto), que precisam passar sem alteração.
- Uma regra de lint nova proíbe `node:*`, `Buffer` e `better-sqlite3-multiple-ciphers` fora das pastas das portas do computador, para o miolo não voltar a depender do Node.

### 5. A chave do banco e a senha

O esquema do ADR-0005 (linha datada de 11/11/2026) continua igual; só muda o cofre:

- chave de 256 bits aleatória, **embrulhada pela senha** da representante (scrypt e AES-256-GCM; a etiqueta do GCM é o verificador lento); **5 erros seguidos bloqueiam até entrar com internet**;
- **cópia de resgate** cifrada pelo **Android Keystore** (chave não exportável, guardada no hardware quando o aparelho tem), no lugar do DPAPI, só para quando a dona redefine a senha;
- o arquivo `chave.json`, o token de renovação cifrado e o identificador do aparelho ficam no **armazenamento privado nativo** do aplicativo, nunca em `localStorage`, `sessionStorage`, cookies ou IndexedDB (ADR-0004, item 3);
- **parâmetros do scrypt:** os mesmos do computador (N = 2^17, r = 8, p = 1). O arquivo já guarda os parâmetros usados. Se o celular mais fraco passar de 3 s para abrir, a redução **não é automática**: a medida volta à orquestradora (dúvida O4);
- **quando a senha é pedida:** ao abrir o aplicativo e ao voltar depois de **15 minutos** em segundo plano (no celular o aplicativo raramente "fecha"; dúvida O5). Ao bloquear, o trabalhador fecha o banco e esquece a chave;
- **cópia de segurança do Android desligada** (`allowBackup="false"`): o banco cifrado e a chave não vão para a conta Google de ninguém;
- **apagar os dados** (bloqueio ou troca, ADR-0013, item 14): primeiro o arquivo da chave e a chave do Keystore, depois o banco, as fotos, a cópia dos envios (item 8), o token e o identificador do aparelho.

### 6. Rede: a mesma regra do certificado fixado

Vale a regra do ADR-0009, item 2, sem exceção nova: só o endereço do servidor configurado tem a exceção; aceita **somente** se a impressão digital da chave pública (SPKI, SHA-256) estiver na lista fixada (**atual e reserva**); a verificação de certificado **nunca** é desligada de forma geral; sem impressão digital configurada, o aplicativo não conecta. O endereço e as impressões digitais entram como configuração de build (`.env.producao`, fora do Git), como no computador.

O mecanismo no Android (configuração de segurança de rede do próprio Android, ou um cliente HTTP nativo com a mesma função de decisão do `packages/conexao-segura`) sai da tarefa C0, que precisa provar as duas coisas: conecta com a chave certa e **recusa** com outra. Se nenhum dos dois fixar a chave num endereço por IP, a saída é domínio com certificado público (ADR-0009, item 9), decisão do responsável.

### 7. Instalar e atualizar sem loja

- **Instalar:** a representante recebe um endereço curto da página de instalação na VPS, toca em "Baixar o Corona Vendas", e o Android pede para confirmar. Com o pacote registrado (item 1), não há o "fluxo avançado". O passo "permitir instalar deste navegador" aparece uma vez e vai no manual com imagens.
- **Atualizar a casca (`.apk`):** o aplicativo confere `/atualizacoes/` pelo canal fixado, baixa o `.apk` novo, confere o **SHA-512** anunciado, prepara o banco (ADR-0013, item 17: o motor para, envia o que der, fecha o banco limpo) e abre o instalador do Android. A pessoa toca em **Atualizar**. Sem rebaixar versão; primeiro sobe o arquivo e só depois o que anuncia a versão; só as 3 últimas versões ficam na VPS (ADR-0009).
- **Atualizar o conteúdo sem reinstalar (tarefa C8b, depois do primeiro uso):** telas e motor são um pacote de arquivos dentro da casca. Uma versão nova desse pacote pode ser baixada pelo mesmo canal, conferida pelo SHA-512 e trocada na próxima abertura, **sem tela de instalação**; se a versão nova não abrir, volta sozinha para a anterior. A casca só é reinstalada quando a parte nativa muda.
- **A chave de assinatura do `.apk` é o ponto mais sensível da operação:** perdida, nenhuma atualização instala por cima e a pessoa teria de desinstalar (o que apaga os dados). Fica **fora do repositório e fora da VPS**, com cópia guardada pelo responsável.
- **Limite aceito, igual ao do ADR-0009:** quem controlar a VPS controla o que é instalado. No Android há uma defesa a mais: o sistema só aceita atualização assinada pela mesma chave.

### 8. Cópia de segurança dos envios

No computador, o banco é um arquivo comum numa pasta do usuário. No celular ele fica no armazenamento do WebView, que o sistema pode limpar quando o aparelho está sem espaço (a prova C0 mede se o WebView concede armazenamento permanente). Como celular cheio é comum, **cada operação da outbox ganha uma cópia cifrada num arquivo nativo do aplicativo**, fora do WebView:

- depois de a transação local gravar a operação e a linha da outbox, o motor grava `envios/<ordem>-<operacao_id>` com os **mesmos bytes** do JSON da outbox (ADR-0013, item 2), cifrados com AES-256-GCM por uma chave derivada da chave do banco (HKDF, como as fotos dos clientes), e só então responde "salvo" à tela;
- a cópia só é apagada **depois da resposta do servidor** para aquela operação (aceita, já recebida, recusada ou conflito); nunca por prazo;
- ao abrir, se há cópia de uma operação que não está na outbox, o banco foi perdido: o aplicativo mostra o texto do banco ilegível ("Não conseguimos abrir os dados deste celular. Conecte à internet para baixar tudo de novo."), **não deixa gravar nada sem internet** e, com internet, começa um banco novo, devolve as operações à outbox na ordem, envia e recebe. Reenviar é seguro porque a chave de idempotência é a mesma (`operacao_id`) e os bytes são os mesmos;
- a cópia não substitui o banco: é só a rede de segurança da regra "a venda guardada nunca se perde".

O que **nada** salva, igual ao computador: aparelho perdido ou quebrado com envios aguardando, e **desinstalar o aplicativo** (no Android, desinstalar apaga os dados; o pacote pede ao sistema para oferecer "manter os dados", e o manual avisa).

### 9. Caminhos comparados

| | A. Casca nativa fina + mesmo motor em WebAssembly (**recomendado**) | B. Aplicativo web instalável (PWA) | C. Casca nativa + banco SQLCipher nativo (reserva do A) |
| --- | --- | --- | --- |
| Instalar, para a pessoa leiga | Um link, um arquivo, confirmar. Precisa do registro na console do Android | Abrir o link e "Adicionar à tela inicial". Sem arquivo e sem registro. Armadilha: o link aberto de dentro do WhatsApp ou em outro navegador vira **outro aparelho**, vazio | Igual ao A |
| Atualizar | Sozinho para o conteúdo; um toque quando a casca muda | Sozinho, sempre | Igual ao A |
| Sem internet | Sim, igual ao computador | Sim | Sim |
| A venda guardada nunca se perde | Banco no WebView **mais** a cópia nativa dos envios (item 8) | Só o armazenamento do navegador: "limpar dados do Chrome" apaga os envios aguardando, sem cópia fora | Banco em arquivo nativo; o melhor dos três |
| Celular perdido | Banco cifrado, chave pela senha, resgate no Android Keystore, bloqueio remoto | Banco cifrado e chave pela senha; **sem** Keystore | Igual ao A |
| Certificado fixado no IP | Sim (a provar em C0) | **Não.** Exige domínio e certificado público (muda o ADR-0009) | Sim |
| Câmera para ler código | Leitor nativo ou da web | Só o da web | Igual ao A |
| Mandar PDF pelo WhatsApp | Compartilhar do Android, com o arquivo já anexado | Compartilhar da web (parecido) | Igual ao A |
| Motor de sync | **O mesmo código**, síncrono, com portas nas bordas | O mesmo do A | **Reescrito para assíncrono**: 222 pontos de consulta, transações com fila própria, e cada consulta atravessando a ponte nativa (a carga de 5 mil linhas precisa virar lote) |
| Risco para o computador em uso | Baixo: só as bordas viram portas, provado pelos testes atuais | Igual ao A | Alto se o motor do computador for convertido junto; ou dois motores para manter |
| Barreira | Varre o `.apk` e cada pacote de conteúdo | Varre o que é publicado na VPS | Igual ao A |
| iPhone, um dia | O mesmo motor serve a um aplicativo web (o iPhone não instala fora da loja) | Já serve | Precisa de outro plugin e de outra prova |
| Maior incerteza | A cifra em WebAssembly dentro do WebView (C0 prova em 2 a 3 dias) | Domínio, e os dados dentro do navegador | O tamanho da reescrita do motor |

Por que o A: é o único que mantém **um só motor**, o que já passou pelo estresse de duas pontas, e a parte incerta dele cabe numa prova curta com critério de corte. O B perde no que mais importa para esta loja: o dado mora dentro do navegador, sem cópia fora, e o certificado fixado deixa de existir. O C é o mais sólido no armazenamento, mas troca um risco que se mede em dias por uma reescrita da parte crítica.

## Consequências

### Boas

- Um só motor de sync e uma só regra de tela para o computador e o celular; correção feita num vale para o outro.
- A representante instala por um link e, depois da tarefa C8b, quase nunca vê uma tela de atualização.
- A cópia nativa dos envios protege as notas mesmo se o armazenamento do WebView for limpo.
- Nenhuma rota nova de dados no servidor: o celular usa `/api/vendedor/**` e o mesmo filtro do pull, então o que sai do servidor não aumenta.
- O motor em tecnologia web deixa aberto o caminho do iPhone.

### Ruins ou custos

- Uma dependência nova e central (a versão WebAssembly da biblioteca do banco) e um projeto Android nativo para manter (Android Studio, SDK, chave de assinatura).
- A separação entre tela e motor no celular é de código, não de processo (item 2).
- A troca das bordas por portas mexe em arquivos críticos do computador (`chave-do-banco.ts`, `banco-local.ts`, fotos cifradas), ainda que sem mudar o comportamento.
- Dois canais de atualização do Corona Vendas (Windows e Android) e uma versão mínima para cuidar em cada um.
- Dependência de regras do Google para instalar fora da loja (registro, limite de 50 aparelhos na distribuição limitada).
- Texto de tela: "este computador" aparece em cerca de 138 linhas do `seller-app` e em 81 do glossário; no celular precisa dizer "este celular".

## Alternativas descartadas

- **Reescrever em Kotlin, React Native ou Flutter:** telas e motor escritos de novo; dois sistemas de regras para manter. Descartada.
- **Node embutido no Android** (rodar o processo principal como está): exige compilar o módulo nativo do banco para Android e depende de um projeto com pouca manutenção. Descartada.
- **Aplicativo web empacotado como aplicativo de loja (TWA):** tem os limites do B (domínio, dados no navegador) e ainda pede a loja. Descartada.
- **Celular só com internet, sem banco local:** contra a §10 (offline obrigatório). Descartada.
- **Publicar na Play Store:** resolve instalar e atualizar, mas põe a loja no caminho de cada correção e a issue pede "sem loja se possível". Fica como reserva se o registro fora da loja se mostrar pior que o esperado.

## Seções da especificação relacionadas

§4 (dois sistemas), §5 (tecnologia), §6.13 e §6.15 (só Windows; um aparelho por vendedor), §8 (leitor), §10 (offline e sincronização), §11 (segurança), §16 (fora do escopo), §19 (facilidade de uso), §20 (fotos), §23 (consignado ao cliente). ADR-0003, ADR-0004, ADR-0005, ADR-0009 e ADR-0013.

## Dúvidas

Estão no plano ([seção 11](../planos/vendas-no-celular.md#11-dúvidas)), separadas entre as da orquestradora e as que só o responsável ou a dona respondem. Nenhuma muda a especificação sozinha.
