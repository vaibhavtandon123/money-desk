// Money Desk core: dates, money, balances, card cycles, repeats. No screen code here, so it can be tested on its own.
// All money is kept as whole paise (1 rupee = 100) so totals never drift.

export const TYPES = ['grp', 'acc', 'cat', 'tx', 'bud', 'bmk', 'rep', 'memo', 'tag', 'cur', 'set', 'bill'];
export const DEFAULTS = {
  monthStart: 1, weekStart: 0, carry: false, start: 'daily', swipe: 'date', autocomplete: true, timeInput: false,
  showDesc: false, order: 'amount', cardMode: 'time', repShow: 'date', subcat: true, decimals: 2,
  currency: 'INR', symbol: '₹', symPos: 'front', colors: 'ex', theme: 'dark', simple: true,
};

/* ---------- dates (always 'YYYY-MM-DD') ---------- */
const p2 = n => String(n).padStart(2, '0');
export const iso = d => `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
export const toD = s => new Date(s + 'T00:00:00Z');
export const today = (now = new Date()) => `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
export const nowTime = (now = new Date()) => `${p2(now.getHours())}:${p2(now.getMinutes())}`;
export const addDays = (s, n) => { const d = toD(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m = 1..12
export const ymd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, 1)); y = t.getUTCFullYear(); m = t.getUTCMonth() + 1; return `${y}-${p2(m)}-${p2(Math.min(d, daysIn(y, m)))}`; };
export const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(y, m + n, d); };
export const dow = s => toD(s).getUTCDay();
export const ymAdd = (ym, n) => addMonths(ym + '-01', n).slice(0, 7);
export const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(toD(s)) && iso(toD(s)) === s;
export const diffDays = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);

// The period a month covers when months start on another day than the 1st
export function monthRange(ym, startDay = 1) {
  const [y, m] = ym.split('-').map(Number);
  return { from: ymd(y, m, startDay), to: addDays(ymd(y, m + 1, startDay), -1) };
}
export function monthOf(date, startDay = 1) {
  const ym = date.slice(0, 7);
  return date >= monthRange(ym, startDay).from ? ym : ymAdd(ym, -1);
}
export const weekStartOf = (date, ws = 0) => addDays(date, -((dow(date) - ws + 7) % 7));

/* ---------- money ---------- */
export function parseAmt(s) {
  if (typeof s === 'number') return Math.round(s * 100);
  const t = String(s ?? '').replace(/[^\d.\-]/g, ''); const n = parseFloat(t);
  return isFinite(n) ? Math.round(n * 100) : 0;
}
export function fmtNum(p, dec = 2, cur = 'INR') {
  const neg = p < 0, v = Math.abs(p) / 100;
  const s = v.toLocaleString(cur === 'INR' ? 'en-IN' : 'en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (neg && /[1-9]/.test(s) ? '-' : '') + s;
}
// Calculator line such as "120+30×2". Returns paise, or null if it cannot be worked out.
export function calc(expr) {
  const src = String(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/[\s,]/g, '').replace(/[+\-*/.]+$/, '');
  if (!src) return 0;
  const tok = src.match(/\d+\.?\d*|\.\d+|[+\-*/]/g);
  if (!tok || tok.join('') !== src) return null;
  const nums = [], ops = []; let sign = 1, want = true;
  for (const t of tok) {
    if (/[+\-*/]/.test(t)) { if (want) { if (t === '-') { sign = -sign; continue; } if (t === '+') continue; return null; } ops.push(t); want = true; }
    else { if (!want) return null; nums.push(sign * parseFloat(t)); sign = 1; want = false; }
  }
  if (want) return null;
  for (let i = 0; i < ops.length;) {
    if (ops[i] === '*' || ops[i] === '/') {
      if (ops[i] === '/' && nums[i + 1] === 0) return null;
      nums.splice(i, 2, ops[i] === '*' ? nums[i] * nums[i + 1] : nums[i] / nums[i + 1]); ops.splice(i, 1);
    } else i++;
  }
  let r = nums[0]; ops.forEach((o, i) => { r = o === '+' ? r + nums[i + 1] : r - nums[i + 1]; });
  r = Math.round((r + Number.EPSILON) * 100);
  return isFinite(r) && Math.abs(r) < 1e14 ? r : null;
}

/* ---------- state ----------
   S = { recs: Map(id -> {id,t,u,x,s,d}) }. live(S,'tx') gives [{id, ...d}] without deleted ones. */
export function makeState() { return { recs: new Map(), cache: {} }; }
export function put(S, rec) { S.recs.set(rec.id, rec); S.cache = {}; }
export function live(S, t) {
  if (!S.cache[t]) {
    const out = []; for (const r of S.recs.values()) if (r.t === t && !r.x) out.push({ ...r.d, id: r.id });
    if (t === 'tx') out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.time || '').localeCompare(a.time || '') || (b.c || 0) - (a.c || 0) || (a.id < b.id ? 1 : -1));
    else out.sort((a, b) => (a.o ?? 1e9) - (b.o ?? 1e9) || String(a.name || '').localeCompare(String(b.name || '')));
    S.cache[t] = out;
  }
  return S.cache[t];
}
export function get(S, id) { const r = S.recs.get(id); return r && !r.x ? { ...r.d, id } : null; }
export const settings = S => S.cache._set || (S.cache._set = { ...DEFAULTS, ...(S.recs.get('settings')?.d || {}) });
export const kindOf = (S, accId) => { const a = get(S, accId); return a ? (get(S, a.grp)?.kind || 'other') : 'other'; };
// Debit cards spend straight from their linked bank account
export function realAcc(S, id) { const a = get(S, id); return a && a.link && get(S, a.link) && kindOf(S, id) === 'debit' ? a.link : id; }

