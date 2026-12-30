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
