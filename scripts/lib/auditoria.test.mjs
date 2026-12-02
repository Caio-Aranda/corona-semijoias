import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avaliarAuditoria } from './auditoria.mjs';

const aviso = (name, severity = 'high') => ({ source: 1, name, severity, title: 'x', url: 'u' });
const auditar = (...vias) => ({ vulnerabilities: { p: { via: vias } } });
const semProducao = { dependencies: {} };
const hoje = new Date('2026-12-02T00:00:00Z');

test('aviso alto do tar so em ferramenta de build passa', () => {
  const r = avaliarAuditoria(auditar(aviso('tar'), 'tar'), semProducao, hoje);
  assert.equal(r.ok, true);
  assert.equal(r.ignorados.length, 1);
});

test('aviso alto de outro pacote reprova', () => {
  assert.equal(
    avaliarAuditoria(auditar(aviso('tar'), aviso('outro', 'critical')), semProducao, hoje).ok,
    false,
  );
});

test('aviso moderado nao reprova', () => {
  assert.equal(
    avaliarAuditoria(auditar(aviso('minimatch', 'moderate')), semProducao, hoje).ok,
    true,
  );
});

test('tar em dependencia de producao reprova', () => {
  const producao = { dependencies: { a: { dependencies: { tar: {} } } } };
  assert.equal(avaliarAuditoria(auditar(aviso('tar')), producao, hoje).ok, false);
});

test('excecao vencida reprova', () => {
  assert.equal(
    avaliarAuditoria(auditar(aviso('tar')), semProducao, new Date('2027-02-01T00:00:00Z')).ok,
    false,
  );
});
