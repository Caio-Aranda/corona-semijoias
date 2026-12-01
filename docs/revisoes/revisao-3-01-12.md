# Revisão geral 3 (01/12/2026)

Issue 341. Só revisão e relatório: nenhum código do produto foi mudado. Tudo foi feito na pilha isolada do e2e (banco descartável na porta 5499, API de teste na 8099, rede do Vendas na 8098; dados fictícios; nunca a produção nem arquivos `.env.producao` ou `.env.publicar`). As capturas estão em `docs/revisoes/capturas-3/` (34 imagens, 4 MB). Nenhuma mostra senha: o que aparecia em fonte de código foi borrado antes da foto.

## Como foi feito

- Pilha do `testes-e2e` mantida de pé durante a revisão, com a massa fictícia do manual da dona (representante Ana, maleta enviada, uma nota acertada acima da meta e uma em aberto). Os testes de revisão eram temporários e **não** foram commitados (apagados antes do commit).
- **Corona Gestão em espanhol, janela 1366 x 768 (Electron de verdade).** Varredura automática das **115 rotas** do menu e dos informes, nos dois idiomas, com conferência de: aviso de erro na tela, tela vazia, rolagem horizontal, tabela mais larga que o espaço, texto cortado, botão fora da janela, "Cargando" que não termina e texto em português na versão em espanhol. Cada rota foi fotografada; olhei as fotos das que a varredura marcou e de várias outras (cerca de 30), não de todas as 230.
- **Fluxos percorridos à mão (por teste), com fotos:** primeira entrada e troca obrigatória da senha; representante novo (com o acesso nascendo junto e a senha temporária), ficha do representante em todas as abas; produto, cliente, fornecedor, usuário, semana; armar maleta lendo códigos, inclusive código não cadastrado e "Agregar este código a una pieza"; enviar maleta; passar maleta para outro representante; fechamento da maleta (ler, faltas, concluir, pagar); notas dos clientes; compra recebida; os cinco informes de Maletas; os informes financeiros; mensagens de erro em formulários vazios.
- **Corona Vendas:** primeira entrada (senha errada, senha temporária, troca), primeira semana, Novo Pedido lendo peças e código que não está na maleta, finalizar, sem internet (rede cortada pelo `rede-do-vendas.ts`), Cobrança (abas Ítems e Forma de Pago abertas, sem concluir), Clientes e Cliente novo, Maletas. Em português e, trocando o idioma na hora, em espanhol; o fluxo de leitura também foi repetido abrindo o programa direto em espanhol (as mensagens saem em espanhol; a mistura que aparece ao trocar de idioma no meio de uma mensagem não é defeito de uso).
- **Estoque conferido à mão** depois dos movimentos (ver seção 2): bateu em todas as peças.

**Resumo do que já estava corrigido e se confirmou bom:** os cinco informes de Maletas abrem com dados e traduzidos (`maleta-remessas`, `maleta-saldo`, `maleta-mercadoria`, `maleta-em-aberto`, `maleta-reposicoes`); nenhuma tabela passou da largura da janela nas 115 rotas (a rolagem para o lado da revisão 2 não apareceu, mas a massa é pequena); a tela vai até a mensagem verde ao salvar um representante e ao concluir o fechamento; caixa de marcar alinhada ao texto ("Es extranjero", "Sin límite"); "Agregar este código a una pieza" funciona no armar maleta, na compra e no fechamento (código novo gravado, depois lido normalmente); nenhuma rota demorou mais que a espera de 0,7 s da varredura.

## 1. Quebrado

### 1.1 Hora errada em espanhol: 18:42 aparece como 06:42 (alta)

- **Como reproduzir:** Corona Gestão em espanhol. Fazer qualquer coisa às 18h (ou depois do meio-dia) e abrir **Notas de los clientes** → Ver la nota ("Salida ... a las 06:22" para uma nota feita às 18:22), ou concluir um **Cierre de la maleta** ("Cierre concluido el 01/12/2026 a las 06:42" às 18:42), ou **Verificación del dinero** ("Verificado ... a las 06:45"). Pelo código, "Avisos del consignado" e as telas de acerto usam a mesma função (não conferi essas na tela). A mesma maleta no informe de Maletas mostra "18:22" certo.
- **Capturas:** `01-hora-12h-cierre-concluido.png`, `02-hora-12h-y-titulo-repetido-nota.png` e, para comparar, `03-hora-24h-informe-maletas.png`.
- **Causa provável (li o código, não mudei):** `dataEHora` em `apps/owner-app/src/renderer/telas/sincronizacao/dados.ts` (perto da linha 142) usa `Intl.DateTimeFormat` com o idioma `es-PY`, que usa relógio de 12 horas, e monta o texto só com "hora" e "minuto", jogando fora o "p. m.". Em português (`pt-BR`) não aparece. A outra função de data e hora (`nucleo/exportacao/grade.ts`) já usa `hourCycle: 'h23'`. A função tem cerca de 34 usos nas telas.
- **Por que é alta:** a dona usa espanhol e lê "a que horas saiu a nota" ou "quando o cierre foi feito" com 12 horas de erro.

