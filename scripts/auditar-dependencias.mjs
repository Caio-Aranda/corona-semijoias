// Passo `npm audit` do CI: como `npm audit --audit-level=high`, menos a excecao documentada em
// docs/decisoes/excecao-audit-tar.md. Sem excecoes ativas, equivale ao comando simples.
import { spawnSync } from 'node:child_process';
import { avaliarAuditoria } from './lib/auditoria.mjs';

function npmJson(args) {
  const r = spawnSync('npm', [...args, '--json'], {
    encoding: 'utf8',
    shell: false,
    maxBuffer: 64 * 1024 * 1024,
  });
  return JSON.parse(r.stdout || '{}');
}

const resultado = avaliarAuditoria(
  npmJson(['audit']),
  npmJson(['ls', '--omit=dev', '--all', '--package-lock-only']),
);
for (const linha of resultado.ignorados) console.log(`Ignorado pela excecao documentada: ${linha}`);
if (!resultado.ok) {
  console.error('Vulnerabilidade alta ou critica fora da excecao:');
  for (const m of resultado.motivos) console.error(`  - ${m}`);
  process.exit(1);
}
console.log('Nenhuma vulnerabilidade alta ou critica fora da excecao documentada.');
