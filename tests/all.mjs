// Runs every test: npm test. Only some: npm test -- emi top-line. The screen tests need Python with Playwright (pip install playwright, then playwright install chromium).
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const dir = import.meta.dirname, only = process.argv.slice(2), bad = [], out = fs.mkdtempSync(path.join(os.tmpdir(), 'money-desk-'));
const r = spawnSync('node', ['--test', dir + '/core.test.mjs'], { encoding: 'utf8' }); console.log(r.status ? r.stdout : `ok    money maths (${r.stdout.match(/pass (\d+)/)?.[1]} tests)`); if (r.status) bad.push('money maths');
if (spawnSync('python3', ['-c', 'import playwright']).status) { console.log('FAIL  screen tests did not run: Playwright for Python is missing'); process.exit(1); }
const list = fs.readdirSync(dir + '/screens').filter(f => f.endsWith('.py') && f !== 'common.py' && (!only.length || only.includes(f.slice(0, -3))));
const one = (f, port) => new Promise(ok => {
  const srv = spawn('node', [dir + '/server.mjs', port], { stdio: ['ignore', 'pipe', 'pipe'] }); let log = '', t = Date.now();
  srv.stderr.on('data', d => log += d);
  srv.stdout.once('data', () => { const p = spawn('python3', [dir + '/screens/' + f], { env: { ...process.env, PORT: port, OUT: out, PYTHONDONTWRITEBYTECODE: '1' } }); p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d); p.on('close', code => { srv.kill(); const good = !code && /ALL OK/.test(log) && /errors \[\]/.test(log); console.log(`${good ? 'ok   ' : 'FAIL '} ${f.slice(0, -3)} (${Math.round((Date.now() - t) / 1000)} s)`); if (!good) { bad.push(f); console.log(log.slice(-1800)); } ok(); }); });
});
let i = 0; await Promise.all([0, 1, 2].map(async k => { while (i < list.length) await one(list[i++], 8200 + k * 10); }));
console.log(bad.length ? `\n${bad.length} failed: ${bad.join(', ')}` : `\nAll passed. Screenshots: ${out}`); process.exit(bad.length ? 1 : 0);