### 1.2 Quatro informes financeiros abrem com aviso vermelho (média)

- **Telas:** Informes › Financiero: Resultado del período, Registros del resultado, Ganancia por producto, Ganancia por representante.
- **Como reproduzir:** abrir qualquer um dos quatro. Antes de escolher "Desde" e "Hasta" a tela já mostra "Algunos datos no están correctos. Revise lo que completó e intente de nuevo." em vermelho, com o botão **"Tentar de novo"** (em português, na versão em espanhol). Escolhendo as duas datas, a tela funciona.
- **Captura:** `04-informe-resultado-error-al-abrir.png`.
- **Causa provável:** o informe pede ao servidor sem datas (o servidor exige o período) em vez de esperar as datas. Sugestão: abrir sem pedir nada, com um texto "Escolha de que dia até que dia" e o período do mês atual já preenchido.

### 1.3 Painel da semana abre com erro quando não há semana cadastrada para hoje, e parte do texto está em português (média)

- **Como reproduzir:** Panel de la semana num banco em que hoje não cai em nenhuma semana cadastrada (na massa do manual era o caso). Aparece "Algunos datos no están correctos... **Escolha a semana.**" (a segunda frase em português, vinda do servidor). Depois de cadastrar a semana 49 (30/11 a 06/12) e escolher "Semana 49" o painel funcionou e mostrou a maleta.
- Na mesma tela, a nota "**A prévia é de hoje: inclui o que o vendedor ainda não acertou de semanas anteriores.**" aparece em português colada à versão em espanhol, e com a palavra "vendedor" (o glossário manda "representante").
- **Captura:** `05-panel-semana-error-en-portugues.png`. Na produção a dona cadastra as semanas, então o erro só aparece se esquecer; mesmo assim a mensagem devia dizer o que fazer ("Registre a semana em Registros › Semanas").

### 1.4 Representante repetido sem nenhum aviso (média)

- **Como reproduzir:** Representantes › Nuevo representante, escrever o mesmo nome, telefone e cédula, Guardar; repetir. O segundo e o terceiro foram aceitos sem aviso, cada um com a sua senha temporária e o seu acesso (carla.revision, carla.revision2, carla.revision3).
- **Consequência vista:** as listas de escolha (Armar maleta, Pasar a otro representante, filtros dos informes, Nuevo usuario) mostram "Carla Revisión" três vezes, sem nada que diferencie (nem o código). A dona não sabe qual é qual.
- **Capturas:** `10-representantes-duplicados.png`; as listas repetidas aparecem também em `11-borradores-duplicados.png`.
- **Sugestão:** avisar "Já existe um representante com este nome/telefone/cédula. Abrir o que existe?" e, nas listas de escolha, mostrar o código ("Carla Revisión (código 3)").

### 1.5 "Empezar a armar" cria uma maleta em armado nova toda vez (média)

- **Como reproduzir:** Armar maleta, escolher o mesmo representante e a mesma semana, Empezar a armar, voltar à lista, repetir. Passam a existir duas "Maletas en armado" iguais (testei com Ana e semana 49: duas linhas "Ana Ejemplo · 49 · 0 peças"). Com peças lidas, as duas se somariam se as duas fossem enviadas.
- **Captura:** `11-borradores-duplicados.png`.
- **Sugestão:** se já existe maleta em armado do mesmo representante, semana e tipo, oferecer "Seguir armando a que já existe" em vez de criar outra. Não confirmei se o servidor impede enviar as duas.

### 1.6 "Pasar a otro representante" recusa com uma explicação que não é a causa (média)

- **Como reproduzir:** numa maleta enviada, sem nenhuma peça devolvida ou vendida, abrir Fechamento da maleta e tocar em "Empezar el cierre" (sem concluir); depois ir a Maletas › Abrir a mesma maleta › Pasar a otro representante › escolher quem recebe › Pasar la maleta. Resposta: "Esta maleta ya tuvo venta, devolución o nota de cliente. Cancélela o devuelva las piezas y arme una maleta nueva." Na tela da maleta está escrito "Ninguna pieza fue devuelta ni vendida".
- **Causa (confirmada no código):** em `backend/.../remessas/ServicoDePassarMaleta.java` (`teveMovimento`) um **fechamento em andamento** também bloqueia a passagem, mas a mensagem fala só de venda, devolução ou nota.
- **Captura:** `09-pasar-maleta-mensaje-engana.png`. Sem o cierre em andamento, a passagem funcionou (testei com outra maleta: "Maleta pasada a Carla Revisión. Nueva maleta 0013", a antiga ficou cancelada e as peças voltaram ao stock).

### 1.7 Texto em português na versão em espanhol (média)

