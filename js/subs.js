// Subscriptions: what renews, when, from which card or account, and what it all costs. Each one is a repeat marked with sub, so its entries are added by the same code.
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { money, M, accName, ymLabel, dLabel, accs } from './app.js';
import { openEntry } from './entry.js'; import { P } from './pages.js';
const { S, dev } = St, { $, esc, ico, ib, push, form, sheet, toast } = U;
const btn = (l, a, v = '', c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${l}</button>`;
const day = d => dLabel(d).slice(5, d.slice(0, 4) === C.today().slice(0, 4) ? -5 : undefined), EV = ['w1', 'w4', 'm1', 'm2', 'm3', 'm6', 'y1'].map(k => [k, C.FREQ[k]]);
const PER = { w1: 'a week', w4: 'every 4 weeks', m1: 'a month', m2: 'every 2 months', m3: 'every 3 months', m6: 'every 6 months', y1: 'a year' }, per = f => PER[f] || C.FREQ[f].toLowerCase();
export const inDays = d => { const n = C.diffDays(C.today(), d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`; };

// Entries dated after today exist when repeats are added at the start of the month. They follow every change made here. auto0 marks the ones removed here, so one that was deleted by hand stays deleted.
const ahead = (id, r) => [...S.recs.values()].filter(x => x.id.startsWith(`rp_${id}_`) && x.d.date > C.today()).filter(x => !x.x || x.d.auto0).map(x => C.repDates(r, x.d.date).includes(x.d.date) ? { id: x.id, x: 0, d: { ...r.tpl, date: x.d.date, rep: id, c: x.d.c } } : { id: x.id, x: 1, d: { ...x.d, auto0: 1 } });
async function put(id, d) { await St.write([{ id, t: 'rep', d }, ...ahead(id, d)]); await St.runDue(); }
const raw = id => S.recs.get(id).d;

export async function editSub(id, again) {
  const r = id ? raw(id) : null, t = r?.tpl || {}, next = r && C.nextRep({ ...r, end: r.off ? '' : r.end }), cs = C.live(S, 'cat').filter(c => c.k === 'ex').map(c => [c.id, c.par && C.get(S, c.par) ? `${C.get(S, c.par).name} / ${c.name}` : c.name]);
  const ac = accs((a, g) => (!a.hidden || a.id === t.acc) && g.kind !== 'person').map(a => [a.id, a.name]), last = dev.get('last', {}).exa, ok = (l, v) => l.some(o => o[0] === v) ? v : '';
  const fr = r && !PER[r.freq] ? [...EV, [r.freq, C.FREQ[r.freq]]] : EV;
  const v = await form(id ? again ? 'Start again' : 'Edit subscription' : 'Add subscription', [{ n: 'name', l: 'Name', v: t.note, ph: 'Netflix', max: 60, cap: 'words' }, { n: 'a', l: 'Amount', t: 'money', v: t.a ? t.a / 100 : '', ph: '0' }, { n: 'freq', l: 'Renews', t: 'select', opts: fr, v: r?.freq || 'm1' }, { n: 'next', l: 'Next charge', t: 'date', v: next || C.addMonths(C.today(), 1) },
    { n: 'acc', l: 'Paid from', t: 'select', opts: ac, v: ok(ac, t.acc) || ok(ac, last) || ac[0]?.[0] || '' }, { n: 'cat', l: 'Category', t: 'select', opts: cs, v: ok(cs, t.cat) || cs.find(c => /subscription/i.test(c[1]))?.[0] || cs[0]?.[0] || '' }], 'Save', { extra: id && !again ? 'Delete' : '', text: id ? 'Charges already added do not change.' : 'If the price is in dollars, enter what your bank charges in rupees.', check: v => {
    if (!v.name.trim()) return 'Enter a name.'; if (C.parseAmt(v.a) <= 0) return 'Enter the amount.'; if (!C.validDate(v.next) || v.next < C.today()) return 'The next charge cannot be before today.'; if (!v.acc) return 'Add an account first.'; if (!v.cat) return 'Add an expense category first.';
  } }); if (!v) return;
  if (v._extra) { if (!await U.confirm(`Delete ${t.note || 'this subscription'}?`, 'Charges already added stay in your entries.')) return; await St.write([{ id, x: 1 }, ...ahead(id, { ...r, end: C.today() })]); toast('Deleted', async () => { await St.write([{ id, x: 0 }, ...ahead(id, r)]); }); return 'deleted'; }
  const same = r && v.next === next && v.freq === r.freq, d = { ...r, sub: 1, freq: v.freq, tpl: { ...t, k: 'ex', a: C.parseAmt(v.a), acc: v.acc, cat: v.cat, note: v.name.trim() }, off: '', end: r && !r.off ? r.end || '' : '' };
  // The same schedule keeps its first date, so the 31st stays the 31st. Dates missed while it was stopped are not added
  if (same) { if (r.off) d.after = C.addDays(C.today(), -1); } else { d.start = v.next; d.after = ''; if (d.end && d.end < v.next) d.end = ''; }
  const nid = id || St.uid('r'); await put(nid, d); toast(id ? 'Saved' : 'Subscription added'); return nid;
}
const stop = async (id, off) => { const was = raw(id); await put(id, { ...was, off, end: C.today() }); toast(off === 'p' ? 'Paused' : 'Moved to Cancelled', () => put(id, was)); };
const resume = async id => { await put(id, { ...raw(id), off: '', end: '', after: C.addDays(C.today(), -1) }); toast('Started again'); };