/* ---------- balances ---------- */
// How one entry moves money: [[accountId, paise], ...]
export function moves(S, x) {
  const A = realAcc(S, x.acc);
  if (x.k === 'in') return [[A, x.a]];
  if (x.k === 'ex') return [[A, -x.a]];
  if (x.k === 'adj') return [[A, x.a]];
  if (x.k === 'tr') return [[A, -(x.a + (x.fee || 0))], [realAcc(S, x.to), x.a]];
  return [];
}
export function balances(S, upto = today()) {
  const key = 'bal' + upto; if (S.cache[key]) return S.cache[key];
  const m = {}; for (const x of live(S, 'tx')) if (x.date <= upto) for (const [a, v] of moves(S, x)) m[a] = (m[a] || 0) + v;
  return S.cache[key] = m;
}
// Long term money (funds, insurance, or any account marked long) is kept out of the everyday total
export const isLong = (S, a) => !!(a.long ?? ['invest', 'insurance'].includes(kindOf(S, a.id)));
export function worth(S, upto = today()) {
  const b = balances(S, upto); let as = 0, li = 0, long = 0;
  for (const a of live(S, 'acc')) { if (a.noTotal || a.hidden || (kindOf(S, a.id) === 'debit' && a.link)) continue; const v = b[a.id] || 0; if (isLong(S, a)) long += v; else if (v >= 0) as += v; else li -= v; }
  return { assets: as, liab: li, total: as - li, long, all: as - li + long };
}

// The line on top of a month. Savings is the money you had apart from this month, so savings + income - spending = what you have
export function monthLine(S, to, t, now = today()) { const total = worth(S, to < now ? to : now).total; return { save: total - t.net, in: t.in, ex: t.ex, total }; }
// Money you can use: cash and bank less what is already spent on cards and what you owe people. Payments clear the oldest card spending first, so what is open now is the newest
export function freeMoney(S, now = today()) {
  const b = balances(S, now), on = live(S, 'acc').filter(a => !a.noTotal && !a.hidden && !isLong(S, a)), kind = a => kindOf(S, a.id);
  const have = on.filter(a => ['cash', 'bank', 'savings', 'prepaid'].includes(kind(a))).reduce((s, a) => s + (b[a.id] || 0), 0);
  const cards = on.filter(a => kind(a) === 'card' && b[a.id] < 0).map(a => {
    let left = -b[a.id]; const m = new Map(), by = (who, v) => m.set(who, (m.get(who) || 0) + v);
    for (const x of live(S, 'tx').filter(x => x.date <= now).sort((p, q) => q.date.localeCompare(p.date) || (q.c || 0) - (p.c || 0))) {
      if (left <= 0) break; const out = moves(S, x).reduce((s, [id, v]) => id === a.id && v < 0 ? s - v : s, 0); if (!out) continue;
      const v = Math.min(left, out); by(x.k === 'tr' && kindOf(S, x.to) === 'person' ? x.to : '', v); left -= v;
    }
    if (left > 0) by('', left); return { id: a.id, name: a.name, a: -b[a.id], parts: [...m].map(([who, a]) => ({ who, a })).sort((p, q) => q.a - p.a) };
  });
  const people = on.filter(a => kind(a) === 'person' && b[a.id] < 0).map(a => ({ id: a.id, name: a.name, a: -b[a.id] })).sort((p, q) => q.a - p.a);
  const bills = cards.reduce((s, c) => s + c.a, 0), owed = people.reduce((s, c) => s + c.a, 0), kept = bills + owed; return { have, bills, owed, kept, free: have - kept, cards, people };
}