Achados da varredura de texto (verificados por captura onde indicado):

| Tela | O que aparece em português | Captura |
| --- | --- | --- |
| Caja, informe "Flujo de la caja" e Categorías de la caja | Categorias criadas pelo sistema: "**Cobrança de falta da maleta**", "**Pagamento a fornecedor**" (descrição e categoria) | `06-caja-categoria-en-portugues.png` |
| Informes › Control › Auditoría | Colunas "Qué fue" e "Registro" com "**Acerto nota registrado**", "**Cobranca da maleta paga**", "**Fechamento da maleta concluido**", "**Pagamentos cobranca maleta**"; e em "Después": "**Remessa id**", "**Total pecas**", "Estado: **RASCUNHO**", "Ficou devendo" | `07-auditoria-ids-y-portugues.png` |
| 4 informes financeiros e Panel de la semana, quando dão erro | Botão "**Tentar de novo**" | `04-...` |
| Panel de la semana | "A prévia é de hoje..." (ver 1.3) | `05-...` |

Os nomes digitados pela pessoa ("Dona dos Testes") não contam. Causa provável: o que o servidor grava em português (nome de categoria, texto de auditoria) não passa pela tabela `idioma/es/valores-do-servidor.ts`.

### 1.8 Auditoria mostra números de identificação e pares "chave: valor" (baixa)

Na coluna "Después" da Auditoría aparecem coisas como "Nota id: 0ac7b6e4-679a-45a7-...", "Cliente id: 01a2337c-...", "Bruto: 720.00". Uma pessoa leiga não consegue ler isso; sugestão: trocar o id pelo nome ou número da nota ("Nota 0000047-01"). Captura: `07-auditoria-ids-y-portugues.png`. O informe "Accesos" mostra o endereço "::1" na coluna de origem (visto no texto da tela).

### 1.9 Representante: lista "Estado" do RG cortada (média)

- **Como reproduzir:** Representantes › Nuevo representante, olhar ao lado de "RG o cédula (CI)": a lista "Estado" tem 128 px de largura e mostra "**No inforn**" (cortado). Medido na tela: campo do RG 576 px, lista 128 px.
- **Captura:** `17-estado-del-rg-cortado.png` (recorte). É a mudança da issue #345; a ideia está certa (lista ao lado do RG), falta largura para a opção "No informado" e para siglas maiores.

### 1.10 Mensagens de erro de campo: onde ainda não levam até elas (ver também a seção 4)

Confirmado por teste, com a janela em 1366 x 768:

- **Armar maleta, sem escolher nada, "Empezar a armar":** a tela rola até "Elija la semana" e **"Elija el representante" fica acima da janela**; o foco continua no botão. Captura: `12-armar-maleta-error-fuera-de-vista.png`.
- **Nuevo producto, "Guardar" vazio:** a tela rola até o **Nombre** (o rótulo "Nombre" fica cortado no alto) e não até o primeiro erro, que é o **Código** ("Informe por lo menos un código para la pieza"), acima da janela. Captura: `14-producto-guardar-vacio.png`.
- **Recibir compra:** com uma linha de quantidade 0 e Confirmar compra, os avisos ficaram à vista porque a lista era curta; depois de ler um código que não existe, "Revise las líneas marcadas..." ficou abaixo da janela. O foco fica em "Confirmar compra". Captura: `13-compra-botones-pegados-y-aviso-abajo.png`.
- **Cierre de la maleta, "Concluir el cierre" sem escolher o que fazer com cada falta:** o aviso apareceu à vista, mas o foco ficou no botão; em um cierre com muitas peças faltando ficaria longe.
- **Bom:** representante (vai até "Límite de consignación"), usuário, cliente, fornecedor, reposição e ficha do produto vazia (o foco vai a um campo e o erro fica à vista).

### 1.11 Pequenos defeitos de tela (baixa)

- **Primeira entrada, troca de senha:** em 1366 x 768 o botão "Guardar contraseña nueva" fica abaixo da janela (é preciso rolar). Captura: `15-primera-entrada-boton-fuera-de-vista.png`.
- **Nota do cliente:** o título "Piezas que el cliente llevó" aparece duas vezes seguidas. Captura: `02-hora-12h-y-titulo-repetido-nota.png`.
- **Maleta cancelada:** o título da ficha continua "Maleta enviada" com "Estado: Cancelada".
- **Compra, código não encontrado:** os botões "Registrar esta pieza ahora" e "Agregar este código a una pieza" ficam colados, sem espaço entre eles. Captura: `13-...`.
- **Valores e códigos quebrados no meio:** "R$" numa linha e "1.200,00" em outra (Notas, Caja); "EJ-" e "002", "0000047-" e "02" em duas linhas. Capturas: `32-notas-lista.png`, `06-...`.
- **Clientes:** a lista vem com o cliente mais novo primeiro, sem ordem por nome (os três clientes novos apareceram na frente de "Lidia" e "Rosa"); fica difícil achar alguém sem digitar na busca. Captura: `16-clientes-lista-tres-botones.png`.
- **Corona Vendas e Gestão: tratamento em espanhol.** O Gestão fala "usted" (regra do glossário), o Vendas fala "vos" ("Creá tu contraseña", "Leé el código", "Hacé doble clic", "Revisá el código"). Não achei uma regra no glossário para o Vendas; confirmar se é de propósito.
- **Corona Vendas, a tela principal ("Gestión Semanal") usa a janela toda e as outras telas ficam num bloco de 930 px**, e a lista "Ver la semana" é bem menor e de outro estilo que os outros campos. Capturas: `35-vendas-sin-internet-semanal.png`, `37-vendas-novo-pedido.png`.

