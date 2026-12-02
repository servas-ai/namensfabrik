#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_TLDS = new Set([
  'in', 'me', 'one', 'to', 'ac', 'is', 'so', 'sh', 'codes',
  'ai', 'io', 'app', 'com', 'eu', 'pro', 'link', 'cloud',
]);
const LOGIN_PARTS = ['login', 'log', 'signin', 'sign', 'pass', 'key', 'auth'];
const SAFE_PARTS = ['safe', 'secure', 'sicher', 'sure', 'trust', 'guard', 'vault', 'lock', 'ok'];
const BANNED_SINGLE = new Set(['login', 'key', 'pass', 'lock']);
const GERMAN_ONLY = new Set(['sicher', 'schutz', 'zugang', 'schluessel', 'wache', 'einlass', 'zutritt', 'pforte', 'torwart', 'tuer']);
const KNOWN_BRANDS = new Set([
  'onelogin', 'okta', 'auth0', 'keycloak', 'lastpass', 'dashlane',
  'bitwarden', 'onepassword', 'keeper', 'protonpass',
]);
const BLOCKED_RE = /(keylog(?:ger)?|pipeline|workflows?|connect(?:ion|ions)?|pipe|flow|link)/i;
const LIVE_MARK_RE = /(registered|eingetragen|angemeldet|filed)/i;
const SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function readLines(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function readJson(file) {
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error('JSON-Datei kann nicht gelesen werden: ' + file + ': ' + error.message);
  }
}

function hasLiveTrademark(record) {
  return Array.isArray(record?.tm) && record.tm.some((item) => LIVE_MARK_RE.test(String(item?.s || '')));
}

export function domainFromName(name, tld = '') {
  return name + '.' + (tld || 'com');
}

export function parseCandidate(raw, lineNumber = 0) {
  const line = String(raw ?? '').trim();
  if (!line || line.startsWith('#')) return null;

  const parts = line.split('|');
  const errors = [];
  if (parts.length > 2) errors.push('Format: name oder name|tld');

  const name = parts[0] || '';
  const tld = parts.length === 2 ? parts[1] : '';
  if (!/^[a-z]+$/.test(name)) errors.push('Name muss ausschließlich aus Kleinbuchstaben a-z bestehen');
  if (parts.length === 2 && !tld) errors.push('TLD fehlt nach dem Trennzeichen');
  if (tld && !/^[a-z]+$/.test(tld)) errors.push('TLD muss aus Kleinbuchstaben a-z bestehen');
  if (tld && !ALLOWED_TLDS.has(tld)) errors.push('TLD ist nicht im Prompt freigegeben: ' + tld);
  if (tld && !name.endsWith(tld)) errors.push('Name muss mit der angegebenen fließenden TLD enden');

  const label = tld && name.endsWith(tld) ? name.slice(0, -tld.length) : name;
  if (!label) errors.push('Domain-Label darf nicht leer sein');

  return {
    line: lineNumber,
    raw: line,
    name,
    tld,
    label,
    domain: label ? domainFromName(label, tld) : null,
    errors,
  };
}

export function validateCandidate(raw, context = {}) {
  const parsed = parseCandidate(raw);
  if (!parsed) return null;

  const errors = [...parsed.errors];
  const label = parsed.label;
  const loginSignal = LOGIN_PARTS.some((part) => label.startsWith(part) || label.endsWith(part)) ||
      (parsed.tld === 'in' && (label.endsWith('log') || label.endsWith('sign'))) ||
      (parsed.tld === 'me' && (label.startsWith('log') || label.startsWith('sign') || label.endsWith('log') || label.endsWith('sign'))) ||
      ['ac', 'codes', 'is', 'sh'].includes(parsed.tld);

  if (!parsed.errors.length) {
    if (label.length > 9) errors.push('Domain-Label ist länger als 9 Zeichen');
    if (BANNED_SINGLE.has(label)) errors.push('Einzelwort ist als Premium-/Markenname ausgeschlossen');
    if (GERMAN_ONLY.has(label)) errors.push('Rein deutsches Einzelwort ist ausgeschlossen');
    if (!loginSignal) errors.push('Login-/Identitätssignal fehlt');
    const safeSignal = SAFE_PARTS.some((part) => label.startsWith(part) || label.endsWith(part)) || ['is', 'so', 'sh'].includes(parsed.tld);
    if (!safeSignal) errors.push('Sicherheits-/Vertrauenssignal fehlt');
    if (BLOCKED_RE.test(label)) errors.push('Verbotener Beiklang: Verbindung, Pipeline, Workflow, Link oder Keylogger');
    const knownBrands = context.knownBrands || KNOWN_BRANDS;
    if (knownBrands.has(label) || knownBrands.has(parsed.name)) errors.push('Bekannte Marke kollidiert: ' + label);
  }

  const brandSnapshot = context.brandSnapshot || {};
  const markRecord = brandSnapshot[label];
  const registeredBrands = context.registeredBrands || new Set();
  const liveMark = registeredBrands.has(label) || hasLiveTrademark(markRecord);
  if (liveMark) errors.push('Exakte aktive Marke im lokalen Snapshot gefunden');

  const now = Number(context.now || Date.now());
  const domainInfo = (context.premium || {})[parsed.domain];
  const timestamp = Number(domainInfo?.t || 0);
  const fresh = Boolean(domainInfo) && timestamp > 0 &&
    timestamp <= now + 5 * 60 * 1000 &&
    now - timestamp <= SNAPSHOT_MAX_AGE_MS;

  let availability = 'unknown';
  if (fresh) {
    if (domainInfo.premium === true) errors.push('Premium-Domain laut aktuellem Snapshot');
    else if (domainInfo.available === false) errors.push('Domain laut aktuellem Snapshot vergeben');
    else if (domainInfo.available === true && domainInfo.premium === false) availability = 'available';
  }

  const brandStatus = liveMark ? 'registered' : markRecord ? 'snapshot_only' : 'not_checked';
  const warnings = [];
  if (availability !== 'available') warnings.push('Domainverfügbarkeit ist nicht frisch im lokalen Snapshot belegt');
  warnings.push('Wortfluss und Klang manuell prüfen');
  if (brandStatus !== 'registered') warnings.push('Live-Markenprüfung (TMview) bleibt erforderlich');

  return { ...parsed, errors, availability, brandStatus, warnings };
}

