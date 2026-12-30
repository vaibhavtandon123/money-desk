// Local test server: the app, the /api function, and the Apps Script backend running on stand-ins for Google's services.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto';
import { onRequestPost } from '../functions/api.js';
const root = path.resolve(import.meta.dirname, '..'), port = +process.argv[2] || 8123;
const cells = { Data: [] }, props = {}, files = {};
const sheet = n => ({ setName() {}, getMaxRows: () => 1e6, getLastRow: () => cells[n].length, setFrozenRows() {}, clearContents() { cells[n] = []; }, insertRowsAfter() {}, getRange: (r, c, h = 1, w = 1) => { const o = { setNumberFormat: () => o, setFontWeight: () => o, setValues(v) { if (v.length !== h || v.some(x => x.length !== w)) throw new Error('range size mismatch'); v.forEach((x, i) => cells[n][r - 1 + i] = x.map(String)); return o; }, getValues: () => cells[n].slice(r - 1, r - 1 + h).map(x => [...x]) }; return o; } });
const ss = { getId: () => 'SID', getSheets: () => [sheet('Data')], getSheetByName: n => cells[n] ? sheet(n) : null, insertSheet: n => (cells[n] = [], sheet(n)) };
const folder = { getFoldersByName: () => ({ hasNext: () => true, next: () => folder }), getFilesByName: n => ({ hasNext: () => !!files[n], next: () => ({ getBlob: () => files[n] }) }), createFile: b => { files[b.n] = b; }, getFiles: () => ({ hasNext: () => false }) };
const trig = { timeBased: () => trig, atHour: () => trig, everyDays: () => trig, everyMinutes: () => trig, create() {} };
const G = { console, JSON, Date, Math, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) }, SpreadsheetApp: { create: () => ss, openById: () => ss, flush() {} }, DriveApp: { getRootFolder: () => folder, getFileById: () => ({ moveTo() {}, makeCopy() {} }) }, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => trig, deleteTrigger() {} }, Logger: { log() {} }, LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) }, ContentService: { MimeType: {}, createTextOutput: t => ({ setMimeType: () => t }) }, Utilities: { sleep() {}, getUuid: () => crypto.randomUUID(), DigestAlgorithm: {}, computeDigest: (_, s) => [...crypto.createHash('sha256').update(s).digest()].map(b => b > 127 ? b - 256 : b), base64Decode: s => Buffer.from(s, 'base64'), base64Encode: b => Buffer.from(b).toString('base64'), newBlob: (b, t, n) => ({ n, getBytes: () => b, getContentType: () => t }), formatDate: () => '2027-01-01' } };
vm.createContext(G); vm.runInContext(fs.readFileSync(root + '/apps-script/Code.gs.txt', 'utf8'), G); G.setup();
http.createServer((q, s) => { let b = ''; q.on('data', d => b += d).on('end', () => s.end(G.doPost({ postData: { contents: b } }))); }).listen(port + 1);
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' }, head = {};
fs.readFileSync(root + '/_headers', 'utf8').split('\n').forEach(l => { const m = l.match(/^\s+([\w-]+): (.*)/); if (m && m[1] !== 'Strict-Transport-Security') head[m[1]] = m[2]; });
http.createServer((q, s) => {
  const u = new URL(q.url, 'http://localhost:' + port); let b = '';
  if (u.pathname === '/_key') return s.end(JSON.stringify({ key: props.KEY, rows: cells.Data.length, photos: Object.keys(files).length }));
  if (u.pathname === '/_daily') { G.daily(); return s.end(JSON.stringify(cells.Entries.slice(0, 4))); }
  if (u.pathname === '/api') return q.on('data', d => b += d).on('end', async () => { const r = await onRequestPost({ request: new Request(u, { method: 'POST', body: b || ' ', headers: { origin: u.origin } }), env: { APPS_SCRIPT_URL: `http://localhost:${port + 1}/` } }); s.setHeader('content-type', 'application/json'); s.end(await r.text()); });
  const f = path.join(root, u.pathname === '/' ? 'index.html' : path.normalize(u.pathname)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.statusCode = 404; return s.end(); }
  Object.entries(head).forEach(([k, v]) => s.setHeader(k, v)); s.setHeader('content-type', T[f.split('.').pop()] || 'text/plain'); s.end(fs.readFileSync(f));
}).listen(port, () => console.log('http://localhost:' + port));
