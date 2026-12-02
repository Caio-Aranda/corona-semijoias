// Regras do passo `npm audit` do CI (job `dependencias`). Ver docs/decisoes/excecao-audit-tar.md.
//
// EXCECAO PROVISORIA (issue #366): avisos de severidade alta do pacote `tar`.
// Para REMOVER: apague EXCECOES abaixo (ou deixe a lista vazia) e volte o passo do CI para
// `npm audit --audit-level=high`; apague tambem o teste correspondente em auditoria.test.mjs.
export const EXCECOES = [
  {
    pacote: 'tar',
    motivo:
      'node-gyp ainda exige tar 7 (tar 8 quebra o node-gyp); so corrigido em tar >=8.0.2. Ferramenta de build, fora do pacote dos apps.',
    expira: '2027-01-31',
  },
];

const GRAVES = new Set(['high', 'critical']);

/**
 * @param {object} auditoria saida de `npm audit --json`
 * @param {object} arvoreProducao saida de `npm ls --omit=dev --json --all` (dependencias de producao)
 * @param {Date} hoje
 * @returns {{ ok: boolean, motivos: string[], ignorados: string[] }}
 */
export function avaliarAuditoria(auditoria, arvoreProducao, hoje = new Date()) {
  const motivos = [];
  const ignorados = [];
  const vulns = auditoria.vulnerabilities ?? {};
  for (const [pacote, v] of Object.entries(vulns)) {
    for (const via of v.via ?? []) {
      if (typeof via === 'string' || !GRAVES.has(via.severity)) continue;
      const excecao = EXCECOES.find((e) => e.pacote === via.name);
      if (!excecao) {
        motivos.push(`${via.name}: ${via.title} (${via.url})`);
      } else if (hoje > new Date(`${excecao.expira}T23:59:59Z`)) {
        motivos.push(
          `Excecao de ${via.name} venceu em ${excecao.expira}: ${via.title} (${via.url})`,
        );
      } else if (estaEmProducao(arvoreProducao, via.name)) {
        motivos.push(
          `${via.name} esta nas dependencias de producao, a excecao nao vale: ${via.title} (${via.url})`,
        );
      } else {
        ignorados.push(`${pacote} -> ${via.name}: ${via.title}`);
      }
    }
  }
  return {
    ok: motivos.length === 0,
    motivos: [...new Set(motivos)],
    ignorados: [...new Set(ignorados)],
  };
}

function estaEmProducao(no, nome) {
  for (const [filho, dados] of Object.entries(no?.dependencies ?? {})) {
    if (filho === nome || estaEmProducao(dados, nome)) return true;
  }
  return false;
}
