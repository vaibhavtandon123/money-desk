// EMIs you pay for someone else: the card, how many are billed, how many are left, and what they still owe you.
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { money, M, accName, ymLabel, dLabel, dm, accs } from './app.js';
import { openEntry } from './entry.js';
const { S, dev } = St, { $, esc, ico, ib, push, form, sheet, toast } = U;
const btn = (l, a, v = '', c = '') => `<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}">${l}</button>`;
const day = d => dLabel(d).slice(5), title = e => C.emiName(e), save = (pid, list) => St.patch(pid, { emi: list }), raw = pid => S.recs.get(pid)?.d.emi || [];
const bar = i => `<div class="em" role="img" aria-label="${i.billed} of ${i.n} billed, ${i.paidN} paid">${i.list.map(x => `<i class="${x.paid ? 'p' : x.billed ? 'b' : ''}"></i>`).join('')}</div>`;

// One line for the Lending list
export const emiLine = pid => C.emis(S, pid).filter(i => !i.done).map(i => `${title(i.e)}: ${i.billed} of ${i.n}, ${i.left ? `${i.left} left` : 'all billed'}`).join(' · ');
// Cards on the person's page
export const emiCards = pid => C.emis(S, pid).filter(i => !i.done).map(i => `<button class="card emi" data-a="emi" data-v="${i.e.id}"><span class="h"><span class="el">${esc(title(i.e))}</span><span class="pill">${i.billed} of ${i.n}</span></span>${bar(i)}${i.next ? `<span class="kv"><span>Next, ${day(i.next.date)}</span><b class="num">${esc(money(i.next.left))}</b></span><span class="kv"><span>Still to come</span><b class="num">${i.left} left, ${esc(money(i.toCome))}</b></span>` : '<span class="kv"><span>All installments are billed</span></span>'}<span class="kv"><span>${i.next ? 'Ends' : 'Ended'}</span><b>${ymLabel(i.end.slice(0, 7))}</b></span></button>`).join('')
  + C.emis(S, pid).filter(i => i.done).map(i => `<button class="row" data-a="emi" data-v="${i.e.id}"><span class="grow el">${esc(title(i.e))}</span><span class="v">Finished</span></button>`).join('');

const bank = () => { const id = dev.get('last', {}).tra; return C.get(S, id) && !['person', 'card'].includes(C.kindOf(S, id)) ? id : ''; };
const receive = (pid, i) => { const x = i.list.find(x => x.billed && !x.paid && x.a); openEntry({ k: 'tr', acc: pid, to: bank(), a: x.left, note: `${title(i.e)} ${x.i} of ${i.n}`, pay: i.e.id }); };
// "I got money" on the person's page. Asks which installment it is for, when one is waiting
export async function gotMoney(pid) {
  const due = C.emis(S, pid).filter(i => i.owed > 0), plain = () => openEntry({ k: 'tr', acc: pid, to: bank(), start: 'amt' }); if (!due.length) return plain();
  const v = await sheet('What is it for?', [...due.map(i => { const x = i.list.find(x => x.billed && !x.paid && x.a); return { l: `${title(i.e)} ${x.i} of ${i.n}, ${money(x.left)}`, v: i.e.id }; }), { l: 'Something else', v: '-' }]);
  if (v === '-') plain(); else if (v) receive(pid, due.find(i => i.e.id === v));
}
// "Collect" on the first screen, from the day an installment is billed until it is paid
export function collectStrip() {
  const l = C.toCollect(S), row = (a, v, t, amt) => `<button class="qbar sb" data-a="${a}" data-v="${v}">${ico('people')}<span class="el grow">${esc(t)}</span>${M(amt, 'in')}</button>`;
  return l.length > 3 ? row('go', 'lending', `Collect from ${l.length} people`, l.reduce((s, x) => s + x.a, 0)) : l.map(x => row('collect', x.id, `Collect from ${x.name}`, x.a)).join('');
}
const part = i => { const w = i.list.filter(x => x.billed && x.left > 0).map(x => x.i); return `${title(i.e)} ${w.length > 1 ? `${w[0]} to ${w[w.length - 1]}` : w[0]} of ${i.n}`; };
export function collect(pid) {
  const x = C.toCollect(S).find(x => x.id === pid); if (!x) return; const lines = [...x.list.map(i => [part(i), i.owed]), ...(x.rest ? [['Earlier balance', x.rest]] : [])], card = x.list.some(i => C.kindOf(S, i.e.acc) === 'card');
  const text = `Hi ${x.name.split(' ')[0]}, ${card ? 'my card bill is here' : 'the EMI is due'}. Your part:\n${lines.map(([l, a]) => `${l}: ${money(a)}`).join('\n')}${lines.length > 1 ? `\nTotal: ${money(x.a)}` : ''}\nPlease send it when you can. Thank you.`;
  const v = U.custom(`<div class="sheet"><h2>Collect ${esc(money(x.a))}</h2><p>From ${esc(x.name)}</p><div class="qk">${lines.map(([l, a]) => `<div class="kv"><span class="el">${esc(l)}</span><b>${M(a)}</b></div>`).join('')}</div><a class="op" data-w href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener"><span>Send on WhatsApp</span></a><button class="op" data-g><span>I got money</span></button><button class="op" data-p><span>Open ${esc(x.name)}</span></button></div>`, e => {
    if (e.target.closest('[data-w]')) return setTimeout(() => v.close(), 300);
    if (e.target.closest('[data-g]')) { v.close(); const one = x.list.length === 1 ? x.list[0] : null; openEntry({ k: 'tr', acc: pid, to: bank(), a: x.a, note: x.list.map(part).join(', '), ...(one ? { pay: one.e.id, ...(x.rest ? { payA: one.owed } : {}) } : {}) }); }
    if (e.target.closest('[data-p]')) { v.close(); U.acts.acc(pid); }
  });
}
export const openEmi = (pid) => C.emis(S, pid).find(i => i.owed > 0)?.e.id;