/* ---------- income and expense lines ----------
   One place decides what counts as income or expense, so every screen shows the same totals. */
export function flows(S, x) {
  const st = settings(S), out = [], lump = st.cardMode === 'lump';
  if (x.k === 'ex') { if (!(lump && kindOf(S, x.acc) === 'card')) out.push({ k: 'ex', a: x.a, cat: x.cat, x }); }
  else if (x.k === 'in') { if (!(lump && kindOf(S, x.acc) === 'card')) out.push({ k: 'in', a: x.a, cat: x.cat, x }); }
  else if (x.k === 'tr') {
    const f = get(S, x.acc), t = get(S, x.to);
    if (lump && kindOf(S, x.to) === 'card' && kindOf(S, x.acc) !== 'card') out.push({ k: 'ex', a: x.a, cat: '_card', x });
    else if (t?.asExp && !f?.asExp) out.push({ k: 'ex', a: x.a, cat: '_a:' + x.to, x });
    else if (f?.asExp && !t?.asExp) out.push({ k: 'in', a: x.a, cat: '_a:' + x.acc, x });
    if (x.fee) out.push({ k: 'ex', a: x.fee, cat: '_fee', x });
  }
  return out;
}
// The same, without what is dated ahead: a planned entry counts from its own day
export const soFar = (S, from, to, now = today()) => inRange(S, from, to < now ? to : now);
export const inRange = (S, from, to) => live(S, 'tx').filter(x => x.date >= from && x.date <= to);
export function totals(S, txs) { let i = 0, e = 0; for (const x of txs) for (const f of flows(S, x)) f.k === 'in' ? i += f.a : e += f.a; return { in: i, ex: e, net: i - e }; }
export function catInfo(S, id) {
  if (id === '_fee') return { id, name: 'Transfer fees', icon: 'landmark' };
  if (id === '_card') return { id, name: 'Card payment', icon: 'credit-card' };
  if (id?.startsWith('_a:')) return { id, name: get(S, id.slice(3))?.name || 'Deleted account', icon: 'landmark' };
  const r = id && S.recs.get(id); return r?.d?.name ? { ...r.d, id } : { id: '_none', name: 'No category', icon: 'circle-help' };
}
export const rootCat = (S, id) => { const c = catInfo(S, id); return c.par && get(S, c.par) ? c.par : c.id; };
export function byCat(S, txs, k) {
  const m = new Map(); let sum = 0;
  for (const x of txs) for (const f of flows(S, x)) if (f.k === k) { const r = rootCat(S, f.cat); m.set(r, (m.get(r) || 0) + f.a); sum += f.a; }
  return { sum, rows: [...m].map(([id, a]) => ({ id, a, pc: sum ? a / sum * 100 : 0 })).sort((a, b) => b.a - a.a) };
}
export const carryBefore = (S, from) => totals(S, live(S, 'tx').filter(x => x.date < from)).net;

/* ---------- credit cards ----------
   settle = the day a new billing cycle starts. pay = the day the bill is paid. */
export function cardInfo(S, accId, on = today()) {
  const a = get(S, accId); if (!a) return null;
  const sd = a.settle || 1, pd = a.pay || 15, [y, m] = on.split('-').map(Number);
  let start = ymd(y, m, sd); if (start > on) start = ymd(y, m - 1, sd);
  const [sy, sm] = start.split('-').map(Number);
  let due = ymd(sy, sm, pd); if (due < start) due = ymd(sy, sm + 1, pd);
  let before = 0, spent = 0, paid = 0;
  for (const x of live(S, 'tx')) {
    if (x.date > on) continue;
    for (const [id, v] of moves(S, x)) if (id === accId) {
      if (x.date < start) before -= v;
      else if (x.k === 'tr' && x.to === accId) paid += v; else spent -= v;
    }
  }
  let payable = before - paid, outst = spent;
  if (payable < 0) { outst += payable; payable = 0; }
  if (outst < 0 && payable > 0) { const c = Math.min(payable, -outst); payable -= c; outst += c; }
  return { start, end: addDays(ymd(sy, sm + 1, sd), -1), billFrom: ymd(sy, sm - 1, sd), billTo: addDays(start, -1), due, payable, outst };
}