## 2. Número ou estoque errado

**Estoque: nada encontrado.** Conferi à mão depois de armar, enviar, passar, cancelar, fechar e comprar: Pendientes 20 − 2 = 18; Collar Luna 20 − 10 (maleta da Ana) − 1 (Carla) + 1 (devolvido no cierre) − 2 (maleta de teste passada e reenviada) = 8; Pulsera Sol 8 − 8 + 5 (lidas no cierre) = 5; Anillo 0 + 5 (compra) = 5; Collar Revisión 0 (sem entrada). O informe "Entradas y salidas" mostra cada movimento com o saldo certo. Fechamento: faltaram 1 colar (perda da loja) e 2 pulseiras (cobradas, R$ 120,00); pagamento parcial de R$ 50,00 entrou na caixa. "Verificación del dinero" disse "Todo bien".

**Dinheiro: uma diferença entre telas, a confirmar com a dona e a orquestradora (não afirmo que seja defeito).** Depois do fechamento acima (cobrança de R$ 120,00 e pagamento de R$ 50,00 na caixa) e da nota da Rosa acertada (R$ 1.200,00, comissão pela meta), com período de 01/12 a 01/12:

- **Caja** mostra **entrada de R$ 50,00** ("Cobrança de falta da maleta").
- **Resultado del período** mostra **todas as linhas em R$ 0,00**, inclusive "(+) Cobrado al representante". "Ganancia por producto" e "Ganancia por representante" dizem "Ninguna pieza vendida".
- **Ventas hechas** e **Cuotas a cobrar** e **Cobros por forma de pago** dizem "ninguna", e o Início mostra "Vendido en la semana R$ 0,00" para a semana 49 (a nota da Rosa é da semana 47, não conferi a semana 47 no painel).
- Capturas: `06-caja-categoria-en-portugues.png`, `08-resultado-sin-cobro-ni-ventas.png`.

Pela especificação (§ do resultado do período), "Vendas" e "Cobrado do vendedor" vêm do acerto antigo, que está escondido; é provável que as notas do consignado ainda não entrem nesses informes. Se for isso, a dona vai ver o Resultado do período vazio apesar de ter dinheiro entrando na caixa. Decisão: vale incluir o consignado nos informes de dinheiro antes de ela começar a olhar o Resultado?

## 3. Melhorias visuais sugeridas (dentro da marca)

Regra mantida: dourado só em títulos grandes e detalhes, texto escuro em fundo claro, linguagem da loja.

### 3.1 Arrumação dos formulários (pedido do Caio)

Em todos os formulários de cadastro hoje há **uma coluna só**: cada campo ocupa a largura total do cartão (720 px na ficha do representante, 520 px nos cartões de cliente, fornecedor e usuário, 640 px no Cliente novo do Vendas), mesmo quando se digita pouco (número da casa, CEP, estado, comissão em %). O cartão fica à esquerda e sobra 40% da janela vazia à direita. Resultado: a ficha do representante tem **cerca de 2.800 px de altura** só na primeira aba, a do Vendas **mais de 3.400 px** (medi a posição dos campos na tela). Como a dona e as revendedoras não usam tela alta, a pessoa rola muito e perde a noção do que já preencheu.

**Regra geral sugerida:** cartão de até ~960 px; grade de 12 colunas; campos que andam juntos na mesma linha; largura proporcional ao que se digita (sigla e número estreitos, nome largo); blocos com um título pequeno ("Dados pessoais", "Contato", "Endereço", "Consignado"); em formulário longo, a barra com Cancelar e Guardar presa no pé da janela (hoje, na ficha do produto, os botões ficam no fim da página).

**Larguras de referência:** nome e rua = linha inteira; telefone, WhatsApp, cidade, bairro = metade; número, CEP, estado, comissão, quantidade = estreito (96 a 140 px); data = estreito (170 px); valor em reais = estreito com "R$" dentro do campo.

#### A. Ficha do representante, aba Registro (`20-form-representante-registro-antes.png`)