export function loadPromptContext(root = REPO_ROOT, now = Date.now()) {
  const dataDir = path.join(root, 'data');
  const existingNames = new Set(readLines(path.join(dataDir, 'ALLE-NAMEN.txt')));
  const existingDomains = new Set();

  for (const line of readLines(path.join(dataDir, 'accessone-en.txt'))) {
    const parts = line.split('|');
    const name = parts[0] || '';
    const tld = parts[1] || '';
    if (!/^[a-z]+$/.test(name)) continue;
    existingNames.add(name);
    const label = tld && name.endsWith(tld) ? name.slice(0, -tld.length) : name;
    if (label) existingDomains.add(domainFromName(label, tld));
  }

  const premium = {};
  if (fs.existsSync(dataDir)) {
    const files = fs.readdirSync(dataDir).filter((name) => /^premium.*\.json$/.test(name)).sort();
    for (const name of files) {
      const entries = readJson(path.join(dataDir, name));
      for (const [domain, value] of Object.entries(entries)) {
        const previous = premium[domain];
        if (!previous || Number(value?.t || 0) >= Number(previous?.t || 0)) premium[domain] = value;
      }
    }
  }

  const brandSnapshot = readJson(path.join(dataDir, 'brand-snapshot.json'));
  const registeredBrands = new Set();
  for (const [name, record] of Object.entries(brandSnapshot)) {
    if (hasLiveTrademark(record)) registeredBrands.add(name);
  }

  return {
    now,
    existingNames,
    existingDomains,
    premium,
    brandSnapshot,
    registeredBrands,
    knownBrands: KNOWN_BRANDS,
  };
}

export function validateCandidateLines(lines, context = {}) {
  const report = { valid: [], unverified: [], skippedExisting: [], invalid: [], duplicates: [] };
  const seenNames = new Set();
  const seenDomains = new Set();
  const existingNames = context.existingNames || new Set();
  const existingDomains = context.existingDomains || new Set();

  for (const [index, raw] of lines.entries()) {
    const parsed = parseCandidate(raw, index + 1);
    if (!parsed) continue;

    if (parsed.errors.length) {
      report.invalid.push(parsed);
      continue;
    }

    if (seenNames.has(parsed.name) || seenDomains.has(parsed.domain)) {
      report.duplicates.push(parsed);
      continue;
    }
    seenNames.add(parsed.name);
    seenDomains.add(parsed.domain);

    if (existingNames.has(parsed.name) || existingDomains.has(parsed.domain)) {
      report.skippedExisting.push(parsed);
      continue;
    }

    const candidate = validateCandidate(parsed.raw, context);
    candidate.line = parsed.line;
    if (candidate.errors.length) {
      report.invalid.push(candidate);
    } else if (candidate.availability === 'available') {
      report.valid.push(candidate);
    } else {
      report.unverified.push(candidate);
    }
  }

  return report;
}

export class CandidateApplyError extends Error {
  constructor(report) {
    super('Kandidatenliste ist nicht sicher einpflegbar; keine Datei wurde geändert.');
    this.name = 'CandidateApplyError';
    this.report = report;
  }
}