/* ---------- repeats ---------- */
export const FREQ = {
  d1: 'Daily', wd: 'Weekdays', we: 'Weekends', w1: 'Weekly', w2: 'Every 2 weeks', w4: 'Every 4 weeks', m1: 'Monthly', eom: 'End of month',
  m2: 'Every 2 months', m3: 'Every 3 months', m4: 'Every 4 months', m6: 'Every 6 months', y1: 'Yearly',
};
export function repDates(r, upto) {
  const out = [], f = r.freq, end = r.end && r.end < upto ? r.end : upto;
  for (let i = 0; i < 6000; i++) {
    let d;
    if (f === 'd1' || f === 'wd' || f === 'we') d = addDays(r.start, i);
    else if (f[0] === 'w') d = addDays(r.start, i * 7 * +f[1]);
    else if (f === 'eom') { const [y, m] = r.start.split('-').map(Number); d = ymd(y, m + i, 31); }
    else if (f === 'y1') d = addMonths(r.start, 12 * i);
    else d = addMonths(r.start, i * +f[1]);
    if (d > end) break;
    if (r.after && d <= r.after) continue;
    const w = dow(d); if (f === 'wd' && (w === 0 || w === 6)) continue; if (f === 'we' && w > 0 && w < 6) continue;
    out.push(d);
  }
  return out;
}
export function nextRep(r, after = today()) { return repDates(r, addDays(after, 400)).find(d => d > after) || null; }
// Subscriptions are repeats marked with sub. off: p paused, c cancelled. Both also set an end date, so nothing more is added
const PERYEAR = { d1: 365, wd: 261, we: 104, w1: 52, w2: 26, w4: 13, m1: 12, eom: 12, m2: 6, m3: 4, m4: 3, m6: 2, y1: 1 };
export function subs(S, now = today()) {
  const list = live(S, 'rep').filter(r => r.sub).map(r => { const next = nextRep(r, now), on = !!next && !r.off; return { ...r, next, on, name: r.tpl.note || catInfo(S, r.tpl.cat).name, year: r.tpl.a * (PERYEAR[r.freq] || 12), soon: on && diffDays(now, next) <= 3 }; })
    .sort((a, b) => b.on - a.on || (a.next || '').localeCompare(b.next || '') || a.name.localeCompare(b.name));
  const year = list.reduce((s, r) => s + (r.on ? r.year : 0), 0); return { list, year, month: Math.round(year / 12) };
}
// Entries that should exist by now but do not. Ids are fixed per date, so two devices never add the same one twice.
export function dueEntries(S, now = today()) {
  const out = [], st = settings(S), upto = st.repShow === 'month' ? monthRange(monthOf(now, st.monthStart), st.monthStart).to : now;
  for (const r of live(S, 'rep')) for (const d of repDates(r, upto)) { const id = `rp_${r.id}_${d}`; if (!S.recs.has(id)) out.push({ id, d: { ...r.tpl, date: d, rep: r.id, c: Date.now() } }); }
  for (const p of live(S, 'acc')) for (const e of p.emi || []) if (get(S, e.acc)) for (let i = (e.done || 0) + 1; i <= e.n; i++) {
    const d = emiDate(e, i), id = emiTx(p.id, e.id, i); if (d > now) break; if (!S.recs.has(id)) out.push({ id, d: { k: 'tr', date: d, a: e.amt?.[i] ?? e.a, acc: e.acc, to: p.id, note: `${emiName(e)} ${i} of ${e.n}`, c: Date.now() } });
  }
  for (const a of live(S, 'acc')) {
    if (!a.auto || !a.bill || !get(S, a.bill) || kindOf(S, a.id) !== 'card') continue;
    let on = a.autoFrom || now;
    for (let i = 0; i < 24; i++) {
      const [y, m] = on.split('-').map(Number), d = ymd(y, m, a.pay || 15);
      if (d > now) break;
      const id = `ap_${a.id}_${d}`;
      if (d >= (a.autoFrom || now) && !S.recs.has(id)) { const amt = cardInfo(S, a.id, d).payable; if (amt > 0) out.push({ id, d: { k: 'tr', date: d, a: amt, acc: a.bill, to: a.id, note: 'Card bill (auto)', c: Date.now() } }); }
      on = ymd(y, m + 1, 1);
    }
  }
  return out;
}

