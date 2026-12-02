/**
 * Os textos em espanhol dos dois aplicativos falam de "usted" (decisão de 01/12/2026; docs/glossario-interface.md, "Espanhol: usted").
 * Esta função acha as formas do "vos" (voseo rioplatense) que não podem aparecer: o pronome "vos", "tu/tus" (usted diz "su/sus"),
 * o presente do "vos" (tenés, podés, querés, estás...) e o imperativo agudo (Revisá, Elegí, Escribí, Intentá), com ou sem pronome
 * ligado (Actualizala, Pedile, Conectate).
 *
 * Falsos positivos: palavras certas que terminam em á, é ou í (está, será, podrá, así, aquí, Guaraní...) ficam em `PALAVRAS_CERTAS`.
 * Um futuro novo ("aparecerá") ou outra palavra certa que o teste acusar entra ali, depois de conferir que não é voseo.
 */

/** Palavras certas em espanhol (e nomes) que terminam em á, é, í, ás, és ou ís e NÃO são "vos". */
const PALAVRAS_CERTAS = new Set(
  [
    // aguda, mas certa
    'está',
    'será',
    'hará',
    'habrá',
    'podrá',
    'tendrá',
    'irá',
    'dará',
    'verá',
    'sabrá',
    'vendrá',
    'quedará',
    'estará',
    'aparecerá',
    'ajustará',
    'avisará',
    'cobrará',
    'creará',
    'funcionará',
    'permitirá',
    'aceptará',
    'mostrará',
    'registrará',
    'cambiará',
    'sumará',
    'restará',
    'saldrá',
    'valdrá',
    'pondrá',
    'querrá',
    'cabrá',
    'deberá',
    'guardará',
    'aplicará',
    'quedarán',
    'servirá',
    'seguirá',
    'tardará',
    'pasará',
    'llegará',
    'volverá',
    'abrirá',
    'cerrará',
    'entrará',
    'enviará',
    'recibirá',
    'tomará',
    'usará',
    'valdría',
    'así',
    'aquí',
    'allí',
    'sí',
    'mí',
    'qué',
    'té',
    'café',
    'bebé',
    'allá',
    'guaraní',
    'ají',
    'maní',
    'dé',
    'esté',
    'sé',
    'entendí',
    'anoté',
    'conté',
    'encontré',
    'leí',
    'instalará',
    'intentará',
    // terminadas em ás, és ou ís, certas
    'más',
    'además',
    'después',
    'detrás',
    'atrás',
    'jamás',
    'demás',
    'quizás',
    'compás',
    'país',
    'países',
    'interés',
    'través',
    'francés',
    'inglés',
    'portugués',
    'revés',
    'adiós',
    'cortés',
    'cafés',
  ].map((p) => p.normalize('NFC')),
);

/** O pronome e as formas do presente que só existem no "vos" (ou no "tú", que também não é usado). */
const PRONOMES =
  /(?<!\p{L})(vos|sos|vosotros|tu|tus|tú|te|ti|tuyo|tuya|tuyos|tuyas|contigo|acá|tienes|puedes|quieres|sabes|debes|haces|eres|vas|has)(?!\p{L})/giu;

/** Palavra que termina em á, é, í (imperativo agudo) ou em ás, és, ís (presente do "vos"), com letra antes. */
const AGUDA = /(?<!\p{L})\p{L}+(?:[áéí]|[áéí]s)(?!\p{L})/giu;

/** Passado de "vos"/"tú" (recibiste, contaste, leíste): usted diz recibió, contó, leyó. Existe, triste e as outras palavras certas ficam fora. */
const PASSADO_DO_VOS = /(?<!\p{L})\p{L}{2,}(?:aste|iste|íste)(?!\p{L})/giu;
const PASSADO_CERTO = new Set([
  'existe',
  'persiste',
  'insiste',
  'consiste',
  'resiste',
  'asiste',
  'desiste',
  'subsiste',
  'chiste',
  'triste',
  'alpiste',
  'viste',
  'contraste',
  'desgaste',
  'baste',
  'traste',
  'paste',
  'este',
  'oeste',
]);

/** O imperativo com pronome ligado, que perde o acento (actualizala, pedile, conectate, avisame). Lista fechada: outras palavras entram aqui. */
const COM_PRONOME =
  /(?<!\p{L})(actualizala|actualizalo|avisale|avisame|avisala|cobrale|conectate|pedile|pedime|abrilo|abrila|dejala|dejalo|hacelo|hacela|usala|usalo|probala|probalo|mirala|mirame|intentalo|intentala|revisala|revisalo|esperala|esperalo|decile|decime|mostrale|mostrame|llamalo|llamala|fijate|acordate|asegurate|registrate|identificate|comunicate|ponete|quedate|sentate|apurate|animate|cuidate|volvete|pasame|sacala|sacalo|borrala|borralo)(?!\p{L})/giu;

/** Todas as formas de "vos" que o texto tem (vazio quando não há nenhuma). */
export function acharVoseo(texto: string): string[] {
  const achados: string[] = [];
  const t = texto.normalize('NFC');
  for (const m of t.matchAll(PRONOMES)) achados.push(m[0]);
  for (const m of t.matchAll(COM_PRONOME)) achados.push(m[0]);
  for (const m of t.matchAll(PASSADO_DO_VOS)) {
    if (!PASSADO_CERTO.has(m[0].toLowerCase())) achados.push(m[0]);
  }
  for (const m of t.matchAll(AGUDA)) {
    if (!PALAVRAS_CERTAS.has(m[0].toLowerCase())) achados.push(m[0]);
  }
  return achados;
}

/**
 * Os textos entre aspas do código-fonte de um arquivo de textos (aspas simples, duplas ou crase), sem os comentários e sem as
 * chaves de objeto (`'Já pago': 'Ya pagado'` entrega só o valor; a chave é o texto em português que o servidor manda).
 */
export function textosDoCodigo(fonte: string): string[] {
  const semComentarios = fonte
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const textos: string[] = [];
  const literal = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  for (const m of semComentarios.matchAll(literal)) {
    const antes = /(^|[{,])\s*$/.exec(semComentarios.slice(Math.max(0, m.index - 80), m.index));
    const depois = /^\s*:/.exec(semComentarios.slice(m.index + m[0].length));
    const ehChave = antes !== null && depois !== null;
    if (!ehChave) textos.push(m[1] ?? m[2] ?? m[3] ?? '');
  }
  return textos;
}