- **Antes:** 19 campos empilhados (nome, nascimento, sexo, "Es extranjero", CPF, RG + estado, lugar de nascimento, escolaridade, teléfono, otro teléfono, WhatsApp, correo, Facebook, otras redes, plaza, límite, "Sin límite", restricción), cada um com 720 px.
- **Depois (esboço):**
  - Bloco **Dados pessoais:** [Nombre, linha inteira] · [Fecha de nacimiento | Sexo | ☐ Es extranjero] · [CPF o CNPJ | RG o cédula (CI) | Estado (lista com largura para "No informado")] · [Lugar de nacimiento | Escolaridad].
  - Bloco **Contacto:** [Teléfono | Otro teléfono | WhatsApp] na mesma linha · [Correo electrónico | Facebook | Otras redes].
  - Bloco **Consignado:** [Plaza | Restricción] · [Límite de consignación (estreito, com "R$") | ☐ Sin límite], com a caixa de marcar na mesma linha do limite e o campo desabilitado quando marcada.
  - Foto e documentos ficam como estão; o aviso "Para crear el acceso al Corona Vendas, complete el teléfono y la cédula" sobe para junto do Teléfono e da cédula, em vez de ficar no fim.
- **Texto livre que devia ser lista:** "Estado" do RG (já é lista, só falta largura).

#### B. Ficha do representante, abas Dirección, Filiación, Trabajo, Cónyuge, MEI (`21-form-representante-direccion-antes.png`)

- **Antes:** Dirección tem 10 campos de 720 px: Calle, Número, Complemento, Barrio, Código postal, Ciudad, Departamento, Punto de referencia, Tipo de vivienda, Valor de la vivienda.
- **Depois:** [Calle (largo) | Número (estreito)] · [Complemento | Barrio] · [Ciudad | Departamento (**lista**) | Código postal (estreito)] · [Punto de referencia, linha inteira] · [Tipo de vivienda (**lista**: própria, alugada, cedida, outra) | Valor (estreito, com "R$")].
- **Filiación y contacto:** [Nombre del padre | Nombre de la madre] · [Persona de contacto | Parentesco (**lista**: pai, mãe, irmão, filho, amigo, outro) | Teléfono].
- **Trabajo:** [Empresa | Función] · [Teléfono | Fecha de ingreso (estreito) | Ingreso (estreito, "R$")] · [Dirección del trabajo, linha inteira].
- **Cónyuge:** [Nombre del cónyuge | Fecha de nacimiento] · [CPF | RG | Teléfono] · [Profesión | Empresa | Ingreso].
- **MEI:** [CNPJ | Fecha de apertura] · [Razón social | Nombre de fantasía] · [Actividad].
- **Texto livre que devia ser lista:** Departamento (estados do Brasil e departamentos do Paraguai, conforme a praça), Tipo de vivienda, Parentesco. As opções exatas são da dona; o que vale é não deixar digitar.

#### C. Cliente (Gestão) (`22-form-cliente-antes.png`)

- **Antes:** 18 campos em 520 px; "Comisión del cliente (%)" com 520 px de largura para digitar "30"; "Cómo conoció la tienda" é texto livre; "Observaciones" fica antes do endereço; o endereço é um quadro com seus 7 campos empilhados.
- **Depois:** [Nombre del cliente, inteira] · [Tipo de documento (estreito) | Número del documento] · [Teléfono | WhatsApp] · [Representante responsable | Comisión (estreito, 3 dígitos, "%")] · [Recomendado por | Cómo conoció la tienda (**lista**: recomendación de otro cliente, redes sociales, pasó por la tienda, otro)] · [Fecha de nacimiento (estreito)] · Endereço como em B · Observaciones por último, com altura de 3 linhas.
- A comissão do cliente hoje fica no meio dos dados pessoais; junto do representante responsável a dona entende que é uma decisão dela.

#### D. Produto (`23-form-producto-antes.png`)

- **Antes:** código em quadro próprio e depois nome, referência, talle/tono, categoria, proveedor, preço de venda, preço de custo e estoque mínimo, todos de 720 px; a **foto fica no fim da página** ("Guarde el producto para poder enviar la foto"), embaixo de tudo.
- **Depois:** duas colunas: à esquerda os campos, à direita a **foto grande** (a regra do projeto diz que toda leitura de produto mostra a foto) com "Enviar foto" ao lado. Campos: [Código (largo) | Tipo de código (estreito)] · [Nombre, inteira] · [Referencia | Talle/Tono] · [Categoría | Proveedor] · [Precio de venta | Precio de costo | Stock mínimo], os três estreitos com "R$" dentro dos campos de preço. O texto "El costo solo aparece en este programa, nunca para el representante" vira uma etiqueta pequena ao lado do custo.

#### E. Proveedor (`24-form-proveedor-antes.png`) e Usuário (`25-form-usuario-antes.png`)