/* ---------- EMIs paid for someone else. They are kept inside the person's own record ---------- */
export const emiTx = (pid, id, i) => `em_${pid}_${id}_${i}`;
export const emiName = e => /\bemi\b/i.test(e.name) ? e.name : `${e.name} EMI`;
const emiDate = (e, i) => e.dates?.[i] || addMonths(e.next, i - (e.done || 0) - 1);
// The next statement day of a card, which is the day before its cycle starts
export function nextStatement(S, acc, now = today()) { const s = get(S, acc)?.settle || 1, [y, m] = now.split('-').map(Number), at = k => addDays(ymd(y, m + k, s), -1); return [0, 1, 2].map(at).find(d => d > now); }
export function emis(S, pid, now = today()) {
  const P = get(S, pid); if (!P?.emi?.length) return []; const tx = live(S, 'tx').filter(x => x.pay && x.acc === pid && x.date <= now);
  const out = P.emi.map(e => {
    let pool = tx.reduce((s, x) => s + (x.pay === e.id ? Math.min(x.payA ?? x.a, x.a) : 0), 0);
    const list = Array.from({ length: e.n }, (_, k) => {
      const i = k + 1, r = S.recs.get(emiTx(pid, e.id, i)), t = r && !r.x ? r.d : null, skip = !!r?.x, date = t?.date || emiDate(e, i), a = t ? t.a : skip ? 0 : e.amt?.[i] ?? e.a, before = i <= (e.paid || 0), got = before ? a : Math.min(pool, a); if (!before) pool -= got;
      return { i, date, a, skip, billed: i <= (e.done || 0) || !!r || date <= now, left: a - got };
    });
    return { e, n: e.n, list };
  });
  // Money that came back without being marked for an EMI pays the oldest installments first
  const due = out.flatMap(o => o.list).filter(x => x.billed && x.left > 0).sort((a, b) => a.date < b.date ? -1 : 1); let extra = due.reduce((s, x) => s + x.left, 0) - Math.max(0, balances(S, now)[pid] || 0);
  for (const x of due) { if (extra <= 0) break; const c = Math.min(extra, x.left); x.left -= c; extra -= c; }
  for (const o of out) {
    o.list.forEach(x => { x.paid = !x.skip && !x.left; }); const up = o.list.filter(x => !x.billed), b = o.list.filter(x => x.billed), sum = l => l.reduce((s, x) => s + x.left, 0);
    Object.assign(o, { billed: b.length, left: up.length, next: up[0] || null, toCome: sum(up), owed: sum(b), paidN: o.list.filter(x => x.paid).length, end: o.list[o.n - 1].date, done: !up.length && !sum(b) });
  }
  return out;
}
// People who have to pay you: an installment is on your bill, or comes within 3 days. A small older balance is asked for too, a bigger loan is not
export function toCollect(S, now = today()) {
  const out = []; for (const p of live(S, 'acc')) {
    if (!p.emi?.length || p.hidden) continue;
    const list = emis(S, p.id, now).map(i => { const near = i.next && i.next.left > 0 && diffDays(now, i.next.date) <= 3 ? i.next : null, parts = [...i.list.filter(x => x.billed && x.left > 0), ...(near ? [near] : [])]; return { ...i, near, parts, ask: parts.reduce((s, x) => s + x.left, 0), last: parts[parts.length - 1]?.i }; }).filter(i => i.parts.length); if (!list.length) continue;
    const due = list.reduce((s, i) => s + i.ask, 0), more = Math.max(0, (balances(S, now)[p.id] || 0) - list.reduce((s, i) => s + i.owed, 0)), rest = more <= Math.max(...list.map(i => i.e.a)) ? more : 0, on = list.map(i => i.near?.date || i.parts[0].date).sort().pop();
    out.push({ id: p.id, name: p.name, a: due + rest, due, rest, list, on });
  }
  return out.sort((a, b) => b.a - a.a);
}
// How much of a card's limit is used. Banks also hold back the installments that are still to come
export function cardLimit(S, id, now = today()) {
  const limit = get(S, id)?.limit; if (!limit) return null; let held = 0;
  for (const x of live(S, 'tx')) if (x.inst && x.k === 'ex' && x.acc === id && x.date > now) held += x.a;
  for (const p of live(S, 'acc')) if (p.emi?.length) for (const i of emis(S, p.id, now)) if (i.e.acc === id) held += i.list.reduce((s, x) => s + (x.billed || x.skip ? 0 : x.a), 0);
  const used = Math.max(0, held - (balances(S, now)[id] || 0)), pc = used / limit * 100; return { limit, used, held, left: limit - used, pc, lv: pc > 80 ? 'hi' : pc > 30 ? 'mid' : '' };
}
export function splitInstallments(a, n) { const b = Math.floor(a / n); return Array.from({ length: n }, (_, i) => i ? b : a - b * (n - 1)); }

/* ---------- refundable deposits ----------
   dep marks the transfer to "To get back". exp is the expense it was paid with. dpf on an entry says which deposit came back or was lost */
