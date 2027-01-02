import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/core.js';
const mk = (set = {}) => { const S = C.makeState(); C.seed().forEach(r => C.put(S, r)); C.put(S, { id: 'settings', t: 'set', u: 2, d: set }); let n = 0; S.tx = d => { const id = 't' + n++; C.put(S, { id, t: 'tx', u: 2, d }); return id; }; return S; };
const patch = (S, id, d) => { const r = S.recs.get(id); C.put(S, { ...r, d: { ...r.d, ...d } }); };

test('calculator', () => {
  for (const [e, r] of [['120+30×2', 18000], ['0.1+0.2', 30], ['10÷4', 250], ['100-', 10000], ['-5+10', 500], ['', 0], ['1.005', 101], ['5÷0', null], ['1..2', null], ['12,000', 1200000]]) assert.equal(C.calc(e), r, e);
});
test('months and weeks', () => {
  assert.deepEqual(C.monthRange('2027-01', 1), { from: '2027-01-01', to: '2027-01-31' });
  assert.deepEqual(C.monthRange('2027-01', 31), { from: '2027-01-31', to: '2027-02-27' });
  assert.equal(C.monthOf('2027-01-24', 25), '2026-12'); assert.equal(C.monthOf('2027-01-25', 25), '2027-01');
  assert.equal(C.addMonths('2028-01-31', 1), '2028-02-29'); assert.equal(C.weekStartOf('2027-01-01', 0), '2026-12-27');
  for (const sd of [1, 15, 28, 29, 31]) for (let d = '2026-11-01'; d < '2028-04-01'; d = C.addDays(d, 1)) { const r = C.monthRange(C.monthOf(d, sd), sd); assert.ok(d >= r.from && d <= r.to, `${d} ${sd}`); }
});
test('transfer, fee and lending do not count as spending', () => {
  const S = mk(); C.put(S, { id: 'rahul', t: 'acc', u: 2, d: { grp: 'grp_person', name: 'Rahul' } });
  S.tx({ k: 'adj', a: 1000000, acc: 'acc_bank', date: '2027-01-01' });
  S.tx({ k: 'tr', a: 500000, acc: 'acc_bank', to: 'rahul', fee: 500, date: '2027-01-02' });
  let b = C.balances(S, '2027-01-05'); assert.equal(b.acc_bank, 499500); assert.equal(b.rahul, 500000);
  assert.deepEqual(C.totals(S, C.live(S, 'tx')), { in: 0, ex: 500, net: -500 });
  S.tx({ k: 'tr', a: 500000, acc: 'rahul', to: 'acc_bank', date: '2027-01-03' });
  b = C.balances(S, '2027-01-05'); assert.equal(b.rahul, 0); assert.equal(b.acc_bank, 999500);
  assert.equal(C.worth(S, '2027-01-05').total, 999500);
});
test('credit card cycle: statement on the 20th, paid on the 1st', () => {
  const S = mk(); // new cycle starts on the 21st
  S.tx({ k: 'ex', a: 200000, acc: 'acc_card', cat: 'cat_ex0', date: '2027-01-10' });
  S.tx({ k: 'ex', a: 50000, acc: 'acc_card', cat: 'cat_ex0', date: '2027-01-25' });
  let c = C.cardInfo(S, 'acc_card', '2027-01-15'); assert.equal(c.payable, 0); assert.equal(c.outst, 200000);
  c = C.cardInfo(S, 'acc_card', '2027-01-28'); assert.equal(c.payable, 200000); assert.equal(c.outst, 50000); assert.equal(c.due, '2027-02-01'); assert.equal(c.billTo, '2027-01-20');
  S.tx({ k: 'tr', a: 200000, acc: 'acc_bank', to: 'acc_card', date: '2027-02-01' });
  c = C.cardInfo(S, 'acc_card', '2027-02-01'); assert.equal(c.payable, 0); assert.equal(c.outst, 50000);
  assert.equal(C.totals(S, C.live(S, 'tx')).ex, 250000);
});
test('payable + outstanding always equals what is owed', () => {
  const S = mk(); let seed = 7; const rnd = n => (seed = seed * 16807 % 2147483647) % n;
  for (let i = 0; i < 300; i++) { const date = C.addDays('2026-10-01', rnd(150)); const r = rnd(10); S.tx(r < 7 ? { k: 'ex', a: rnd(9000) + 1, acc: 'acc_card', date } : r < 9 ? { k: 'tr', a: rnd(30000) + 1, acc: 'acc_bank', to: 'acc_card', date } : { k: 'in', a: rnd(3000) + 1, acc: 'acc_card', date }); }
  for (let d = '2026-10-01'; d < '2027-03-05'; d = C.addDays(d, 1)) { const c = C.cardInfo(S, 'acc_card', d); assert.equal(c.payable + c.outst, -(C.balances(S, d).acc_card || 0), d); assert.ok(c.payable >= 0); }
});
test('lump sum mode counts the bill, not each purchase', () => {
  const S = mk({ cardMode: 'lump' }); S.tx({ k: 'ex', a: 200000, acc: 'acc_card', date: '2027-01-10' }); S.tx({ k: 'tr', a: 200000, acc: 'acc_bank', to: 'acc_card', date: '2027-02-01' });
  assert.equal(C.totals(S, C.inRange(S, '2027-01-01', '2027-01-31')).ex, 0); assert.equal(C.totals(S, C.inRange(S, '2027-02-01', '2027-02-28')).ex, 200000);
});
test('debit card spends from its bank', () => {
  const S = mk(); C.put(S, { id: 'dc', t: 'acc', u: 2, d: { grp: 'grp_debit', name: 'Debit', link: 'acc_bank' } }); S.tx({ k: 'ex', a: 100, acc: 'dc', date: '2027-01-01' });
  assert.equal(C.balances(S, '2027-01-01').acc_bank, -100); assert.equal(C.worth(S, '2027-01-01').total, -100);
});
test('repeats', () => {
  assert.deepEqual(C.repDates({ freq: 'm1', start: '2027-01-31' }, '2027-04-30'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(C.repDates({ freq: 'wd', start: '2027-01-01' }, '2027-01-05'), ['2027-01-01', '2027-01-04', '2027-01-05']);
  assert.deepEqual(C.repDates({ freq: 'm1', start: '2027-01-05', after: '2027-02-05', end: '2027-03-31' }, '2027-09-01'), ['2027-03-05']);
  const S = mk(); C.put(S, { id: 'r1', t: 'rep', u: 2, d: { freq: 'm1', start: '2027-01-05', tpl: { k: 'ex', a: 99900, acc: 'acc_card', cat: 'cat_ex4' } } });
  assert.equal(C.dueEntries(S, '2027-01-04').length, 0);
  const due = C.dueEntries(S, '2027-02-06'); assert.equal(due.length, 2); due.forEach(e => C.put(S, { id: e.id, t: 'tx', u: 3, d: e.d }));
  assert.equal(C.dueEntries(S, '2027-02-06').length, 0);
  C.put(S, { id: due[0].id, t: 'tx', u: 4, x: 1, d: {} }); assert.equal(C.dueEntries(S, '2027-02-06').length, 0, 'a deleted entry stays deleted');
});
test('automatic card bill', () => {
  const S = mk(); patch(S, 'acc_card', { auto: 1, autoFrom: '2027-01-01' }); S.tx({ k: 'ex', a: 70000, acc: 'acc_card', date: '2027-01-10' });
  const due = C.dueEntries(S, '2027-02-03'); assert.equal(due.length, 1); assert.equal(due[0].d.a, 70000); assert.equal(due[0].d.date, '2027-02-01');
});
test('installments, budgets, merge', () => {
  assert.deepEqual(C.splitInstallments(10000, 3), [3334, 3333, 3333]);
  const S = mk(); C.put(S, { id: 'bud_cat_ex0', t: 'bud', u: 2, d: { a: 500, by: { '2027-02': 900 } } }); assert.equal(C.budgetTotal(S, '2027-01'), 500); assert.equal(C.budgetTotal(S, '2027-02'), 900);
  assert.equal(C.mergeIn(S, { id: 'acc_cash', t: 'acc', u: 0, d: {} }), false); assert.equal(C.mergeIn(S, { id: 'acc_cash', t: 'acc', u: 9, x: 1, d: {} }), true); assert.equal(C.get(S, 'acc_cash'), null);
});

test('pay day', () => {
  const S = mk(); S.tx({ k: 'ex', a: 70000, acc: 'acc_card', date: '2026-12-10' }); C.put(S, { id: 'rent', t: 'bill', u: 2, d: { name: 'Rent', a: 1200000, day: 1, from: '2027-01', every: 1 } }); C.put(S, { id: 'ins', t: 'bill', u: 2, d: { name: 'Insurance', a: 0, day: 31, from: '2027-01', every: 3 } });
  C.put(S, { id: 'r1', t: 'rep', u: 2, d: { freq: 'm1', start: '2026-12-05', tpl: { k: 'ex', a: 99900, note: 'AppleCare+' } } });
  let l = C.payDay(S, '2027-01', '2027-01-01'); assert.deepEqual(l.map(x => [x.name, x.a, x.due, x.done]), [['Credit Card', 70000, '2027-01-01', false], ['Rent', 1200000, '2027-01-01', false], ['AppleCare+', 99900, '2027-01-05', false], ['Insurance', 0, '2027-01-31', false]]);
  C.put(S, { id: 'bl_rent_2027-01', t: 'tx', u: 3, d: { k: 'ex', a: 1250000, acc: 'acc_bank', date: '2027-01-01' } }); S.tx({ k: 'tr', a: 70000, acc: 'acc_bank', to: 'acc_card', date: '2027-01-01' });
  l = C.payDay(S, '2027-01', '2027-01-01'); assert.equal(l.filter(x => x.done).length, 2); assert.equal(l.find(x => x.name === 'Rent').a, 1250000); assert.deepEqual(C.payDay(S, '2027-02', '2027-01-01').map(x => x.name), ['Rent', 'AppleCare+']); assert.equal(C.payDay(S, '2026-12', '2027-01-01').some(x => x.kind === 'bill'), false);
});

test('EMI for a friend', () => {
  const S = mk(); patch(S, 'acc_card', { settle: 24 }); assert.equal(C.nextStatement(S, 'acc_card', '2027-01-01'), '2027-01-23'); assert.equal(C.nextStatement(S, 'acc_card', '2027-01-23'), '2027-02-23'); assert.equal(C.nextStatement(S, 'acc_bank', '2027-01-31'), '2027-02-28');
  C.put(S, { id: 'u', t: 'acc', u: 2, d: { grp: 'grp_person', name: 'U', emi: [{ id: 'f', name: 'Fridge EMI', acc: 'acc_card', a: 1115700, n: 6, done: 2, paid: 1, next: '2027-01-23', amt: { 2: 1133000, 3: 1128600 } }] } });
  S.tx({ k: 'adj', a: 1133000, acc: 'u', date: '2027-01-01' }); const on = '2027-01-01', due = d => C.dueEntries(S, d).forEach(e => C.put(S, { id: e.id, t: 'tx', u: 3, d: e.d }));
  due(on); let i = C.emis(S, 'u', on)[0]; assert.deepEqual([i.billed, i.left, i.paidN, i.owed, i.next.date, i.next.a, i.toCome, i.end, i.done], [2, 4, 1, 1133000, '2027-01-23', 1128600, 1128600 + 3 * 1115700, '2027-04-23', false]);
  S.tx({ k: 'tr', a: 1000000, acc: 'u', to: 'acc_bank', pay: 'f', date: on }); i = C.emis(S, 'u', on)[0]; assert.deepEqual([i.paidN, i.owed], [1, 133000]);
  S.tx({ k: 'tr', a: 133000, acc: 'u', to: 'acc_bank', date: on }); i = C.emis(S, 'u', on)[0]; assert.deepEqual([i.paidN, i.owed], [2, 0], 'an unmarked payment counts too');
});

test('subscriptions', () => {
  const S = mk(), r = (id, d) => C.put(S, { id, t: 'rep', u: 2, d: { sub: 1, ...d } }), tpl = (note, a, acc = 'acc_card') => ({ k: 'ex', a, acc, cat: 'cat_ex4', note });
  r('c', { freq: 'm1', start: '2027-01-18', tpl: tpl('Claude', 199900) }); r('w', { freq: 'm1', start: '2027-01-03', tpl: tpl('Wi-Fi', 94282, 'acc_bank') }); r('a', { freq: 'y1', start: '2027-07-15', tpl: tpl('Adobe', 399900) }); r('x', { freq: 'm1', start: '2026-11-02', end: '2027-01-01', off: 'c', tpl: tpl('Music', 29900) }); r('p', { sub: 0, freq: 'm1', start: '2027-01-05', tpl: tpl('Plain', 5) });
  const s = C.subs(S, '2027-01-01'); assert.deepEqual(s.list.map(x => [x.name, x.next, x.on, x.soon]), [['Wi-Fi', '2027-01-03', true, true], ['Claude', '2027-01-18', true, false], ['Adobe', '2027-07-15', true, false], ['Music', null, false, false]]);
  assert.equal(s.year, 12 * (199900 + 94282) + 399900); assert.equal(s.month, Math.round(s.year / 12));
  assert.deepEqual(C.payDay(S, '2027-01', '2027-01-01').map(x => x.name), ['Wi-Fi', 'Plain'], 'card subscriptions come in the card bill');
  assert.deepEqual(C.dueEntries(S, '2027-01-18').map(e => e.id).sort(), ['rp_c_2027-01-18', 'rp_p_2027-01-05', 'rp_w_2027-01-03', 'rp_x_2026-11-02', 'rp_x_2026-12-02']); assert.equal(C.dueEntries(S, '2027-03-01').some(e => e.id === 'rp_x_2027-01-02'), false);
});

test('collect and card limit', () => {
  const S = mk(); patch(S, 'acc_card', { settle: 24, limit: 10000000 });
  C.put(S, { id: 'u', t: 'acc', u: 2, d: { grp: 'grp_person', name: 'U', emi: [{ id: 'f', name: 'Fridge EMI', acc: 'acc_card', a: 1115700, n: 6, done: 2, paid: 2, next: '2027-01-23', amt: { 3: 1128600 } }] } }); S.tx({ k: 'adj', a: 5700, acc: 'u', date: '2027-01-01' });
  assert.equal(C.toCollect(S, '2027-01-19').length, 0); { const c = C.toCollect(S, '2027-01-20')[0]; assert.deepEqual([c.a, c.due, c.rest, c.on, c.list[0].last], [1134300, 1128600, 5700, '2027-01-23', 3]); } let l = C.cardLimit(S, 'acc_card', '2027-01-22'); assert.deepEqual([l.held, l.used, l.lv], [1128600 + 3 * 1115700, 1128600 + 3 * 1115700, 'mid']);
  C.dueEntries(S, '2027-01-23').forEach(e => C.put(S, { id: e.id, t: 'tx', u: 3, d: e.d })); const c = C.toCollect(S, '2027-01-23')[0]; assert.deepEqual([c.a, c.due, c.rest], [1134300, 1128600, 5700]);
  l = C.cardLimit(S, 'acc_card', '2027-01-23'); assert.deepEqual([l.held, l.used], [3 * 1115700, 1128600 + 3 * 1115700], 'billing an installment does not change what is used');
  S.tx({ k: 'tr', a: 1134300, acc: 'u', to: 'acc_bank', pay: 'f', payA: 1128600, date: '2027-01-24' }); assert.equal(C.toCollect(S, '2027-01-24').length, 0); const i = C.emis(S, 'u', '2027-01-24')[0]; assert.deepEqual([i.paidN, i.list[3].left], [3, 1115700]);
  S.tx({ k: 'tr', a: 9000000, acc: 'acc_bank', to: 'u', date: '2027-01-25' }); assert.equal(C.toCollect(S, '2027-01-25').length, 0, 'a separate loan is not an EMI');
  S.tx({ k: 'ex', a: 5000000, acc: 'acc_card', date: '2027-01-25' }); assert.equal(C.cardLimit(S, 'acc_card', '2027-01-25').lv, 'hi'); assert.equal(C.cardLimit(S, 'acc_bank'), null);
});

test('refundable deposit', () => {
  const S = mk(); C.put(S, { id: 'acc_dep', t: 'acc', u: 2, d: { grp: 'grp_other', name: 'To get back' } }); const on = '2027-01-31', B = () => { const b = C.balances(S, on); return [b.acc_bank || 0, b.acc_dep || 0]; }, T = () => C.totals(S, C.live(S, 'tx'));
  const e = S.tx({ k: 'ex', a: 260000, acc: 'acc_bank', cat: 'cat_ex2', date: '2027-01-02' }); C.put(S, { id: 'dp_' + e, t: 'tx', u: 2, d: { k: 'tr', dep: 1, exp: e, a: 100000, acc: 'acc_bank', to: 'acc_dep', date: '2027-01-02', note: 'Car rental' } });
  assert.deepEqual(B(), [-360000, 100000]); assert.equal(T().ex, 260000); assert.equal(C.worth(S, on).total, -260000); assert.equal(C.deposits(S)[0].left, 100000);
  const b = S.tx({ k: 'tr', a: 70000, acc: 'acc_dep', to: 'acc_bank', dpf: 'dp_' + e, date: '2027-01-05' }); assert.equal(T().in, 0); assert.equal(C.deposits(S)[0].left, 30000);
  const l = S.tx({ k: 'ex', a: 30000, acc: 'acc_dep', cat: 'cat_ex2', dpf: 'dp_' + e, date: '2027-01-05' }); assert.deepEqual(B(), [-290000, 0]); assert.equal(T().ex, 290000); assert.equal(C.deposits(S)[0].left, 0);
  assert.deepEqual(C.withDeposit(S, [e]).sort(), [e, 'dp_' + e, b, l].sort());
});

test('long term money', () => {
  const S = mk(); C.put(S, { id: 'mf', t: 'acc', u: 2, d: { grp: 'grp_invest', name: 'Mutual Funds' } }); C.put(S, { id: 'fd', t: 'acc', u: 2, d: { grp: 'grp_bank', name: 'FD', long: 1 } });
  S.tx({ k: 'adj', a: 1000, acc: 'acc_bank', date: '2027-01-01' }); S.tx({ k: 'adj', a: 5000, acc: 'mf', date: '2027-01-01' }); S.tx({ k: 'adj', a: 300, acc: 'fd', date: '2027-01-01' });
  let w = C.worth(S, '2027-01-02'); assert.deepEqual([w.total, w.long, w.all], [1000, 5300, 6300]); S.tx({ k: 'tr', a: 400, acc: 'acc_bank', to: 'mf', date: '2027-01-02' }); w = C.worth(S, '2027-01-02'); assert.deepEqual([w.total, w.long, w.all], [600, 5700, 6300]);
  patch(S, 'mf', { long: 0 }); assert.equal(C.worth(S, '2027-01-02').long, 300);
});

test('free to spend keeps card spending aside and knows whose it was', () => {
  const S = mk(); C.put(S, { id: 'mum', t: 'acc', u: 2, d: { grp: 'grp_person', name: 'Mum' } }); const d = '2027-01-05', f = () => C.freeMoney(S, d);
  S.tx({ k: 'adj', a: 100000, acc: 'acc_bank', date: '2027-01-01' }); S.tx({ k: 'adj', a: 5000, acc: 'acc_cash', date: '2027-01-01' }); assert.deepEqual([f().have, f().kept, f().free], [105000, 0, 105000]);
  S.tx({ k: 'ex', a: 20000, acc: 'acc_card', cat: 'cat_ex0', date: '2027-01-02', c: 1 }); S.tx({ k: 'tr', a: 30000, acc: 'acc_card', to: 'mum', date: '2027-01-03', c: 2 });
  assert.deepEqual([f().kept, f().free], [50000, 55000]); assert.deepEqual(f().cards[0].parts, [{ who: 'mum', a: 30000 }, { who: '', a: 20000 }]);
  S.tx({ k: 'tr', a: 30000, acc: 'mum', to: 'acc_bank', date: '2027-01-04', c: 3 }); assert.deepEqual([f().have, f().kept, f().free], [135000, 50000, 85000]);
  S.tx({ k: 'tr', a: 20000, acc: 'acc_bank', to: 'acc_card', date: '2027-01-04', c: 4 }); assert.deepEqual([f().kept, f().free, f().cards[0].parts], [30000, 85000, [{ who: 'mum', a: 30000 }]]);
  S.tx({ k: 'tr', a: 30000, acc: 'acc_bank', to: 'acc_card', date: '2027-01-05', c: 5 }); assert.deepEqual([f().kept, f().free, f().cards.length], [0, 85000, 0]);
});

test('an entry dated ahead counts from its own day', () => {
  const S = mk(); S.tx({ k: 'ex', a: 2000, acc: 'acc_cash', cat: 'cat_ex0', date: '2027-01-01' }); S.tx({ k: 'ex', a: 448100, acc: 'acc_card', cat: 'cat_ex0', date: '2027-01-23' });
  const t = now => C.totals(S, C.soFar(S, '2027-01-01', '2027-01-31', now)).ex; assert.deepEqual([t('2027-01-01'), t('2027-01-22'), t('2027-01-23'), t('2027-03-01')], [2000, 2000, 450100, 450100]);
  assert.equal(C.soFar(S, '2027-02-01', '2027-02-28', '2027-01-01').length, 0); assert.equal(C.inRange(S, '2027-01-01', '2027-01-31').length, 2);
});

test('remaining is what is free, now or when the month ended', () => {
  const S = mk(); C.put(S, { id: 'pg', t: 'acc', u: 2, d: { grp: 'grp_person', name: 'Anil' } }); const now = '2027-02-10', line = (from, to) => C.monthLine(S, to, C.totals(S, C.soFar(S, from, to, now)), now);
  S.tx({ k: 'adj', a: 100000, acc: 'acc_bank', date: '2027-01-01' }); S.tx({ k: 'ex', a: 20000, acc: 'acc_bank', cat: 'cat_ex0', date: '2027-01-05' }); S.tx({ k: 'in', a: 50000, acc: 'acc_bank', cat: 'cat_in0', date: '2027-02-03' }); S.tx({ k: 'ex', a: 7000, acc: 'acc_card', cat: 'cat_ex0', date: '2027-02-04' }); S.tx({ k: 'ex', a: 900, acc: 'acc_bank', cat: 'cat_ex0', date: '2027-02-20' });
  assert.deepEqual(line('2027-01-01', '2027-01-31'), { in: 0, ex: 20000, left: 80000 }); assert.deepEqual(line('2027-02-01', '2027-02-28'), { in: 50000, ex: 7000, left: 123000 });
  S.tx({ k: 'tr', a: 15000, acc: 'pg', to: 'acc_bank', date: '2027-01-31' }); assert.equal(line('2027-02-01', '2027-02-28').left, 123000); const f = C.freeMoney(S, now); assert.deepEqual([f.have, f.bills, f.owed, f.free], [145000, 7000, 15000, 123000]);
});

test('recently deleted brings back an entry with its parts', () => {
  const S = mk(), now = Date.now(), del = (id, u = now) => { const r = S.recs.get(id); C.put(S, { ...r, x: 1, u }); }, tx = (id, d) => C.put(S, { id, t: 'tx', u: 1, x: 0, d: { date: '2027-01-02', a: 100, acc: 'acc_cash', ...d } }), bring = x => C.untrash(S, x).forEach(w => { const r = S.recs.get(w.id); C.put(S, { ...r, x: 0, d: w.d || r.d }); });
  tx('e', { k: 'ex', cat: 'cat_ex0' }); tx('dp_e', { k: 'tr', dep: 1, exp: 'e', to: 'acc_dep' }); tx('b', { k: 'tr', acc: 'acc_dep', to: 'acc_cash', dpf: 'dp_e' }); tx('z', { k: 'ex', cat: 'cat_ex0' }); tx('old', { k: 'ex' }); tx('sd_1', { k: 'in', gone: 1 });
  ['e', 'dp_e', 'b'].forEach(i => del(i)); del('z', now - 864e5); del('old', now - 31 * 864e5); del('sd_1');
  let l = C.trash(S, now); assert.deepEqual(l.map(x => [x.r.id, x.parts.map(p => p.id).sort()]), [['e', ['b', 'dp_e']], ['z', []]]); bring(l[0]); assert.deepEqual(C.live(S, 'tx').map(x => x.id).sort(), ['b', 'dp_e', 'e']); assert.deepEqual(C.trash(S, now).map(x => x.r.id), ['z']);
  // only the part was deleted, then the rest: the part brings its owner along
  del('b', now - 9e6); ['e', 'dp_e'].forEach(i => del(i)); l = C.trash(S, now); assert.deepEqual(l.map(x => x.r.id), ['e', 'b', 'z']); bring(l[1]); assert.ok(C.get(S, 'dp_e') && C.get(S, 'e') && C.get(S, 'b'));
  // a repeat does not fill the days it was deleted
  C.put(S, { id: 'r', t: 'rep', u: now - 5 * 864e5, x: 1, d: { start: '2026-12-01', freq: 'd1', tpl: { k: 'ex', a: 5, acc: 'acc_cash', cat: 'cat_ex0' } } }); bring(C.trash(S, now).find(x => x.r.id === 'r')); assert.deepEqual(C.repDates(C.get(S, 'r'), C.today()), [C.today()]);
});
test('damaged records are left out and never stop anything', () => {
  const S = mk(), bad = (id, t, d) => C.put(S, { id, t, u: 1, x: 0, d }); S.tx({ k: 'in', a: 5000, acc: 'acc_bank', date: '2027-01-01', cat: 'cat_in0' });
  bad('1', 'tx', { k: 'ex', a: 'abc', acc: 'acc_bank', date: '2027-01-01' }); bad('2', 'tx', { k: 'ex', a: 5 }); bad('3', 'tx', { k: 'zz', a: 5, date: '2027-01-01' }); bad('4', 'rep', { tpl: { k: 'ex', a: 5 } }); bad('5', 'rep', { start: '2027-01-01', freq: 'm1' }); bad('p', 'acc', { grp: 'grp_person', name: 'P', emi: [{ id: 'x', n: 5, a: 100 }, null] }); bad('q', 'acc', { grp: 'grp_person', emi: 'no' });
  assert.equal(C.unread(S), 5); assert.equal(C.balances(S).acc_bank, 5000); assert.deepEqual(C.dueEntries(S, '2027-02-01'), []); assert.deepEqual(C.emis(S, 'p'), []); assert.deepEqual(C.toCollect(S), []); assert.equal(C.freeMoney(S).have, 5000);
});