- **Proveedor, depois:** [Razón social, inteira] · [CNPJ | Nombre del contacto] · [Teléfono | Correo] · Endereço como em B.
- **Usuário, depois:** "Tipo de acceso" com só duas opções (Dueña, Representante) vira **dois botões de escolha** lado a lado, e a lista "Representante" só aparece quando "Representante" está escolhido; na lista mostrar o código ao lado do nome (ver 1.4). [Nombre | Usuario].
- Os cartões "Nuevo cliente", "Nuevo proveedor", "Nuevo usuario" têm um título pequeno em negrito, enquanto "Nuevo representante" e "Registrar producto" têm título grande dourado com a seta "Volver a la lista": padronizar para o título grande.

#### F. Caja, "Registrar en la caja" (campos medidos na tela)

- **Antes:** Entró/Salió (botões de rádio pequenos), Categoría, Forma, Fecha e Valor, todos de 720 px.
- **Depois:** Entró/Salió como dois botões grandes (verde e vermelho suaves, com texto) · [Fecha (estreito) | Valor (estreito, "R$") | Forma] · [Categoría | Descripción].

#### G. Corona Vendas, Cliente novo (`26-vendas-form-cliente-antes.png`)

- **Antes:** 20 campos em 640 px, 3.400 px de altura; "Estado *" é texto livre; "Observaciones" é uma linha só; as três fotos (cliente, documento frente e dorso) são três quadros enormes um embaixo do outro; o botão "Guardar el cliente" fica no fim.
- **Depois:** [Nombre completo, inteira] · [Teléfono o WhatsApp | WhatsApp (si es otro número)] · [Calle (largo) | Número (estreito)] · [Complemento | Barrio] · [Ciudad | Estado (**lista**) | Código postal (estreito)] · [Tipo de documento (estreito) | Documento] · **três fotos lado a lado** em quadros pequenos · "Indicado por" e "Cómo conoció" na mesma linha (o segundo como **lista**) · Observaciones com 3 linhas · barra com "Cancelar" e "Guardar el cliente" fixa no pé da tela. Ficaria em cerca de 1.200 px.

#### H. Filtros dos informes (`31-informe-filtros-ocupan-pantalla.png`, `34-informe-maletas-saldo.png`)

- **Antes:** os filtros ocupam duas a três linhas de caixas de tamanhos diferentes (a busca larga, as listas de larguras desiguais, "Desde" e "Hasta" cada um com 170 a 190 px) e a tabela só começa embaixo da janela: em "Entradas y salidas por período" se vê só o cabeçalho da tabela em 768 px.
- **Depois:** uma única linha: busca (larga) e "Período" (botões "Hoy · Esta semana · Este mes · Elegir fechas") + um botão "Más filtros (2)" que abre o resto. "Desde" e "Hasta" ficam juntos no "Elegir fechas". A tabela sobe e aparece com 4 ou 5 linhas na primeira tela.

#### I. Pequenos acertos de campo

- A lista "Estado" do RG (1.9) e todas as listas curtas devem ter largura mínima para o texto mais longo.
- Rótulos: "RG o cédula (CI)" e "CPF o CNPJ" são siglas da loja e a dona conhece; manter, mas "Departamento" no endereço do Paraguai e "Estado" no do Brasil devem ser o mesmo campo com a lista certa pela praça.
- Obrigatório: o Vendas marca com "*" ("Los campos con * son obligatorios"); o Gestão não marca. Escolher um só jeito (sugestão: "*" nos dois).

### 3.2 Outras sugestões visuais