export const DEP = 'acc_dep';
export const depOf = (S, expId) => expId ? live(S, 'tx').find(x => x.dep && x.exp === expId) || null : null;
export function deposits(S) {
  const by = {}; for (const x of live(S, 'tx')) if (x.dpf) (by[x.dpf] ||= []).push(x); const sum = (l, k) => l.reduce((s, x) => s + (x.k === k ? x.a : 0), 0);
  return live(S, 'tx').filter(x => x.dep).map(x => { const list = by[x.id] || [], back = sum(list, 'tr'), lost = sum(list, 'ex'); return { ...x, name: x.note || 'Deposit', list, back, lost, left: x.a - back - lost }; });
}
// Deleting an expense or a deposit takes everything that belongs to it along, so no balance is left over
export function withDeposit(S, ids) {
  const out = new Set(ids); for (const id of ids) { const d = depOf(S, id); if (d) out.add(d.id); }
  for (const x of live(S, 'tx')) if (x.dpf && out.has(x.dpf)) out.add(x.id); return [...out];
}

/* ---------- budgets ---------- */
export function budgetFor(S, cat, ym) { const b = get(S, 'bud_' + cat); return b ? (b.by?.[ym] ?? b.a ?? 0) : 0; }
export function budgetTotal(S, ym) { const t = budgetFor(S, 'all', ym); return t || live(S, 'cat').filter(c => c.k === 'ex' && !c.par).reduce((s, c) => s + budgetFor(S, c.id, ym), 0); }

/* ---------- pay day: every bill of a month in one list ---------- */
export function payDay(S, ym, now = today()) {
  const cur = monthOf(now, 1) === ym, out = [];
  if (cur) for (const a of live(S, 'acc')) {
    if (a.hidden || kindOf(S, a.id) !== 'card') continue;
    const c = cardInfo(S, a.id, now), paid = live(S, 'tx').filter(x => x.k === 'tr' && x.to === a.id && x.date >= c.start && x.date <= now).reduce((s, x) => s + x.a, 0);
    if (c.payable || paid) out.push({ kind: 'card', id: a.id, name: a.name, a: c.payable || paid, due: c.due, done: !c.payable, auto: !!a.auto });
  }
  const [y, m] = ym.split('-').map(Number);
  for (const b of live(S, 'bill')) {
    if ((b.from && ym < b.from) || (b.every > 1 && ((y - +b.from.slice(0, 4)) * 12 + m - +b.from.slice(5, 7)) % b.every)) continue;
    const t = get(S, `bl_${b.id}_${ym}`); out.push({ kind: 'bill', id: b.id, name: b.name, a: t ? t.a : b.a || 0, due: ymd(y, m, b.day || 1), done: !!t, bill: b });
  }
  const from = ym + '-01', to = ymd(y, m, 31);
  for (const r of live(S, 'rep')) if (r.tpl.k !== 'in' && !(r.sub && kindOf(S, r.tpl.acc) === 'card')) for (const d of repDates({ ...r, after: '' }, to)) if (d >= from && (d > now || get(S, `rp_${r.id}_${d}`))) out.push({ kind: 'rep', id: r.id, sub: !!r.sub, name: r.tpl.note || catInfo(S, r.tpl.cat).name, a: r.tpl.a, due: d, done: d <= now, auto: true });
  return out.sort((a, b) => a.done - b.done || (a.due < b.due ? -1 : 1));
}

