// Saves everything on this device first (works offline), then keeps the Google Sheet and other devices in step.
import * as C from './core.js';
export const S = C.makeState();
let db; const subs = [];
export const onChange = f => subs.push(f);
const emit = why => subs.forEach(f => f(why));
const pr = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('Could not save on this device.')); });

const raw = { get: (k, d = null) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
// Who is using this device. null = nobody yet, {guest: true} = no account
export const user = () => raw.get('mduser');
export const setUser = u => raw.set('mduser', u);
const pre = u => u && !u.guest ? `md_${u.id}_` : 'md_', dbName = u => u && !u.guest ? 'money-desk-' + u.id : 'money-desk';
export const dev = { get: (k, d) => raw.get(pre(user()) + k, d), set: (k, v) => raw.set(pre(user()) + k, v) }; // small settings that belong to this person on this device
const openDb = name => { const rq = indexedDB.open(name, 1); rq.onupgradeneeded = () => { rq.result.createObjectStore('rec', { keyPath: 'id' }); rq.result.createObjectStore('photo', { keyPath: 'id' }); }; return pr(rq); };
const dropDb = name => new Promise(ok => { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = ok; });
export async function open() {
  db = await openDb(dbName(user())); db.onversionchange = () => db.close();
  const rows = await pr(db.transaction('rec').objectStore('rec').getAll());
  rows.forEach(r => S.recs.set(r.id, r)); S.cache = {};
  if (!rows.length) await saveRaw(C.seed());
  navigator.storage?.persist?.().catch(() => {});
}
// Entries made before logging in, on this device only
export async function guestCount() { try { if (indexedDB.databases && !(await indexedDB.databases()).some(d => d.name === 'money-desk')) return 0; const g = await openDb('money-desk'), n = (await pr(g.transaction('rec').objectStore('rec').getAll())).filter(r => r.t === 'tx' && !r.x).length; g.close(); return n; } catch { return 0; } }
// Moves the device onto an account. keep = bring the entries made without an account along
export async function enter(u, keep) {
  const was = user(); if (was && !was.guest && was.id !== u.id) await wipeUser(was); if (db) { db.close(); db = null; }
  if (keep) {
    const g = await openDb('money-desk'), n = await openDb(dbName(u)), all = s => pr(g.transaction(s).objectStore(s).getAll()), recs = await all('rec'), pics = await all('photo');
    const t = n.transaction(['rec', 'photo'], 'readwrite'); recs.forEach(r => t.objectStore('rec').put({ ...r, s: 1 })); pics.forEach(p => t.objectStore('photo').put({ ...p, s: 1 })); await done(t); g.close(); n.close(); raw.set(`md_${u.id}_seq`, 0);
  }
  setUser(u); if (keep) await dropDb('money-desk');
}
async function wipeUser(u) { await dropDb(dbName(u)); try { Object.keys(localStorage).filter(k => k.startsWith(pre(u)) && (!u.guest || !/^md_u[0-9a-f]{14}_/.test(k))).forEach(k => localStorage.removeItem(k)); } catch {} }
async function saveRaw(recs) {
  if (!recs.length) return;
  const t = db.transaction('rec', 'readwrite'), o = t.objectStore('rec'); recs.forEach(r => o.put(r)); await done(t);
  recs.forEach(r => S.recs.set(r.id, r)); S.cache = {};
}
export const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const stamp = id => Math.max(Date.now(), (S.recs.get(id)?.u || 0) + 1);
// write([{id, t, d}]) saves whole records. {id, x:1} deletes, {id, x:0} brings back.
export async function write(list) {
  const recs = list.map(r => { const old = S.recs.get(r.id); return { id: r.id, t: r.t || old?.t, u: stamp(r.id), x: r.x ? 1 : 0, s: 1, d: r.d || old?.d || {} }; }).filter(r => r.t);
  await saveRaw(recs); emit('write'); syncSoon();
}
export const save = (t, d, id = uid(t[0])) => { const { id: _, ...c } = d; return write([{ id, t, d: c }]).then(() => id); };
export const patch = (id, d) => { const r = S.recs.get(id); return write([{ id, d: { ...r.d, ...d } }]); };
export const remove = (...ids) => write(ids.map(id => ({ id, x: 1 })));
export const setPref = d => write([{ id: 'settings', t: 'set', d: { ...(S.recs.get('settings')?.d || {}), ...d } }]);
export async function runDue() { let n = 0; for (let i = 0; i < 3; i++) { const e = C.dueEntries(S); if (!e.length) break; await write(e.map(x => ({ id: x.id, t: 'tx', d: x.d }))); n += e.length; } return n; }

/* ---------- receipt photos ---------- */
export async function putPhoto(data) { const id = uid('p'); const t = db.transaction('photo', 'readwrite'); t.objectStore('photo').put({ id, data, s: 1 }); await done(t); syncSoon(); return id; }
export async function getPhoto(id) {
  const r = await pr(db.transaction('photo').objectStore('photo').get(id)); if (r) return r.data;
  if (!syncOn()) return null;
  try { const o = await api('photoGet', { id }); if (o.data) { const t = db.transaction('photo', 'readwrite'); t.objectStore('photo').put({ id, data: o.data, s: 0 }); await done(t); return o.data; } } catch {}
  return null;
}
const allPhotos = () => pr(db.transaction('photo').objectStore('photo').getAll());

/* ---------- account and sync ---------- */
export const sync = { state: 'off', msg: '', at: dev.get('syncAt') };
export const syncOn = () => !!user()?.token;
let timer, busy = false, again = false;
export function syncSoon(ms = 1500) { if (!syncOn() || user().out) return; clearTimeout(timer); timer = setTimeout(syncNow, ms); }
export async function api(fn, arg = {}, token = user()?.token) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 60000);
  try {
    const r = await fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fn, arg, token }), signal: ac.signal });
    const j = await r.json(); if (j.e) { if ((j.c === 'AUTH' || (j.c === 'MUST' && fn === 'sync')) && syncOn()) { setUser({ ...user(), out: 1 }); emit('out'); } throw Object.assign(new Error(j.e), { code: j.c || 'ERR' }); } return j.r;
  } catch (e) { if (e.code && typeof e.code === 'string') throw e; throw new Error(navigator.onLine === false ? 'You are offline. Changes are saved on this device.' : e.name === 'AbortError' ? 'The server took too long to answer.' : 'The server could not be reached. Try again.'); }
  finally { clearTimeout(t); }
}
// The password is scrambled here, so it never leaves this device as typed
// ks is a random salt kept with the account, so changing the email or username never breaks the password
export const newSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
export const saltOf = async login => (await api('salt', { login })).ks;
export async function scramble(ks, pw) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('money-desk:' + ks), iterations: 210000 }, k, 256))].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const device = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Mac/.test(u) ? 'Mac' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : 'Other'; };
export const unsent = () => [...S.recs.values()].filter(r => r.s && r.u > 1).length;
export async function logout() { const u = user(); clearTimeout(timer); if (u?.token && !u.out) try { await api('logout'); } catch {} if (db) db.close(); await wipeUser(u); setUser(null); }
export async function syncNow() {
  if (!syncOn() || user().out) return; if (busy) { again = true; return; }
  busy = true; sync.state = 'busy'; emit('sync'); let changed = false;
  try {
    for (let g = 0; g < 500; g++) {
      const dirty = [...S.recs.values()].filter(r => r.s).slice(0, 300), seq = dev.get('seq', 0);
      const r = await api('sync', { since: seq, recs: dirty.map(({ id, t, u, x, d }) => ({ id, t, u, x, d })) });
      if (r.me) { const { must, ...me } = r.me; setUser({ ...user(), ...me }); }
      const got = [];
      for (const n of r.recs) { const o = S.recs.get(n.id); if (!o || n.u > o.u || (n.u === o.u && o.s)) { got.push({ ...n, s: 0 }); if (!o || n.u > o.u) changed = true; } }
      const have = new Set(got.map(n => n.id));
      for (const o of dirty) { const c = S.recs.get(o.id); if (c.u === o.u && !have.has(o.id)) got.push({ ...c, s: 0 }); }
      await saveRaw(got); dev.set('seq', r.seq);
      if (!r.more && ![...S.recs.values()].some(x => x.s)) break;
    }
    for (const p of await allPhotos()) if (p.s) { const x = C.live(S, 'tx').find(x => x.photos?.includes(p.id)); await api('photoPut', { id: p.id, data: p.data, date: x?.date }); const t = db.transaction('photo', 'readwrite'); t.objectStore('photo').put({ ...p, s: 0 }); await done(t); }
    sync.state = 'ok'; sync.msg = ''; sync.at = Date.now(); dev.set('syncAt', sync.at);
  } catch (e) { sync.state = 'error'; sync.msg = e.message; }
  busy = false; emit(changed ? 'remote' : 'sync'); if (again) { again = false; syncSoon(300); }
}

