#!/usr/bin/env node
// Dev-Watch: Änderung an web/, server/*.mjs, tools/, data/labels.txt
//   → node --check → ./deploy.sh (build + scp + Neustart auf vm-namefab)
//   → cmux-Browser (127.0.0.1:18090) neu laden.
// Start: node tools/dev-watch.mjs   (Env: HOST=vm-namefab, PORT=18090, SURFACE=surface:N)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(ROOT);
const HOST = process.env.HOST || 'vm-namefab';
const PORT = process.env.PORT || '18090';
const DEBOUNCE = 400;
const WATCH = ['web', 'server', 'tools', 'data/labels.txt', 'data/accessone.txt', 'build.mjs'];
// generierte/Fremd-Dateien ignorieren (sonst Endlosschleife)
const IGNORE = /(^|\/)(index\.html|\.DS_Store|__pycache__|.*\.(log|swp|tmp|pyc))$|~$/;

const t = () => new Date().toTimeString().slice(0, 8);
const say = (icon, msg) => console.log(`${t()} ${icon} ${msg}`);
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', ...opts });

function ensureTunnel() {
  const ok = () => sh('curl', ['-s', '-m', '4', '-o', '/dev/null', '-w', '%{http_code}', `127.0.0.1:${PORT}/api/stats`]).stdout === '200';
  if (ok()) return true;
  say('🔌', `Tunnel ${PORT} tot → neu starten`);
  sh('ssh', ['-f', '-N', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=30', '-L', `${PORT}:127.0.0.1:8090`, HOST]);
  return ok();
}

function browserSurface() {
  if (process.env.SURFACE) return process.env.SURFACE;
  const tree = sh('cmux', ['tree']).stdout || '';
  const m = tree.match(new RegExp(`(surface:\\d+) \\[browser\\][^\\n]*${PORT}`));
  return m && m[1];
}

function reload() {
  const s = browserSurface();
  if (!s) return say('⚠️', `kein cmux-Browser auf :${PORT} gefunden (SURFACE=surface:N setzen)`);
  const r = sh('cmux', ['browser', '--surface', s, 'reload']);
  r.status === 0 ? say('🔄', `Browser ${s} neu geladen`) : say('⚠️', `reload fehlgeschlagen: ${(r.stderr || r.stdout).trim()}`);
}

function syntaxCheck() {
  for (const f of fs.readdirSync('server').filter((f) => f.endsWith('.mjs'))) {
    const r = sh('node', ['--check', `server/${f}`]);
    if (r.status !== 0) { say('❌', `Syntaxfehler server/${f} – Deploy abgebrochen, alter Server läuft weiter\n${r.stderr.trim()}`); return false; }
  }
  return true;
}

let running = false, pending = new Set(), timer = null;

async function cycle(files) {
  running = true;
  say('📝', `Änderung: ${[...files].join(', ')}`);
  const t0 = performance.now();
  if (syntaxCheck()) {
    say('🚀', `deploy → ${HOST} …`);
    const r = await new Promise((res) => {
      const p = spawn('./deploy.sh', [HOST], { stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
      p.on('close', (code) => res({ code, out }));
    });
    const dt = ((performance.now() - t0) / 1000).toFixed(1);
    if (r.code === 0 && /"cached"/.test(r.out)) {
      say('✅', `deployed in ${dt}s · ${r.out.trim().split('\n').pop()}`);
      ensureTunnel();
      reload();
    } else {
      say('❌', `Deploy fehlgeschlagen (${dt}s, exit ${r.code}) – Server-Status unklar:\n${r.out.trim().split('\n').slice(-8).join('\n')}`);
    }
  }
  running = false;
  if (pending.size) { const f = pending; pending = new Set(); cycle(f); }
}

function onChange(rel) {
  if (IGNORE.test(rel)) return;
  pending.add(rel);
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (running) return; // cycle() startet danach selbst mit pending
    const f = pending; pending = new Set(); cycle(f);
  }, DEBOUNCE);
}

for (const w of WATCH) {
  if (!fs.existsSync(w)) { say('⚠️', `${w} fehlt – übersprungen`); continue; }
  fs.watch(w, { recursive: true }, (_ev, name) => onChange(fs.statSync(w).isDirectory() ? path.join(w, name || '') : w));
}
say('👀', `Dev-Watch aktiv: ${WATCH.join(', ')} → ${HOST} · Browser :${PORT} (${browserSurface() || 'KEINER'})`);
say('🔎', ensureTunnel() ? `Tunnel ok, Server antwortet` : `Tunnel/Server antwortet NICHT`);