/* ---------- learning: which category a note belongs to ---------- */
const WORDS = {
  'Food': 'chai tea coffee lunch dinner breakfast nashta khana food swiggy zomato pizza burger snacks restaurant hotel dhaba biryani momos juice cake',
  'Transport': 'uber ola rapido auto taxi cab metro bus train irctc parking toll fastag rickshaw', 'Car & Fuel': 'petrol diesel fuel cng car service puncture tyre',
  'Bills & Rent': 'rent kiraya electricity bijli bill wifi internet recharge jio airtel gas cylinder water maintenance', 'Subscriptions': 'netflix spotify adobe icloud applecare gemini youtube prime hotstar claude subscription',
  'Gear': 'camera lens light godox drone tripod battery ssd harddisk mic gimbal memory', 'Shopping': 'amazon flipkart myntra shopping', 'Household': 'grocery groceries kirana sabzi vegetables milk doodh blinkit zepto instamart bigbasket dmart',
  'Clothes': 'shirt jeans shoes kapde clothes', 'Health': 'medicine dawai doctor hospital medical gym pharmacy', 'Social Life': 'movie party outing', 'Education': 'course book books class fees', 'Gift': 'gift birthday shaadi wedding',
  'Client Payment': 'client shoot advance invoice payment', 'Rent Received': 'rent kiraya', 'Salary': 'salary', 'Refund': 'refund cashback', 'Interest': 'interest',
};
const words = s => String(s).toLowerCase().split(/[^\p{L}\p{N}&+]+/u).filter(Boolean);
export function guessCat(S, note, k = 'ex') {
  const w = words(note); if (!w.length) return ''; const full = w.join(' '); let best = '', score = 0;
  for (const x of live(S, 'tx')) { // newest first, so the latest choice wins
    if (x.k !== k || !x.note || !x.cat || !get(S, x.cat)) continue; const n = words(x.note), f = n.join(' '); if (f === full) return x.cat;
    const hit = w.filter(t => t.length > 2 && n.includes(t)).length / Math.max(w.length, n.length); if (hit > score && hit >= .5) { score = hit; best = x.cat; }
  }
  if (best) return best; const cs = live(S, 'cat').filter(c => c.k === k);
  const named = cs.find(c => words(c.name).some(t => t.length > 2 && w.includes(t))); if (named) return named.id;
  for (const c of cs) if (WORDS[c.name] && w.some(t => WORDS[c.name].split(' ').includes(t))) return c.id; return '';
}
/* ---------- one line entry: "Petrol 500 cash", "Got 25000 from client" ---------- */
const STOPS = 'cash card credit debit upi gpay phonepe bank by from for on in to the of se ko ka ki ke me mein got received recieved income credited mila mile aaya aaye paid spent spend diya diye pay with using and rs'.split(' ');
const NUMW = { k: 1e3, hazar: 1e3, hazaar: 1e3, thousand: 1e3, lakh: 1e5, lac: 1e5, l: 1e5, hundred: 100, sau: 100 };
export function parseQuick(S, text, now = today(), last = {}) {
  let t = ' ' + String(text).toLowerCase().replace(/₹|\brs\.?(?=\s|\d)|\brupees?\b|\brupaye\b|\/-/g, ' ').replace(/(\d),(?=\d)/g, '$1') + ' ', date = now; const cut = re => { const m = t.match(re); if (m) t = t.replace(re, ' '); return m; };
  if (cut(/ (day before yesterday|parso|parson) /)) date = addDays(now, -2); else if (cut(/ (yesterday|kal) /)) date = addDays(now, -1); else cut(/ (today|aaj) /);
  const MN = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), dm = cut(new RegExp(` (\\d{1,2})(?:st|nd|rd|th)? (${MN.join('|')})[a-z]* `)); if (dm) { let d = ymd(+now.slice(0, 4), MN.indexOf(dm[2]) + 1, +dm[1]); if (d > now) d = addMonths(d, -12); date = d; }
  let a = 0; const nums = [...t.matchAll(/ (\d+(?:\.\d+)?) ?(k|hazaa?r|thousand|lakh|lac|l|hundred|sau)?(?= )/g)]; if (nums.length) { const m = nums.reduce((p, q) => +q[1] * (NUMW[q[2]] || 1) > +p[1] * (NUMW[p[2]] || 1) ? q : p); a = Math.round(+m[1] * (NUMW[m[2]] || 1) * 100); t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); }
  const has = re => re.test(t), w = () => words(t), A = live(S, 'acc').filter(x => !x.hidden && x.id !== DEP), first = kind => A.find(x => kindOf(S, x.id) === kind)?.id || '';
  const person = A.find(x => kindOf(S, x.id) === 'person' && w().includes(words(x.name)[0])); let acc = '', drop = [];
  const own = A.filter(x => kindOf(S, x.id) !== 'person').map(x => { const n = words(x.name); return { x, n: n.filter(q => !['bank', 'card', 'credit', 'debit', 'account'].includes(q) && w().includes(q)), all: n.every(q => w().includes(q)) }; }).filter(o => o.n.length || o.all);
  if (own.length) { const wantCard = has(/ card /), o = own.sort((p, q) => q.n.length - p.n.length || (wantCard ? (kindOf(S, q.x.id) === 'card') - (kindOf(S, p.x.id) === 'card') : 0))[0]; acc = o.x.id; drop = words(o.x.name); }
  else if (has(/ cash /)) acc = first('cash'); else if (has(/ (credit )?card /)) acc = first('card'); else if (has(/ (upi|gpay|phonepe|paytm|bank) /)) acc = first('bank');
  const LEND = 'gave give given lent lend borrowed borrow loan udhar udhari diya diye'.split(' '); const got = has(/ (got|received|recieved|income|credited|mila|mile|aaya|aaye|salary|refund|cashback|returned|wapas|liya|liye) /), k0 = got ? 'in' : 'ex'; const pick = k => acc || (get(S, last[k + 'a']) && last[k + 'a']) || first('bank') || first('cash') || A[0]?.id || '';
  // A person's name alone is not lending: "Dad medicine 200" is spending on medicine
  const extra = person ? w().filter(q => !words(person.name).includes(q) && !LEND.includes(q) && !STOPS.includes(q) && !drop.includes(q)) : [];
  if (person && (got || w().some(q => LEND.includes(q)) || !extra.length)) { const o = pick('tr'), own2 = kindOf(S, o) === 'person' ? first('bank') || first('cash') : o; return { k: 'tr', a, date, acc: got ? person.id : own2, to: got ? own2 : person.id, note: '', cat: '' }; }
  const STOP = STOPS.concat(drop);
  const keep = w().filter(q => !STOP.includes(q)), note = keep.join(' ').replace(/^\p{L}/u, c => c.toUpperCase()), from = String(text).match(/\bfrom ([\p{L}][\p{L} ]{1,40})/iu);
  const cat = guessCat(S, note || '', k0) || (k0 === 'in' && from ? live(S, 'cat').find(c => c.k === 'in' && c.name === 'Client Payment')?.id || '' : ''); const out = { k: k0, a, date, acc: pick(k0), cat, note };
  // "from Epic Studio" on work income is the client. A name that was used before keeps its spelling
  if (k0 === 'in' && from && get(S, cat)?.wk) { const n = []; for (const q of from[1].trim().split(/\s+/)) { if (STOPS.includes(q.toLowerCase()) || drop.includes(q.toLowerCase()) || /^(today|yesterday|aaj|kal|parso|client|on)$/i.test(q)) break; n.push(q); } const c = n.join(' '); if (c) out.client = live(S, 'tx').find(x => x.client?.toLowerCase() === c.toLowerCase())?.client || c.replace(/^\p{L}/u, l => l.toUpperCase()); }
  return out;
}