/* ---------- backup ---------- */
export async function backupBlob() { return new Blob([JSON.stringify({ app: 'money-desk', v: 1, at: new Date().toISOString(), recs: [...S.recs.values()].map(({ s, ...r }) => r), photos: (await allPhotos()).map(({ s, ...p }) => p) })], { type: 'application/json' }); }
export async function restore(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('This file is not a Money Desk backup.'); }
  if (j?.app !== 'money-desk' || !Array.isArray(j.recs)) throw new Error('This file is not a Money Desk backup.');
  const ok = j.recs.filter(r => typeof r.id === 'string' && /^[\w-]{1,120}$/.test(r.id) && C.TYPES.includes(r.t) && r.d && typeof r.d === 'object'), ids = new Set(ok.map(r => r.id));
  if (!ok.length) throw new Error('This backup is empty.');
  await write([...[...S.recs.values()].filter(r => !ids.has(r.id) && !r.x).map(r => ({ id: r.id, x: 1 })), ...ok.map(r => ({ id: r.id, t: r.t, d: r.d, x: r.x }))]);
  const t = db.transaction('photo', 'readwrite'); for (const p of j.photos || []) if (/^[\w-]+$/.test(p.id) && /^data:image\//.test(p.data)) t.objectStore('photo').put({ id: p.id, data: p.data, s: 1 }); await done(t);
  return ok.filter(r => r.t === 'tx' && !r.x).length;
}
export async function eraseAll() {
  await write([...S.recs.values()].filter(r => !r.x || r.t === 'set').map(r => ({ id: r.id, x: 1, d: r.t === 'set' ? {} : undefined })));
  await write(C.seed());
}
export async function wipeDevice() { const u = user(); if (db) db.close(); await wipeUser(u || { guest: true }); setUser(null); }
