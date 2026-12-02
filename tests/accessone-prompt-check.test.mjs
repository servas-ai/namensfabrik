import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CandidateApplyError,
  applyCandidateLines,
  validateCandidate,
  validateCandidateLines,
} from '../tools/accessone-prompt-check.mjs';

const now = Date.now();

function context(overrides = {}) {
  return {
    now,
    existingNames: new Set(),
    existingDomains: new Set(),
    premium: {},
    brandSnapshot: {},
    registeredBrands: new Set(),
    knownBrands: new Set(['onelogin', 'okta']),
    ...overrides,
  };
}

function available(domain) {
  return { [domain]: { available: true, premium: false, t: now } };
}

function temporaryRepo(t, premium = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'namensfabrik-prompt-'));
  const data = path.join(root, 'data');
  fs.mkdirSync(data, { recursive: true });
  fs.writeFileSync(path.join(data, 'accessone-en.txt'), 'oldname\n');
  fs.writeFileSync(path.join(data, 'ALLE-NAMEN.txt'), 'oldname\n');
  fs.writeFileSync(path.join(data, 'premium.json'), JSON.stringify(premium));
  fs.writeFileSync(path.join(data, 'brand-snapshot.json'), '{}');
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('misst die Domain-Label-Länge ohne fließende TLD', () => {
  const result = validateCandidate('trustlogin|in', context({ premium: available('trustlog.in') }));
  assert.deepEqual(result.errors, []);
  assert.equal(result.label, 'trustlog');
  assert.equal(result.domain, 'trustlog.in');
});

test('nutzt die Bedeutungen von .ac und .codes', () => {
  const access = validateCandidate('sureac|ac', context({ premium: available('sure.ac') }));
  const codes = validateCandidate('safecodes|codes', context({ premium: available('safe.codes') }));
  assert.deepEqual(access.errors, []);
  assert.deepEqual(codes.errors, []);
});

test('akzeptiert die Prompt-Beispiele safe.is und safe.sh', () => {
  const isDomain = validateCandidate('safeis|is', context({ premium: available('safe.is') }));
  const shDomain = validateCandidate('safesh|sh', context({ premium: available('safe.sh') }));
  assert.deepEqual(isDomain.errors, []);
  assert.deepEqual(shDomain.errors, []);
});

test('blockiert .id und .in ohne echten Log-/Sign-Wortfluss', () => {
  const id = validateCandidate('sureid|id', context());
  const noFlow = validateCandidate('trustmein|in', context());
  assert.ok(id.errors.some((error) => error.includes('TLD')));
  assert.ok(noFlow.errors.some((error) => error.includes('Login')));
});

test('blockiert zu lange Labels und fehlende Semantik', () => {
  const tooLong = validateCandidate('securelogin', context());
  const noLogin = validateCandidate('safeguard', context());
  assert.ok(tooLong.errors.some((error) => error.includes('9 Zeichen')));
  assert.ok(noLogin.errors.some((error) => error.includes('Login')));
});

test('blockiert Keylogger-Beiklang und Verbindungsbegriffe', () => {
  assert.ok(validateCandidate('keylogin', context()).errors.some((error) => error.includes('Beiklang')));
  assert.ok(validateCandidate('safelink', context()).errors.some((error) => error.includes('Beiklang')));
});

test('blockiert unbekannte TLDs und fehlerhafte Suffixkodierung', () => {
  assert.ok(validateCandidate('securekey|xyz', context()).errors.some((error) => error.includes('TLD')));
  assert.ok(validateCandidate('safelogin|me', context()).errors.some((error) => error.includes('enden')));
});

test('blockiert Premium-Domains und bekannte aktive Marken', () => {
  const premium = validateCandidate('trustlogin|in', context({
    premium: { 'trustlog.in': { available: true, premium: true, t: now } },
  }));
  const brand = validateCandidate('safelog', context({
    brandSnapshot: { safelog: { tm: [{ s: 'Registered' }] } },
  }));
  assert.ok(premium.errors.some((error) => error.includes('Premium')));
  assert.ok(brand.errors.some((error) => error.includes('aktive Marke')));
});

test('überspringt vorhandene Namen und erkennt Duplikate im Kandidatenblock', () => {
  const report = validateCandidateLines(
    ['oldname', 'trustlogin|in', 'trustlogin|in'],
    context({
      existingNames: new Set(['oldname']),
      existingDomains: new Set(['trustlog.in']),
      premium: available('trustlog.in'),
    }),
  );
  assert.equal(report.skippedExisting.length, 2);
  assert.equal(report.duplicates.length, 1);
});

test('appendet nur neue verifizierte Namen und sortiert ALLE-NAMEN', (t) => {
  const root = temporaryRepo(t, available('trustlog.in'));
  const result = applyCandidateLines(['trustlogin|in'], { root });
  const data = path.join(root, 'data');
  assert.equal(result.added, 1);
  assert.equal(fs.readFileSync(path.join(data, 'accessone-en.txt'), 'utf8'), 'oldname\ntrustlogin|in\n');
  assert.equal(fs.readFileSync(path.join(data, 'ALLE-NAMEN.txt'), 'utf8'), 'oldname\ntrustlogin\n');
});

test('verweigert unbekannte Domainstatus ohne explizite Freigabe und schreibt nichts', (t) => {
  const root = temporaryRepo(t);
  const data = path.join(root, 'data');
  assert.throws(
    () => applyCandidateLines(['trustlogin|in'], { root }),
    CandidateApplyError,
  );
  assert.equal(fs.readFileSync(path.join(data, 'accessone-en.txt'), 'utf8'), 'oldname\n');
  assert.equal(fs.readFileSync(path.join(data, 'ALLE-NAMEN.txt'), 'utf8'), 'oldname\n');
  const result = applyCandidateLines(['trustlogin|in'], { root, allowUnverified: true });
  assert.equal(result.added, 1);
  assert.equal(result.unverified, 1);
});

test('verändert bei ungültigen Kandidaten keine kanonischen Dateien', (t) => {
  const root = temporaryRepo(t, available('keylog.in'));
  const data = path.join(root, 'data');
  assert.throws(
    () => applyCandidateLines(['keylogin|in'], { root }),
    CandidateApplyError,
  );
  assert.equal(fs.readFileSync(path.join(data, 'accessone-en.txt'), 'utf8'), 'oldname\n');
  assert.equal(fs.readFileSync(path.join(data, 'ALLE-NAMEN.txt'), 'utf8'), 'oldname\n');
});