1. **Início** (`30-inicio.png`): cinco atalhos numa grade de três colunas deixam um buraco; os três quadros do "Resumen de la semana" aparecem com "—" enquanto carregam, parecendo sem dado: usar um esqueleto cinza animado ("carregando") e depois o número. Os avisos amarelos de "verificação" e "cotações" são grandes e empilhados: um único quadro "Lo que necesita su atención" com linhas pequenas e o botão "Abrir" alinhado à direita.
2. **Menu lateral:** 12 grupos exigem rolar (cerca de 50 itens); o grupo "Informes" repete os nomes (Stock, Compras, Maletas) do menu de trabalho. Sugestão: grupos que abrem e fecham (só o grupo da tela atual aberto) e, no grupo dos informes, um ícone de documento ao lado do nome.
3. **Botões nas tabelas** (`16-clientes-lista-tres-botones.png`): três botões de peso igual por linha ("Editar", "Inactivar cliente", "Eliminar cliente"), em duas linhas de botões. Sugestão: um botão principal "Abrir" e um menu "Más" com Inactivar; "Eliminar" em texto vermelho dentro do menu (hoje já pede confirmação, o que é bom). O mesmo cabe em Maletas (`Abrir` e `Imprimir nota`) e em Notas.
4. **Fechamento da maleta** (`33-cierre-avisos-apilados.png`, `39-cierre-pago-registrado.png`): antes de ler a primeira peça a pessoa passa por um parágrafo longo e três quadros de informação empilhados ("Mostrando solo...", "Los valores...", "Cierre en curso..."). Sugestão: uma linha de estado só ("Maleta 0001 de Ana Ejemplo · cierre en curso"), o parágrafo longo atrás de "¿Cómo se lee esta pantalla?", e **três passos numerados** com o atual em destaque: 1 Leer, 2 Qué hacer con lo que falta, 3 Concluir. A mensagem "Cierre concluido el ... a las ..." aparece em dois quadros verdes quase iguais (o do horário e o "Cierre concluido. Las piezas leídas volvieron al stock"): deixar um só. O ícone "i" do quadro "Todavía con clientes" fica no alto e o texto mais baixo (desalinhado).
5. **Tabelas** (`32-notas-lista.png`): números e códigos sem quebra de linha (`white-space: nowrap`), colunas de dinheiro alinhadas à direita com a moeda sempre na mesma linha; a coluna "Ítems DX / Valor DX / Valor VD" usa siglas do caderno da dona: pôr uma legenda ("DX: o que saiu · DV: o que voltou · VD: o que foi vendido") na linha de cima ou ao passar o mouse.
6. **Estados vazios:** hoje "Ninguna pieza..." ou "Ninguna venta con estos filtros" em texto simples. Sugestão: ícone pequeno, uma frase e, onde faz sentido, o botão ("Todavía no hay maletas en armado. Armar una maleta"). Os informes que ficam vazios por falta de datas (1.2) devem dizer "Elija el período".
7. **Confirmação e carregando:** as mensagens verdes já aparecem bem; falta, quando a gravação demora, o botão ficar com "Guardando…" e desabilitado (não consegui medir a demora, tudo respondeu em menos de um segundo aqui, no ambiente de teste, com a rede local).
8. **Botão principal:** padronizar "Guardar" à direita, "Cancelar" à esquerda dele, juntos (em "Nuevo usuario" os dois ficam nas pontas do cartão, a uma distância grande).
9. **Corona Vendas** (`35-vendas-sin-internet-semanal.png`, `36-vendas-cobranza-forma-de-pago.png`, `37-vendas-novo-pedido.png`): (a) o estado de envio ("Sin internet. Tus ventas están guardadas..." e "1 ítem esperando envío") é texto simples, igual ao resto da tela; usar uma faixa colorida com ícone (verde "Todo enviado", amarela "Sin internet, tus ventas están guardadas"), presa no alto; (b) "Hacé doble clic en un pedido": a linha não parece clicável, e quem usa só teclado não alcança; trocar por um botão "Cobrar" em cada linha; (c) padronizar a largura da página (a tela principal usa a janela inteira, as outras 930 px); (d) o botão "Leer" desabilitado fica cinza sobre fundo bege, com pouco contraste; (e) a lista "Ver la semana" com letra bem menor que o resto.
10. **Foco e leitor de tela:** os botões de idioma "ES | PT" mostram a sigla e o nome inteiro ("Español", "Português") é o que o leitor de tela diz, o que está certo. Sugestões que **não testei com leitor de tela:** ao trocar de tela, levar o foco para o título; link "Ir ao conteúdo" para pular o menu comprido; o contorno azul de foco já aparece nos campos e é bom.
11. **Título e hierarquia:** páginas de lista e de ficha usam título grande dourado; cartões de cadastro rápido usam título pequeno em negrito (ver 3.1 E). Uma regra só.

## 4. Onde a mensagem ainda não leva a pessoa até ela

A solução central (`Aviso`) leva a tela até a mensagem verde e a vermelha (confirmei em: salvar representante, concluir o fechamento, registrar pagamento, "Agregar este código"). Ficam de fora os avisos escritos à mão, que não passam pelo `Aviso`. A lista abaixo vem da busca no código (`role="alert"` e `role="status"` soltos nas telas) e, onde marquei **testado**, de teste na tela:

**Erros de campo (`<span role="alert" className="cs-campo__erro">`) em telas que decidem sozinhas o que rolar:**

- `telas/maletas/NovaMaleta.tsx` (**testado**: o erro do representante fica acima da janela; foco no botão).
- `telas/maletas/MontagemDaMaleta.tsx` (linha ~350, erro da quantidade na lista de peças; não testei a tela).
- `telas/maletas/ReporMaleta.tsx` (**testado**: o erro da semana ficou à vista, tela curta), `PassarMaleta.tsx` (**testado**: erro do representante à vista dentro da janela), `DevolverPecas.tsx`.
- `telas/compras/ReceberPelaLeitura.tsx` (linhas ~187 a 224), `CabecalhoDaCompra.tsx`, `CadastroRapido.tsx`, `ImportacaoDeCompra.tsx` (**testado** só ReceberPelaLeitura: o "Revise las líneas marcadas" ficou fora da janela quando a lista ficou comprida).
- `telas/consignado/TelaFechamentoDaMaleta.tsx` (linhas ~501 e 506; **testado**: à vista, mas sem foco).
- `telas/produtos/FichaDoProduto.tsx` (linhas ~419 e 424) e `CamposDeCodigos.tsx` (**testado** para o produto novo: vai ao Nombre e não ao Código).
- `telas/usuarios/FormularioDeUsuario.tsx` (**testado**: à vista, formulário curto), `telas/cadastros/FormularioDeCadastro.tsx`, `telas/vendedores/FormularioDeCampos.tsx` e `AbaDocumentos.tsx` (representante **testado**: vai até o campo), `telas/acertos/ComecarAcerto.tsx` (acerto antigo, escondido).