const line = s => `<button class="row" data-a="one" data-v="${s.id}"><span class="grow"><span class="el" style="display:block">${esc(s.name)}</span><span class="sm el ${s.soon ? 'ex' : 'mut'}" style="display:block">${s.on ? `${s.soon ? `Renews ${inDays(s.next)}` : `Next ${day(s.next)}`} · ${esc(accName(s.tpl.acc))}` : s.off === 'p' ? 'Paused' : 'No more charges'}</span></span><span class="r">${M(s.tpl.a, s.on ? '' : 'mut')}<span class="sm mut" style="display:block">${per(s.freq)}</span></span></button>`;
P.subs = () => {
  const p = push({ title: 'Subscriptions', right: () => ib('plus', 'nw', 'Add subscription'), body() {
    const { list, year, month } = C.subs(S), on = list.filter(s => s.on), pz = list.filter(s => !s.on && s.off === 'p'), no = list.filter(s => !s.on && s.off !== 'p');
    if (!list.length) return U.empty('Add what you pay for again and again, such as Netflix, iCloud or Adobe. Each charge is then added by itself.', 'repeat');
    return `<div class="tot"><div>Each month<b class="num ex">${esc(money(month, false))}</b></div><div>Each year<b class="num">${esc(money(year, false))}</b></div><div>Running<b class="num">${on.length}</b></div></div>${on.map(line).join('') || '<p class="mut" style="text-align:center;padding:14px">Nothing is running.</p>'}${pz.length ? `<div class="sec">Paused</div>${pz.map(line).join('')}` : ''}${no.length ? `<div class="sec">Cancelled</div>${no.map(line).join('')}` : ''}${on.some(s => !/^m1$|^eom$/.test(s.freq)) ? '<p class="mut sm" style="padding:12px 16px;margin:0">Yearly and other prices are spread over the months in the monthly total.</p>' : ''}`;
  }, foot: () => `<div class="btns">${btn(ico('plus') + 'Add subscription', 'nw', '', 'o')}</div>`, acts: { nw: () => editSub(), one: id => P.sub(id) } }); return p;
};
P.sub = id => {
  const g = () => C.subs(S).list.find(s => s.id === id), txs = () => C.live(S, 'tx').filter(x => x.rep === id && x.date <= C.today()); if (!g()) return;
  const p = push({ title: () => g()?.name || 'Subscription', right: () => ib('edit', 'ed', 'Edit subscription'), body() {
    const s = g(); if (!s) return ''; const l = txs(), sum = l.reduce((a, x) => a + x.a, 0), gone = !C.get(S, s.tpl.acc), kv = (a, b, c = '') => `<div class="kv"><span>${a}</span><b class="el ${c}">${b}</b></div>`;
    return `<div class="tot"><div>Price<b class="num">${esc(money(s.tpl.a, false))}</b></div><div>Each year<b class="num">${esc(money(s.year, false))}</b></div><div>Paid so far<b class="num ex">${esc(money(sum, false))}</b></div></div><div class="card" style="margin:0">${s.on ? kv('Next charge', `${day(s.next)}, ${inDays(s.next)}`, s.soon ? 'ex' : '') : kv('Status', s.off === 'p' ? 'Paused' : 'Cancelled')}${kv('Renews', C.FREQ[s.freq])}${kv('Paid from', gone ? 'Account was deleted' : esc(accName(s.tpl.acc)), gone ? 'ex' : '')}${kv('Category', esc(C.catInfo(S, s.tpl.cat).name))}<div class="btns" style="padding:12px 0 0">${s.on ? btn('Pause', 'pz', '', 'o') + btn('I cancelled it', 'cn', '', 'o') : s.off === 'p' ? btn('Continue', 'rs') + btn('I cancelled it', 'cn', '', 'o') : btn('Start again', 'ag')}</div></div><div class="sec">Charges</div>${l.map(x => `<button class="row" data-a="tx" data-v="${x.id}"><span class="grow">${dLabel(x.date).slice(5)}<span class="sm mut el" style="display:block">${esc(accName(x.acc))}</span></span>${M(x.a)}</button>`).join('') || `<p class="mut" style="padding:4px 16px">${s.on ? `The first one is added on ${day(s.next)}.` : 'No charges were added.'}</p>`}${l.length ? '<p class="mut sm" style="padding:12px 16px;margin:0">If the bank charged a different amount, tap that charge and correct it.</p>' : ''}`;
  }, acts: {
    async ed() { if (await editSub(id, !!g().off && !g().on) === 'deleted') U.back(); }, ag: () => editSub(id, true), rs: () => resume(id),
    async pz() { if (await sheet('Pause this subscription?', [{ l: 'Pause', v: 1 }], 'Money Desk stops adding charges until you continue. The company may still charge you.')) await stop(id, 'p'); },
    async cn() { if (await sheet('Did you cancel it?', [{ l: 'Yes, I cancelled it', v: 1 }], 'Money Desk only stops adding charges. Cancel it with the company first, or they keep charging you.')) await stop(id, 'c'); },
  } }); return p;
};
// One line on the first screen, from 3 days before something renews
export function subStrip() {
  const l = C.subs(S).list.filter(s => s.soon); if (!l.length) return ''; const one = l.length === 1;
  return `<button class="qbar sb" data-a="go" data-v="subs">${ico('repeat')}<span class="el grow">${one ? `${esc(l[0].name)} renews ${inDays(l[0].next)}` : `${l.length} subscriptions renew by ${day(l[l.length - 1].next)}`}</span>${M(l.reduce((a, s) => a + s.tpl.a, 0))}</button>`;
}
