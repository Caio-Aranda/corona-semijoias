# Exceção provisória do `npm audit`: pacote `tar` (issue #366)

Decidido provisoriamente pela conta 2; o Caio confirma ou muda.

## O que é

O passo `dependencias` do CI roda `node scripts/auditar-dependencias.mjs` no lugar de `npm audit --audit-level=high`. É o mesmo teste (reprova com vulnerabilidade alta ou crítica), com **uma exceção**: avisos de severidade alta do pacote `tar` (todos de `tar <=8.0.1`, por exemplo GHSA-mhqm-9wj8-w7r4 e GHSA-mpg7-vg3p-wc3m; a lista completa sai no log do passo).

## Por que não corrigimos de verdade

- A correção só existe a partir do `tar` 8.0.2. Não há 7.5.x corrigido.
- O `tar` é puxado pelo `node-gyp` (via `@electron/rebuild`) e pelo `app-builder-lib` (electron-builder). O `node-gyp` mais novo (13.1.0) ainda pede `tar ^7.5.7`.
- Testado: com `tar` 8 o `node-gyp install` quebra (`TypeError: extract needs input or file`), porque o 8 mudou a API de `extract`. Um `overrides` aninhado (tar 8 só no electron-builder) não resolve, pois o `node-gyp` continuaria com o `tar` 7 e o aviso.

## Por que é seguro aceitar

- O `tar` só aparece como dependência de **ferramentas de empacotar** (devDependencies). `npm ls tar --omit=dev` não encontra nada: ele não entra no pacote do Corona Gestão nem do Corona Vendas.
- Os avisos tratam de extrair arquivos `.tar` mal-intencionados; aqui o `tar` só lê os cabeçalhos do Node baixados de nodejs.org e arquivos que o próprio empacotador gera.
- O script confere isso a cada rodada: se o `tar` aparecer nas dependências de produção, a exceção deixa de valer e o CI reprova. A exceção também vence em **31/01/2027** (campo `expira` em `scripts/lib/auditoria.mjs`) e o CI volta a reprovar, para alguém reavaliar.

## Condição para remover

Quando o `node-gyp` (e o `@electron/rebuild`) aceitar `tar` 8 ou uma versão 7 corrigida: trocar o `overrides` do `package.json` para a versão corrigida, esvaziar `EXCECOES` em `scripts/lib/auditoria.mjs`, apagar o teste da exceção em `scripts/lib/auditoria.test.mjs` e voltar o passo do CI para `npm audit --audit-level=high`.

Os avisos moderados do `minimatch` (via `@electron/universal`) não travam o CI e ficam só no log.

## O OSV-Scanner do mesmo job

O passo "Conferir gravidade" do job `dependencias` (OSV-Scanner, CVSS 7.0 ou mais) também lista o `tar`. O filtro do `jq` em `.github/workflows/ci.yml` ignora o pacote `tar` até 31/01/2027 (`now <= 1801439999`); qualquer outro pacote alto continua reprovando. Para remover a exceção, tire essa condição do `jq` junto com `EXCECOES`.