const whole = (v, a, b) => /^\d+$/.test(String(v).trim() || '0') && +v >= a && +v <= b;
export async function editEmi(pid, id) {
  const old = id && raw(pid).find(e => e.id === id), inf = id && C.emis(S, pid).find(i => i.e.id === id), p = C.get(S, pid), kd = v => C.kindOf(S, v);
  const src = accs((a, g) => !a.hidden && g.kind !== 'person').sort((a, b) => (kd(b.id) === 'card') - (kd(a.id) === 'card')), first = old?.acc || (kd(dev.get('last', {}).tra) === 'card' ? dev.get('last', {}).tra : '') || src[0]?.id || '';
  const f = [{ n: 'name', l: 'What for', v: old?.name ?? (raw(pid).length || (p.desc || '').length > 40 ? '' : p.desc), ph: 'Fridge', max: 40, cap: 'words' }, { n: 'acc', l: 'Billed to', t: 'select', opts: src.map(a => [a.id, a.name]), v: first }, { n: 'a', l: 'Each month', t: 'money', v: old ? old.a / 100 : '', ph: '0' }, { n: 'n', l: 'Total months', t: 'number', v: old?.n ?? '', ph: '6' }];
  if (old) { if (inf.left) f.push({ n: 'next', l: 'Next bill', t: 'date', v: inf.next.date }); }
  else f.push({ n: 'done', l: 'Billed so far', t: 'number', ph: '0' }, { n: 'paid', l: 'Paid so far', t: 'number', ph: '0', if: v => +v.done > 0 }, { n: 'next', l: 'Next bill', t: 'date', v: C.addMonths(C.today(), 1), if: v => kd(v.acc) !== 'card' });
  const v = await form(old ? 'Edit EMI' : 'Add EMI', f, 'Save', { extra: old ? 'Delete' : '', text: old ? 'Changes apply to the installments that are not billed yet.' : `Billed so far: installments already on your bill. Paid so far: how many of those ${p.name} has paid you.`, check: v => {
    if (!v.name.trim()) return 'Enter what it is for.'; if (!v.acc) return 'Choose the card or account.'; if (C.parseAmt(v.a) <= 0) return 'Enter the monthly amount.'; const min = old ? Math.max(1, inf.billed) : 1; if (!whole(v.n, min, 120) || !String(v.n).trim()) return `Enter the total months, from ${min} to 120.`;
    if (!old && !whole(v.done, 0, +v.n)) return 'Billed so far cannot be more than the total months.'; if (!old && +v.done > 0 && !whole(v.paid, 0, +v.done)) return 'Paid so far cannot be more than billed so far.'; if (v.next !== undefined && !C.validDate(v.next)) return 'Choose the next bill date.'; if (old && inf.left && v.next <= C.today()) return 'The next bill must be after today.';
  } }); if (!v) return;
  if (v._extra) { if (await U.confirm(`Delete ${title(old)}?`, 'No more installments are added. Entries already made stay as they are.')) { const was = raw(pid); await save(pid, was.filter(e => e.id !== id)); toast('Deleted', () => save(pid, was)); return 'deleted'; } return; }
  const d = { name: v.name.trim(), acc: v.acc, a: C.parseAmt(v.a), n: +v.n };
  if (old) { // what is billed stays as it was, the rest follows the new plan
    const amt = {}; for (const x of inf.list) if (x.billed ? x.i <= inf.billed : old.amt?.[x.i] && d.a === old.a && x.i <= d.n) amt[x.i] = x.a;
    await save(pid, raw(pid).map(e => e.id === id ? { ...e, ...d, done: inf.billed, dates: { ...e.dates, ...Object.fromEntries(inf.list.filter(x => x.billed).map(x => [x.i, x.date])) }, next: inf.left ? v.next : d.n > inf.billed ? C.addMonths(inf.end, 1) : e.next, amt } : e));
  } else {
    const e = { id: St.uid('e'), ...d, done: +v.done || 0, paid: +v.done > 0 ? +v.paid || 0 : 0, amt: {}, next: kd(v.acc) === 'card' ? C.nextStatement(S, v.acc) : v.next }, wait = e.done - e.paid, had = Math.max(0, (C.balances(S)[pid] || 0) - C.emis(S, pid).reduce((s, i) => s + i.owed, 0)), near = wait === 1 && Math.abs(had - e.a) <= e.a * .15;
    // Money they owe already may be for this EMI, or for something else
    let bal = had; if (wait > 0 && had > 0 && !near) { const q = await sheet(`${p.name} already owes you ${money(had)}`, [{ l: `It is for this ${/emi/i.test(e.name) ? e.name : e.name + ' EMI'}`, v: 1 }, { l: 'It is for something else', v: 2 }]); if (!q) return; if (q === 2) bal = 0; }
    // An amount already entered for the last bill, with its tax, is that installment
    if (near) e.amt[e.done] = bal;
    const miss = wait > 0 ? wait * e.a - (e.amt[e.done] ? e.a : Math.min(wait * e.a, Math.max(0, bal))) : 0, list = [];
    if (miss > 0) { const w = await sheet(`${money(miss)} is billed but not in ${p.name}'s balance`, [{ l: 'Add it to what they owe', v: 1 }, { l: 'They already paid it', v: 2 }]); if (!w) return; if (w === 2) e.paid = Math.min(e.done, e.paid + Math.floor(miss / e.a)); if (w === 1) list.push({ id: St.uid('t'), t: 'tx', d: { k: 'adj', date: C.today(), a: miss, acc: pid, note: `${C.emiName(e)}, billed earlier`, c: Date.now() } }); }
    await St.write([{ id: pid, d: { ...S.recs.get(pid).d, emi: [...raw(pid), e] } }, ...list]); id = e.id;
  }
  await St.runDue(); toast('Saved'); return id;
}