**Mensagens soltas (`<p role="status">` ou `role="alert"` em `<p>`):**

- Resultado de uma ação: `componentes/SenhaTemporaria.tsx` (linhas 67 a 69: "Contraseña copiada", "Mensaje copiado", "No se pudo copiar"; fica ao lado do botão, mas se a janela for pequena o texto pode ficar abaixo da dobra; não testei o clique de cópia), `compras/LeitorDaCompra.tsx` (linha ~127), `estoque/ContagemAberta.tsx` (linha ~230: a mensagem de leitura da contagem; não testei a contagem), `estoque/TelaContagem.tsx` (linha ~209, "escolha o que contar"), `produtos/CamposDeCodigos.tsx` (linha ~185), `vendedores/AcessoNaFicha.tsx` (linha ~68, `role="alert"` num parágrafo), `acertos/PreviaDoAcerto.tsx` (linha ~194).
- Só "carregando/procurando/salvando" (passageiras; não precisam rolar): `AcrescentarCodigoAUmaPeca`, `LeitorDaMaleta`, `ListaDeMaletas`, `GestaoDaMaleta`, `ConsultaDeProduto`, `FichaDoProduto`, `PainelDeFotos`, importações de planilha, de fotos e de compra, `FormularioDaCliente` ("preparando"), `TelaClientesDoConsignado` ("carregando foto").
- Corona Vendas: `IndicadorDeEnvio.tsx` (linha 93), a faixa de envio (ver 3.2, item 9).

Sugestão: o mesmo tratamento do `Aviso` (rolar e dar o foco) para um pequeno componente `ErroDeCampo` usado por todos os `cs-campo__erro`, com a regra "ao salvar, o foco vai para o **primeiro** campo com erro" (hoje, em Novo produto, vai para o segundo).

## 5. Pode esperar

- O que já era conhecido e continua: backup, 152 produtos sem foto, aviso de queda.
- Numa instalação nova, o Início mostra "La verificación de hoy no se ejecutó" e o aviso das cotações dos dias anteriores: é esperado em banco novo (na produção conferir que não aparecem).

## 6. O que não foi testado (e por quê)

- **Leitor de tela e navegação só pelo teclado:** não testei com um leitor de tela; só olhei o contorno de foco e o texto dos nomes. As sugestões de acessibilidade são sugestões.
- **Outros tamanhos de janela** (menores que 1366 x 768, janela maximizada em tela grande) e **o programa instalado** (instalador de produção): só o programa aberto pelo projeto, em 1366 x 768. Os testes das telas longas usaram uma janela alta só para fotografar; a tela real é de 768 px.
- **Corona Vendas:** Reposición, Cambio, "Buscar", ficha do cliente (só a lista e o formulário novo), tirar foto com a câmera, concluir uma Cobranza com pagamento (só abri as duas abas e o cálculo da comissão que aparece: Gs. 60.000 de Gs. 700.000, 30%, R$ 18,00), e as telas em português só em parte (as principais). Também não vi o programa pedindo atualização nem o aviso de versão antiga.
- **Sem internet:** só o pedido finalizado e a abertura de Clientes e Cliente novo com a rede cortada; não testei cobrar, reposição ou troca sem internet, nem o envio ao voltar a internet (isso já tem o e2e `vendedor-sem-internet`).
- **Corona Gestão:** importação de planilha e de fotos, contagem do estoque (só abri a tela), devoluções e trocas, exportação em PDF, Excel e CSV, "Devolver piezas a la dueña", "Reponer" até o fim (só a validação), cotação do dia (só vi na tela inicial), computadoras e envios com problema, atualização do programa.
- **Dados:** a massa tem poucas linhas (4 peças do manual, 15 do Vendas, 3 representantes repetidos criados por mim, 2 a 3 notas). Listas longas, paginação, tabelas com muitas colunas e filtros com muitos resultados não foram testados; por isso "nenhuma tabela larga demais" vale só para esta massa. Também não vi a primeira tela de "semana de hoje" com a semana cadastrada na produção.
- **Produção:** nada foi aberto na produção nem comparado com ela.
- **Textos em português na versão em espanhol** foram procurados por palavras e letras de português (ã, õ, ç e uma lista de palavras); frases em português sem essas pistas podem ter passado.
- **Janela de senha temporária e botão "Copiar mensagem para WhatsApp":** vi a janela, não testei a cópia.