/* ---------- first run ---------- */
export function seed() {
  const R = [], add = (id, t, d) => R.push({ id, t, u: 1, x: 0, s: 1, d });
  [['cash', 'Cash'], ['bank', 'Bank Accounts'], ['card', 'Credit Cards'], ['debit', 'Debit Cards'], ['savings', 'Savings'], ['prepaid', 'Wallets & Prepaid'], ['invest', 'Investments'], ['overdraft', 'Overdrafts'], ['loan', 'Loans'], ['insurance', 'Insurance'], ['person', 'People (Lending)'], ['other', 'Others']]
    .forEach(([k, n], i) => add('grp_' + k, 'grp', { name: n, kind: k, o: i }));
  add('acc_cash', 'acc', { grp: 'grp_cash', name: 'Cash', o: 0 });
  add('acc_bank', 'acc', { grp: 'grp_bank', name: 'Bank', o: 0 });
  add('acc_card', 'acc', { grp: 'grp_card', name: 'Credit Card', o: 0, settle: 21, pay: 1, bill: 'acc_bank' });
  [['Food', 'utensils'], ['Bills & Rent', 'receipt-text'], ['Transport', 'car-taxi-front'], ['Car & Fuel', 'fuel'], ['Subscriptions', 'repeat'], ['Gear', 'camera', 1], ['Work Travel', 'luggage', 1], ['Shopping', 'shopping-bag'], ['Household', 'sofa'], ['Clothes', 'shirt'], ['Health', 'heart-pulse'], ['Social Life', 'party-popper'], ['Education', 'graduation-cap'], ['Gift', 'gift'], ['Other', 'package']]
    .forEach(([n, ic, w], i) => add('cat_ex' + i, 'cat', { k: 'ex', name: n, icon: ic, o: i, ...(w ? { wk: 1 } : {}) }));
  [['Client Payment', 'clapperboard', 1], ['Rent Received', 'house'], ['Salary', 'banknote'], ['Refund', 'undo-2'], ['Interest', 'landmark'], ['Other', 'package']]
    .forEach(([n, ic, w], i) => add('cat_in' + i, 'cat', { k: 'in', name: n, icon: ic, o: i, ...(w ? { wk: 1 } : {}) }));
  return R;
}

/* ---------- merge (newest change wins) ---------- */
export function mergeIn(S, rec) { const old = S.recs.get(rec.id); if (old && old.u >= rec.u) return false; put(S, { ...rec, s: 0 }); return true; }