export function emiPage(pid, id) {
  const g = () => C.emis(S, pid).find(i => i.e.id === id); if (!g()) return;
  const p = push({ title: () => g() ? title(g().e) : 'EMI', right: () => ib('edit', 'ed', 'Edit EMI'), body() {
    const i = g(); if (!i) return ''; const sum = i.list.reduce((s, x) => s + x.a, 0), item = x => {
      const st = x.skip ? 'Deleted' : x.paid ? x.billed ? 'Paid' : 'Paid early' : x.billed ? x.left < x.a ? `${money(x.left)} left to pay` : 'Not paid yet' : 'Not billed yet';
      return `<div class="row pd ${x.paid || x.skip ? 'dn' : ''}">${x.billed && !x.skip ? `<button class="ck" role="checkbox" aria-checked="${x.paid}" aria-label="${x.i} of ${i.n} paid" data-a="tick" data-v="${x.i}">${x.paid ? ico('check') : ''}</button>` : '<span class="ck au" aria-hidden="true"></span>'}<button class="grow" data-a="one" data-v="${x.i}"><span style="display:block">${x.i} of ${i.n}<span class="mut">, ${dLabel(x.date).slice(5)}</span></span><span class="sm ${x.billed && !x.paid && !x.skip ? 'ex' : 'mut'}">${st}</span></button>${M(x.a)}</div>`; };
    const l = i.list.filter(x => !x.billed), b = i.list.filter(x => x.billed).reverse();
    return `<div class="tot"><div>Owes now<b class="num ${i.owed ? 'in' : ''}">${esc(money(i.owed, false))}</b></div><div>Still to come<b class="num">${esc(money(i.toCome, false))}</b></div><div>Total<b class="num">${esc(money(sum, false))}</b></div></div><div class="card" style="margin:0">${bar(i)}<div class="kv"><span>Billed</span><b>${i.billed} of ${i.n}, ${i.left} left</b></div><div class="kv"><span>Billed to</span><b class="el">${esc(C.get(S, i.e.acc) ? accName(i.e.acc) : 'Account was deleted')}</b></div><div class="kv"><span>${i.left ? 'Ends' : 'Ended'}</span><b>${ymLabel(i.end.slice(0, 7))}</b></div>${C.get(S, i.e.acc) ? '' : '<p class="ex" style="margin:4px 0 0">Choose another card or account in Edit, or no more installments are added.</p>'}</div>${b.length ? `<div class="sec">Billed</div>${b.map(item).join('')}` : ''}${l.length ? `<div class="sec">Coming up</div>${l.map(item).join('')}<p class="mut sm" style="padding:12px 16px;margin:0">Each one is added by itself on its bill date. If tax makes the bill different, tap it and correct the amount.</p>` : ''}${l.length ? `<button class="mut md" data-a="stop">Closed the loan early</button>` : ''}`;
  }, acts: {
    async ed() { if (await editEmi(pid, id) === 'deleted') return U.back(); p.draw(); },
    async tick(v) {
      const i = g(), x = i.list[+v - 1]; if (!x.paid) return receive(pid, i);
      if (x.i <= (i.e.paid || 0)) { const l = i.list.slice(x.i - 1, i.e.paid), a = l.reduce((s, y) => s + y.a, 0); if (await U.confirm('Mark as not paid?', `${money(a)} is added to what ${accName(pid)} owes you.`, 'Mark as not paid')) await St.write([{ id: pid, d: { ...S.recs.get(pid).d, emi: raw(pid).map(e => e.id === id ? { ...e, paid: x.i - 1 } : e) } }, { id: St.uid('t'), t: 'tx', d: { k: 'adj', date: C.today(), a, acc: pid, note: `${title(i.e)} ${x.i} of ${i.n}`, c: Date.now() } }]); return; }
      const t = C.live(S, 'tx').find(t => t.pay === id && t.acc === pid); if (!t) return U.info('Paid', `To undo this, delete the payment entry on ${accName(pid)}'s page.`);
      if (await U.confirm('Mark as not paid?', `The payment of ${money(t.a)} on ${day(t.date)} is deleted.`, 'Mark as not paid')) await St.remove(t.id);
    },
    async one(v) {
      const i = g(), x = i.list[+v - 1], t = C.get(S, C.emiTx(pid, id, x.i)); if (t) return openEntry(t); if (x.skip) return toast('This installment was deleted.');
      const r = await form(`${title(i.e)} ${x.i} of ${i.n}`, [{ n: 'a', l: 'Amount', t: 'money', v: x.a / 100 }], 'Save', { text: x.billed ? 'This was billed before you added the EMI. What they owe does not change.' : `Only for the bill on ${day(x.date)}.`, check: v => C.parseAmt(v.a) > 0 ? '' : 'Enter an amount.' }); if (r) await save(pid, raw(pid).map(e => e.id === id ? { ...e, amt: { ...e.amt, [x.i]: C.parseAmt(r.a) } } : e));
    },
    async stop() { const i = g(); if (await U.confirm('Closed the loan early?', `The last ${i.left} ${i.left === 1 ? 'installment is' : 'installments are'} removed. If ${accName(pid)} owes you a closing amount, add it with I gave money.`, 'Close it')) { const was = raw(pid); if (!i.billed) { await save(pid, was.filter(e => e.id !== id)); return U.back(); } await save(pid, was.map(e => e.id === id ? { ...e, n: i.billed } : e)); toast('Closed', () => save(pid, was)); } },
  } });
}
