// Refundable money: a deposit inside an expense. The refundable part is a transfer to the account "To get back", so it is never income or spending.
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { money, M, accName, dLabel, accs } from './app.js';
import { openEntry } from './entry.js'; import { P } from './pages.js';
const { S, dev } = St, { esc, ico, ib, push, form, sheet, toast } = U, DEP = C.DEP;
const btn = (l, a, v = '', c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${l}</button>`;
const g = id => C.deposits(S).find(x => x.id === id), tx = (d, id = St.uid('t')) => ({ id, t: 'tx', d: { ...d, c: d.c || Date.now() } });
// The account is made the first time it is needed
const base = () => C.get(S, DEP) && C.get(S, 'grp_dep') ? [] : [{ id: 'grp_dep', t: 'grp', d: { name: 'Refundable', kind: 'other', o: 10.5 } }, { id: DEP, t: 'acc', d: { grp: 'grp_dep', name: 'To get back', o: 0 } }];
const own = () => accs((a, q) => !a.hidden && q.kind !== 'person' && !(q.kind === 'debit' && a.link)).map(a => [a.id, a.name]), has = (l, v) => l.some(o => o[0] === v) ? v : '';
const cats = () => C.live(S, 'cat').filter(c => c.k === 'ex').map(c => [c.id, c.par && C.get(S, c.par) ? `${C.get(S, c.par).name} / ${c.name}` : c.name]);

// What to write when an expense with a refundable part is saved. d.a is everything that was paid, r is the part that comes back
export function expenseWrites(d, id, r) {
  const old = C.depOf(S, id), out = [], net = d.a - r;
  if (net > 0) out.push({ id, t: 'tx', d: { ...d, a: net } }); else if (S.recs.has(id)) out.push({ id, x: 1 });
  if (r) { const { a, ...o } = old ? S.recs.get(old.id).d : {}; out.push(...base(), { id: old?.id || `dp_${id}`, t: 'tx', x: 0, d: { ...o, k: 'tr', dep: 1, date: d.date, a: r, acc: d.acc, to: DEP, note: d.note || C.catInfo(S, d.cat).name, cat0: d.cat || '', c: (d.c || Date.now()) + 1, ...(net > 0 ? { exp: id } : { exp: '' }) } }); }
  else if (old) out.push({ id: old.id, x: 1 });
  return out;
}
const line = x => `<button class="row" data-a="one" data-v="${x.id}"><span class="grow"><span class="el" style="display:block">${esc(x.name)}</span><span class="sm mut el" style="display:block">${x.left ? `Paid ${dLabel(x.date).slice(5)}${x.back ? `, ${esc(money(x.back))} came back` : ''}` : x.lost ? x.back ? 'Partly returned' : 'Not returned' : 'Returned'}</span></span>${M(x.left || x.a, x.left ? 'in' : 'mut')}</button>`;
P.deposits = () => push({ title: 'To get back', right: () => ib('plus', 'nw', 'Add deposit'), body() {
  const l = C.deposits(S), on = l.filter(x => x.left > 0), no = l.filter(x => x.left <= 0); if (!l.length) return U.empty('Deposits you will get back are listed here. When you add an expense, tap Refundable below the description.', 'coin');
  return `<div class="tot"><div>To get back<b class="num in">${esc(money(on.reduce((s, x) => s + x.left, 0), false))}</b></div><div>Deposits<b class="num">${on.length}</b></div></div>${on.map(line).join('') || '<p class="mut" style="text-align:center;padding:14px">Everything came back.</p>'}${no.length ? `<div class="sec">Finished</div>${no.map(line).join('')}` : ''}`;
}, foot: () => `<div class="btns">${btn(ico('plus') + 'Add deposit', 'nw', '', 'o')}</div>`, acts: { nw: () => edit(), one: id => P.deposit(id) } });

async function edit(id) {
  const x = id && g(id), ac = own(), min = x ? x.back + x.lost : 0, v = await form(id ? 'Edit deposit' : 'Add deposit', [{ n: 'name', l: 'What for', v: x?.name, ph: 'Car rental', max: 60 }, { n: 'a', l: 'Amount', t: 'money', v: x ? x.a / 100 : '', ph: '0' }, { n: 'acc', l: 'Paid from', t: 'select', opts: ac, v: has(ac, x?.acc) || has(ac, dev.get('last', {}).exa) || ac[0]?.[0] || '' }, { n: 'date', l: 'Paid on', t: 'date', v: x?.date || C.today() }], 'Save', { extra: id ? 'Delete' : '', text: id ? '' : 'For a deposit only. If it was part of an expense, add the expense and tap Refundable.', check: v => !v.name.trim() ? 'Enter what it is for.' : C.parseAmt(v.a) <= 0 ? 'Enter the amount.' : C.parseAmt(v.a) < min ? `${money(min)} is already recorded.` : !v.acc ? 'Add an account first.' : !C.validDate(v.date) ? 'Choose a date.' : '' });
  if (!v) return; if (v._extra) { const ids = C.withDeposit(S, [id]); if (!await U.confirm('Delete this deposit?', ids.length > 1 ? 'What came back is deleted too.' : 'The money goes back to the account it was paid from.')) return; await St.remove(...ids); toast('Deleted', () => St.write(ids.map(id => ({ id, x: 0 })))); return 'deleted'; }
  await St.write([...base(), tx({ ...(id ? S.recs.get(id).d : {}), k: 'tr', dep: 1, date: v.date, a: C.parseAmt(v.a), acc: v.acc, to: DEP, note: v.name.trim() }, id || St.uid('dp_'))]); toast('Saved');
}
async function gotBack(id) {
  const x = g(id), ac = own(), v = await form('Got it back', [{ n: 'a', l: 'Amount', t: 'money', v: x.left / 100 }, { n: 'acc', l: 'Into', t: 'select', opts: ac, v: has(ac, x.acc) || ac[0]?.[0] }, { n: 'date', l: 'Date', t: 'date', v: C.today() }], 'Save', { text: 'This is not counted as income.', check: v => C.parseAmt(v.a) <= 0 ? 'Enter the amount.' : C.parseAmt(v.a) > x.left ? `Only ${money(x.left)} is left. Add anything extra as income.` : C.validDate(v.date) ? '' : 'Choose a date.' }); if (!v) return;
  const a = C.parseAmt(v.a), rest = x.left - a, out = [tx({ k: 'tr', date: v.date, a, acc: DEP, to: v.acc, note: `${x.name}, returned`, dpf: id })];
  if (rest) { const w = await sheet(`${money(rest)} did not come back yet`, [{ l: 'I am still waiting for it', v: 1 }, { l: 'It will not come back', v: 2 }]); if (!w) return; if (w === 2) { const c = cats(); out.push(tx({ k: 'ex', date: v.date, a: rest, acc: DEP, cat: has(c, x.cat0) || c[0]?.[0] || '', note: `${x.name}, not returned`, dpf: id, c: Date.now() + 1 })); } }
  await St.write(out); toast('Saved', () => St.remove(...out.map(o => o.id)));
}
async function notBack(id) {
  const x = g(id), c = cats(), v = await form('Not returned', [{ n: 'a', l: 'Amount', t: 'money', v: x.left / 100 }, { n: 'cat', l: 'Category', t: 'select', opts: c, v: has(c, x.cat0) || c[0]?.[0] }, { n: 'date', l: 'Date', t: 'date', v: C.today() }], 'Save', { text: 'This amount is counted as spending.', check: v => C.parseAmt(v.a) <= 0 ? 'Enter the amount.' : C.parseAmt(v.a) > x.left ? `Only ${money(x.left)} is left.` : C.validDate(v.date) ? '' : 'Choose a date.' }); if (!v) return;
  const o = tx({ k: 'ex', date: v.date, a: C.parseAmt(v.a), acc: DEP, cat: v.cat, note: `${x.name}, not returned`, dpf: id }); await St.write([o]); toast('Saved', () => St.remove(o.id));
}
// Correct or delete one return
P.depBack = async id => {
  const t = C.get(S, id), x = g(t.dpf), tr = t.k === 'tr', ac = own(), max = t.a + (x?.left || 0); if (!x) return openEntry(t);
  const v = await form(tr ? 'Got it back' : 'Not returned', [{ n: 'a', l: 'Amount', t: 'money', v: t.a / 100 }, tr ? { n: 'to', l: 'Into', t: 'select', opts: ac, v: has(ac, t.to) || ac[0]?.[0] } : { n: 'cat', l: 'Category', t: 'select', opts: cats(), v: t.cat }, { n: 'date', l: 'Date', t: 'date', v: t.date }], 'Save', { extra: 'Delete', text: x.name, check: v => C.parseAmt(v.a) <= 0 ? 'Enter the amount.' : C.parseAmt(v.a) > max ? `Enter ${money(max)} or less.` : C.validDate(v.date) ? '' : 'Choose a date.' }); if (!v) return;
  if (v._extra) { await St.remove(id); return toast('Deleted', () => St.write([{ id, x: 0 }])); } await St.patch(id, { a: C.parseAmt(v.a), date: v.date, ...(tr ? { to: v.to } : { cat: v.cat }) }); toast('Saved');
};
P.deposit = id => {
  if (!g(id)) return; const p = push({ title: () => g(id)?.name || 'Deposit', right: () => ib('edit', 'ed', 'Edit deposit'), body() {
    const x = g(id); if (!x) return ''; const e = x.exp && C.get(S, x.exp), kv = (a, b) => `<div class="kv"><span>${a}</span><b class="el">${b}</b></div>`;
    return `<div class="tot"><div>Deposit<b class="num">${esc(money(x.a, false))}</b></div><div>Came back<b class="num">${esc(money(x.back, false))}</b></div><div>To get back<b class="num ${x.left ? 'in' : ''}">${esc(money(x.left, false))}</b></div></div><div class="card" style="margin:0">${kv('Paid on', dLabel(x.date))}${kv('Paid from', esc(accName(x.acc)))}${e ? kv('Spent in the same payment', esc(money(e.a))) : ''}${x.left > 0 ? `<div class="btns" style="padding:12px 0 0">${btn('Got it back', 'got')}${btn('Not returned', 'lost', '', 'o')}</div>` : ''}</div>${x.list.length ? `<div class="sec">What happened</div>${x.list.map(t => `<button class="row" data-a="b" data-v="${t.id}"><span class="grow">${t.k === 'tr' ? 'Came back' : 'Not returned'}<span class="sm mut el" style="display:block">${dLabel(t.date).slice(5)}, ${esc(t.k === 'tr' ? accName(t.to) : C.catInfo(S, t.cat).name)}</span></span>${M(t.a, t.k === 'tr' ? 'in' : 'ex')}</button>`).join('')}` : ''}`;
  }, acts: { got: () => gotBack(id), lost: () => notBack(id), b: v => P.depBack(v), async ed() { const x = g(id), e = x.exp && C.get(S, x.exp); if (e) return openEntry(e); if (await edit(id) === 'deleted') U.back(); } } }); return p;
};
