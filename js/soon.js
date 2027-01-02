// The "Coming up" popup: each renewal and each friend's installment shows once, from 3 days before. Studio Desk link page.
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { set, money, M, dLabel, accs, accName } from './app.js';
import { inDays } from './subs.js'; import { collect } from './emi.js'; import { P } from './pages.js';
const { S } = St, { $, esc, ico, push, form, toast } = U;
const btn = (l, a, c = '') => `<button class="btn ${c}" data-a="${a}">${l}</button>`, day = d => dLabel(d).slice(5, -5);

// A backup that failed, or none for two days: told once, until one works again
function backupRow() {
  const u = St.user(); if (!St.syncOn() || !u || u.out || !u.bkAt && !u.bkErr) return []; const old = u.bkAt && Date.now() - u.bkAt > 50 * 36e5; if (!/Tap/.test(u.bkErr || '') && !old) return []; // while it is being tried again there is nothing to do
  return [{ k: `bk:${u.bkAt || 0}`, on: C.today(), i: 'save', t: 'The backup did not finish', d: u.bkAt ? `Last good one: ${when(u.bkAt)}` : 'Tap to back up now', a: null, go: () => P.driveBk() }];
}
function items() {
  const seen = set().seen || {};
  return [...backupRow(), ...C.toCollect(S).map(x => ({ k: x.list.map(i => `emi:${x.id}:${i.e.id}:${i.last}`).join('|'), on: x.on, i: 'people', t: `Collect from ${x.name}`, d: x.on > C.today() ? `Bill on ${day(x.on)}` : 'The bill is here', a: x.a, c: 'in', go: () => collect(x.id) })),
    ...C.subs(S).list.filter(s => s.soon).map(s => ({ k: `sub:${s.id}:${s.next}`, on: s.next, i: 'repeat', t: s.name, d: `Renews ${inDays(s.next)}, ${day(s.next)}`, a: s.tpl.a, c: '', go: () => P.sub(s.id) }))].filter(x => !seen[x.k]);
}
const free = () => !U.stack.length && !U.isOver() && $('#lock').hidden && $('#auth').hidden && document.visibilityState === 'visible';
let busy = false;
export async function comingUp() {
  if (busy || !free() || !items().length) return; busy = true;
  try {
    // Another device may have shown it already, so sync first
    if (St.syncOn() && !St.user().out) { St.syncNow(); for (let n = 0; n < 32 && St.sync.state === 'busy'; n++) await new Promise(ok => setTimeout(ok, 250)); }
    const l = items(); if (!l.length || !free()) return;
    const v = U.pop(`<div class="sheet cu"><h2><span>${l[0].k.startsWith('bk:') ? 'Please check' : 'Coming up'}</span><button class="ib" data-x aria-label="Close" title="Close">${ico('x')}</button></h2><div class="scr">${l.map((x, n) => `<button class="row" data-n="${n}">${ico(x.i)}<span class="grow"><span class="el" style="display:block">${esc(x.t)}</span><span class="sm mut el" style="display:block">${esc(x.d)}</span></span>${x.a == null ? ico('right') : M(x.a, x.c)}</button>`).join('')}</div></div>`, e => { const r = e.target.closest('[data-n]'); if (r) v.close(+r.dataset.n); });
    const pick = await v.p, old = C.addDays(C.today(), -60), keep = Object.fromEntries(Object.entries(set().seen || {}).filter(([, d]) => d > old)); l.forEach(x => { keep[x.k] = C.today(); });
    await St.setPref({ seen: keep }); if (pick != null) l[pick].go();
  } finally { busy = false; }
}

/* ---------- Studio Desk ---------- */
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const usual = () => { const l = own(), id = set().studioAcc; return l.find(a => a.id === id) || l.find(a => /current/i.test(a.name)) || l.find(a => C.kindOf(S, a.id) === 'bank') || l[0]; }, own = () => accs((a, g) => !a.hidden && !C.isLong(S, a) && ['cash', 'bank', 'savings', 'prepaid', 'other'].includes(g.kind) && !a.noTotal);
P.studio = () => {
  let d = null, bad = ''; const load = async () => { try { d = await St.api('linkInfo'); bad = ''; } catch (e) { bad = e.message; } if (U.stack.includes(p)) p.draw(); };
  const p = push({ title: 'Studio Desk', body: () => `<p class="mut" style="padding:16px;margin:0">Client payments from Studio Desk are added here as income by themselves, in the account you choose there. Correct or delete a payment in Studio Desk and it changes here too.</p>${bad ? `<p class="ex" style="padding:0 16px">${esc(bad)}</p>` : !d ? U.skel(3) : `<div class="card" style="margin:0"><div class="kv">Link<b>${d.on ? 'On' : 'Off'}</b></div>${d.on ? `<div class="kv">Last payment list<b>${d.at ? when(d.at) : 'Nothing yet'}</b></div><div class="kv">Payments<b>${d.n || 0}</b></div>` : ''}<div class="btns" style="padding:12px 0 0">${d.on ? btn('New key', 'mk', 'o') + btn('Unlink', 'off', 'o d') : btn('Make a link key', 'mk')}</div></div><button class="row" data-a="acc"><span class="grow">Usual account<span class="sm mut" style="display:block">Chosen first in Studio Desk</span></span><span class="v">${esc(usual()?.name || 'None')}</span></button>`}`, acts: {
    async mk() {
      if (d.on && !await U.confirm('Make a new key?', 'The old key stops working. Paste the new one in Studio Desk.', 'Make a new key')) return; const { key } = await St.api('linkNew'); await load();
      const v = U.custom(`<div class="sheet"><h2>Link key</h2><p>Copy it and paste it in Studio Desk, Settings. It is shown only once. Treat it like a password and do not send it in a chat.</p><p class="tmp" style="font-size:12px;overflow-wrap:anywhere;white-space:normal;letter-spacing:0">${key}</p><button class="op" data-c><span>Copy</span></button></div>`, async e => { if (e.target.closest('[data-c]')) { try { await navigator.clipboard.writeText(key); toast('Copied'); } catch { toast('Hold the key to copy it.'); } } }); $('.cancel', v).textContent = 'Done';
    },
    async off() { if (await U.confirm('Unlink Studio Desk?', 'New payments are not added any more. Income that is already here stays.', 'Unlink')) { await St.api('linkOff'); await load(); toast('Unlinked'); } },
    async acc() { const l = own(), v = await form('Usual account', [{ n: 'a', l: 'Account', t: 'select', opts: l.map(a => [a.id, a.name]), v: usual()?.id }]); if (v) { await St.setPref({ studioAcc: v.a }); p.draw(); } },
  } }); load();
};