function atomicWrite(file, content) {
  const mode = fs.existsSync(file) ? (fs.statSync(file).mode & 0o777) : 0o644;
  const temporary = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temporary, content, { encoding: 'utf8', mode });
  try {
    fs.renameSync(temporary, file);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
}

export function applyCandidateLines(lines, options = {}) {
  const root = options.root || REPO_ROOT;
  const allowUnverified = options.allowUnverified === true;
  const dataDir = path.join(root, 'data');
  fs.mkdirSync(dataDir, { recursive: true });

  const lockPath = path.join(dataDir, '.accessone-apply.lock');
  let lockFd;
  try {
    lockFd = fs.openSync(lockPath, 'wx');
  } catch {
    throw new Error('Ein anderer AccessOne-Apply-Lauf hält bereits die Schreibsperre.');
  }

  try {
    const context = options.context || loadPromptContext(root);
    const report = validateCandidateLines(lines, context);
    if (report.invalid.length || report.duplicates.length || (!allowUnverified && report.unverified.length)) {
      throw new CandidateApplyError(report);
    }

    const additions = [...report.valid, ...(allowUnverified ? report.unverified : [])];
    if (!additions.length) {
      return {
        added: 0,
        skippedExisting: report.skippedExisting.length,
        verified: 0,
        unverified: 0,
        next: 'Keine Änderung erforderlich',
      };
    }

    const enPath = path.join(dataDir, 'accessone-en.txt');
    const allPath = path.join(dataDir, 'ALLE-NAMEN.txt');
    const oldEn = fs.readFileSync(enPath, 'utf8');
    const oldAll = fs.readFileSync(allPath, 'utf8');

    const append = additions.map((candidate) => candidate.raw).join('\n') + '\n';
    const newEn = oldEn + (oldEn && !oldEn.endsWith('\n') ? '\n' : '') + append;
    const allNames = new Set(oldAll.split(/\r?\n/).map((name) => name.trim()).filter(Boolean));
    for (const candidate of additions) allNames.add(candidate.name);
    const newAll = [...allNames].sort().join('\n') + '\n';

    let enWritten = false;
    try {
      atomicWrite(enPath, newEn);
      enWritten = true;
      atomicWrite(allPath, newAll);
    } catch (error) {
      if (enWritten) atomicWrite(enPath, oldEn);
      throw error;
    }

    return {
      added: additions.length,
      verified: report.valid.length,
      unverified: allowUnverified ? report.unverified.length : 0,
      skippedExisting: report.skippedExisting.length,
      domains: additions.map((candidate) => candidate.domain),
      brandReviewRequired: additions.length,
      next: 'python3 tools/rank.py',
    };
  } finally {
    if (lockFd !== undefined) fs.closeSync(lockFd);
    fs.rmSync(lockPath, { force: true });
  }
}

function compactReport(report) {
  return {
    valid: report.valid.length,
    unverified: report.unverified.length,
    skippedExisting: report.skippedExisting.length,
    duplicates: report.duplicates.map((item) => ({ line: item.line, raw: item.raw })),
    invalid: report.invalid.map((item) => ({ line: item.line, raw: item.raw, errors: item.errors })).slice(0, 30),
    unverifiedExamples: report.unverified.slice(0, 10).map((item) => item.domain),
  };
}

function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  const candidatePath = args[1] || 'data/accessone-candidates.txt';
  const allowUnverified = args.includes('--allow-unverified');

  if (command !== 'validate' && command !== 'apply') {
    console.error('Aufruf: node tools/accessone-prompt-check.mjs validate|apply [datei] [--allow-unverified]');
    process.exitCode = 2;
    return;
  }

  const resolvedCandidatePath = path.resolve(process.cwd(), candidatePath);
  const canonicalPath = path.join(REPO_ROOT, 'data', 'accessone-en.txt');
  if (command === 'apply' && resolvedCandidatePath === canonicalPath) {
    console.error('Die kanonische Namensliste darf nicht als Kandidatendatei verwendet werden.');
    process.exitCode = 2;
    return;
  }
  if (!fs.existsSync(resolvedCandidatePath)) {
    console.error('Kandidatendatei nicht gefunden: ' + resolvedCandidatePath);
    process.exitCode = 2;
    return;
  }

  const lines = fs.readFileSync(resolvedCandidatePath, 'utf8').split(/\r?\n/);
  if (command === 'validate') {
    const report = validateCandidateLines(lines, loadPromptContext(REPO_ROOT));
    console.log(JSON.stringify(compactReport(report), null, 2));
    if (report.invalid.length || report.duplicates.length) process.exitCode = 1;
    else if (report.unverified.length) process.exitCode = 2;
    return;
  }

  try {
    const result = applyCandidateLines(lines, { root: REPO_ROOT, allowUnverified });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    if (error.report) console.error(JSON.stringify(compactReport(error.report), null, 2));
    else console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
