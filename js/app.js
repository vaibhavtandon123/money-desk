import * as C from './core.js';
import { catIcon, cico } from './icons.js';
import * as St from './store.js';
import * as U from './ui.js';
import { openEntry, openTxMenu } from './entry.js';
import { P } from './pages.js';
import { lockStart } from './lock.js';
import { gate } from './auth.js';
import './dep.js'; import './trash.js'; import { note, setV } from './errlog.js'; import './subs.js'; import { collect } from './emi.js'; import { comingUp } from './soon.js'; import { freeRow, freeSide } from './free.js';
import { newsDot, newsPopup, needsSetup, firstSetup } from './more.js';
const { S, dev } = St, { $, esc, ico, ib } = U;
export const VERSION = '1.15.0';
setV(VERSION);

/* ---------- shared words and rows ---------- */
export const set = () => C.settings(S);
export const money = (p, sym = true) => { const s = set(), n = C.fmtNum(p, s.decimals, s.currency); return !sym ? n : s.symPos === 'back' ? `${n} ${s.symbol}` : n[0] === '-' ? `-${s.symbol} ${n.slice(1)}` : `${s.symbol} ${n}`; };
export const M = (p, c = '', sym = true) => `<span class="num ${c}">${esc(money(p, sym))}</span>`;
export const accName = id => S.recs.get(id)?.d?.name || 'Deleted account';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const ymLabel = ym => `${MON[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;
export const dLabel = d => `${WD[C.dow(d)]}, ${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
export const dm = d => `${d.slice(8)}/${d.slice(5, 7)}`;
export const range = ym => C.monthRange(ym, set().monthStart);
export const thisYm = () => C.monthOf(C.today(), set().monthStart);
export const accs = (f = () => true) => C.live(S, 'grp').flatMap(g => C.live(S, 'acc').filter(a => a.grp === g.id && a.id !== C.DEP && f(a, g)));
export const catLabel = x => { const c = C.catInfo(S, x.cat), p = c.par && C.get(S, c.par); return { icon: catIcon(c.icon || !p ? c : p), name: c.name, par: p?.name }; };
export function txRow(x, { bal, sel, date } = {}) {
  const tr = x.k === 'tr', c = tr ? { icon: cico('arrow-left-right'), name: 'Transfer' } : x.k === 'adj' ? { icon: cico('scale'), name: 'Balance' } : catLabel(x), fl = tr && C.flows(S, x).find(f => f.cat !== '_fee');
  const cls = x.k === 'in' ? 'in' : x.k === 'ex' ? 'ex' : fl ? fl.k : 'mut';
  const where = tr ? `${accName(x.acc)} → ${accName(x.to)}` : accName(x.acc), note = x.note || (tr || x.k === 'adj' ? '' : c.par ? `${c.par} / ${c.name}` : '');
  const sub = [date ? dm(x.date) : '', x.time && set().timeInput ? x.time : '', note ? where : '', x.inst ? `${x.inst.i} of ${x.inst.n}` : '', x.client].filter(Boolean).join(' · ');
  return `<button class="tx ${sel ? 'sel' : ''}" data-a="tx" data-v="${esc(x.id)}"><span class="c">${c.icon}<span class="el">${esc(c.name)}</span></span><span class="m grow"><span class="el" style="display:block">${esc(note || where)}</span>${sub ? `<span class="s el" style="display:block">${esc(sub)}</span>` : ''}${x.desc && set().showDesc ? `<span class="s el" style="display:block">${esc(x.desc)}</span>` : ''}${x.tags?.length ? `<span class="s tag el" style="display:block">${x.tags.map(t => C.get(S, t)?.name).filter(Boolean).map(t => '#' + esc(t)).join(' ')}</span>` : ''}</span><span class="r">${M(x.k === 'adj' ? x.a : Math.abs(x.a), cls)}${x.fee ? `<span class="s sm mut" style="display:block">Fee ${esc(money(x.fee, false))}</span>` : ''}${bal != null ? `<span class="sm mut num" style="display:block">${esc(money(bal, false))}</span>` : ''}</span></button>`;
}
export function dayList(txs, sel) {
  const days = new Map(); txs.forEach(x => days.has(x.date) ? days.get(x.date).push(x) : days.set(x.date, [x]));
  return [...days].map(([d, xs]) => { const t = C.totals(S, xs), w = C.dow(d); return `<div class="day"><button class="dh" data-a="addOn" data-v="${d}" aria-label="Add an entry on ${dLabel(d)}"><span class="d num">${d.slice(8)}</span><span class="pill ${w === 0 ? 'sun' : w === 6 ? 'sat' : ''}">${WD[w]}</span><span class="sm mut grow">${d.slice(5, 7)}.${d.slice(0, 4)}</span><span class="a">${M(t.in, 'in')}</span><span class="a">${M(t.ex, 'ex')}</span></button>${xs.map(x => txRow(x, { sel: sel?.has(x.id) })).join('')}</div>`; }).join('');
}
const limLine = id => { const l = C.cardLimit(S, id); return l ? `<span class="sm el lt ${l.lv}" style="display:block">${l.left < 0 ? `Over the limit by ${esc(money(-l.left))}` : `${esc(money(l.left))} available`}</span>` : ''; };
export const limBar = id => { const l = C.cardLimit(S, id); return l ? `<div class="kv" style="border-top:1px solid var(--ln);margin-top:8px;padding-top:12px">${l.left < 0 ? 'Over the limit by' : 'Available limit'}<b class="lt ${l.lv}">${M(Math.abs(l.left))}</b></div><div class="lim ${l.lv}" role="img" aria-label="${Math.round(l.pc)}% of the limit used"><i style="width:${Math.min(100, l.pc)}%"></i></div><div class="kv sm"><span>${esc(money(l.used))} of ${esc(money(l.limit))} used</span><span>${l.pc > 0 && l.pc < 1 ? '<1' : Math.round(l.pc)}%</span></div>${l.held ? `<div class="kv sm" style="padding-top:0"><span>${esc(money(l.held))} of this is EMIs still to come</span></div>` : ''}` : ''; };
export const monthBar = (l, now) => { const c = (n, v, k) => `${n}<b class="num ${k}">${esc(money(v, false))}</b>`, left = c('Remaining', l.left, l.left < 0 ? 'ex' : ''); return `<div class="tot"><div>${c('Income', l.in, 'in')}</div><div>${c('Expense', l.ex, 'ex')}</div>${now ? `<button data-a="go" data-v="free">${left}</button>` : `<div>${left}</div>`}</div>`; };
export const totBar = (t, l = ['Income', 'Expense', 'Total']) => `<div class="tot"><div>${l[0]}<b class="num in">${esc(money(t.in, false))}</b></div><div>${l[1]}<b class="num ex">${esc(money(t.ex, false))}</b></div><div>${l[2]}<b class="num">${esc(money(t.net, false))}</b></div></div>`;
export const monNav = (label, a = 'mon') => `<div class="mon">${ib('left', a, 'Previous', -1)}<button class="lab" data-a="pickMon">${esc(label)}</button>${ib('right', a, 'Next', 1)}</div>`;
export const segs = (a, cur, list) => `<div class="seg" role="tablist">${list.map(([v, l]) => `<button role="tab" data-a="${a}" data-v="${v}" aria-selected="${v === cur}">${l}</button>`).join('')}</div>`;
export const subs = (a, cur, list) => `<div class="subt" role="tablist">${list.map(([v, l]) => `<button role="tab" data-a="${a}" data-v="${v}" aria-selected="${v === cur}">${l}</button>`).join('')}</div>`;
export const budBar = (used, total, mark) => { const p = total ? used / total * 100 : 0; return `<div class="bud ${used > total ? 'over' : ''}"><i style="width:${Math.min(100, p)}%"></i>${mark != null ? `<u style="left:${Math.min(99.5, mark)}%"></u>` : ''}<span>${Math.round(p)}%</span></div>`; };

/* ---------- main tabs ---------- */
const ui = { tab: 'trans', sub: 'daily', ym: null, st: 'stats', per: 'M', at: null, from: null, to: null, k: 'ex', open: new Set(), sel: null, noteSort: 'a' };
export const uiState = ui;
const TABS = [['trans', 'book', ''], ['stats', 'stats', 'Stats'], ['accs', 'wallet', 'Accounts'], ['more', 'more', 'More']];
const EXTRA = [['cal', 'payday', 'Pay Day'], ['repeat', 'subs', 'Subscriptions'], ['people', 'lending', 'Lending'], ['brief', 'work', 'Work & Clients'], ['scale', 'check', 'Balance check'], ['target', 'budgets', 'Budget']];
// The sidebar extras show only on wide screens (iPad on its side, Mac)
function drawTabs() {
  const u = St.user(); $('#tabs').innerHTML = `<div class="xs brand"><img src="/icons/icon-192.png" alt="" width="30" height="30"><b>Money Desk</b></div><button class="xs btn" data-a="add">${ico('plus')}<span>New entry</span></button>` + TABS.map(([t, i, l]) => `<button class="tb" data-a="tab" data-v="${t}" ${ui.tab === t ? 'aria-current="page"' : ''}>${ico(i)}<span class="ns">${l || dm(C.today())}</span><span class="xs">${l || 'Entries'}</span>${t === 'more' && newsDot() ? '<i class="nd" aria-label="New"></i>' : ''}</button>`).join('') + `<div class="xs hr"></div>` + EXTRA.map(([i, v, l]) => `<button class="xs tb" data-a="go" data-v="${v}">${ico(i)}<span>${l}</span></button>`).join('') + `<button class="xs tb me" data-a="go" data-v="me"><span class="av">${esc((u?.name?.[0] || '?').toUpperCase())}</span><span class="el">${esc(u?.name || 'No account')}</span></button>`;
}
const wide = matchMedia('(min-width:1100px)');
// Right side on wide screens: this month at a glance. Opened entries and pages sit on top of it.
function drawSide() {
  if (!wide.matches) { $('#side').innerHTML = ''; return; }
  const ym = thisYm(), r = range(ym), txs = C.soFar(S, r.from, r.to), t = C.totals(S, txs), g = C.byCat(S, txs, 'ex').rows.slice(0, 5), pd = C.payDay(S, C.today().slice(0, 7)).filter(x => !x.done).slice(0, 5), b = C.budgetTotal(S, ym), w = C.worth(S);
  $('#side').innerHTML = `<header><div class="bar"><h1>${ymLabel(ym)}</h1></div></header><div class="scr"><div class="card"><div class="kv">Income<b>${M(t.in, 'in')}</b></div><div class="kv">Spent<b>${M(t.ex, 'ex')}</b></div><div class="kv">Remaining<b>${M(C.freeMoney(S).free)}</b></div>${b ? `<div style="padding-top:8px">${budBar(t.ex, b)}<div class="kv sm">Budget<b>${esc(money(b))}</b></div></div>` : ''}</div>${pd.length ? `<div class="card"><h2>${ico('cal')}Left to pay</h2>${pd.map(x => `<div class="kv"><span class="el">${esc(x.name)}</span><b>${x.a ? M(x.a) : ''} <span class="mut sm">${dm(x.due)}</span></b></div>`).join('')}<div style="padding-top:8px"><button class="btn o" data-a="go" data-v="payday">Open Pay Day</button></div></div>` : ''}${g.length ? `<div class="card"><h2>${ico('stats')}Where it went</h2>${g.map((x, i) => { const c = C.catInfo(S, x.id); return `<div class="kv"><span class="el"><i class="dot" style="display:inline-block;margin-right:8px;background:${U.PAL[i]}"></i>${catIcon(c)}${esc(c.name)}</span><b>${M(x.a)}</b></div>`; }).join('')}</div>` : ''}<div class="card"><h2>${ico('wallet')}You have</h2><div class="kv">Assets<b>${M(w.assets)}</b></div><div class="kv">Liabilities<b>${M(w.liab)}</b></div><div class="kv">Total<b>${M(w.total)}</b></div>${freeSide()}${w.long ? `<div class="kv" style="border-top:1px solid var(--ln);margin-top:6px;padding-top:12px">Long term<b>${M(w.long)}</b></div><div class="kv sm">Everything together<b>${M(w.all)}</b></div>` : ''}</div></div>`;
}
let lastTab;
export function drawMain() {
  const key = ui.tab + ui.sub + ui.st, top = lastTab === key ? $('#main .scr')?.scrollTop || 0 : 0; lastTab = key;
  let h; try { h = V[ui.tab](); } catch (x) { console.error(x); note(x); h = `<div class="scr">${U.empty('This page could not be shown. Your entries are safe. Try another tab, or open the app again.', 'book')}</div>`; }
  $('#main').innerHTML = h; const s = $('#main .scr'); if (s) s.scrollTop = top; drawTabs(); drawSide();
}
export function refresh() { drawMain(); U.stack.forEach(p => p.keep ? p.onData?.() : p.draw()); }

const V = {
  trans() {
    const s = set(), r = range(ui.ym), subL = [['daily', 'Daily'], ['cal', 'Calendar'], ['month', 'Monthly'], ['sum', 'Summary'], ['memo', 'Description']], yr = ui.ym.slice(0, 4);
    const yearly = ui.sub === 'month', txs = yearly ? C.soFar(S, range(yr + '-01').from, range(yr + '-12').to) : C.soFar(S, r.from, r.to), t = C.totals(S, txs);
    const carry = s.carry && !yearly ? C.carryBefore(S, r.from) : 0, show = { ...t, net: t.net + carry };
    const carryRow = carry ? `<div class="row"><span class="grow mut">Carried over from earlier months</span>${M(carry)}</div>` : '';
    let body = '', cls = 'scr fabs';
    const top = ui.sub === 'daily' && !ui.sel && ui.ym === thisYm() ? strip() : '';
    if (ui.sub === 'daily') body = txs.length ? dayList(txs, ui.sel) + carryRow : carryRow + U.empty(C.inRange(S, r.from, r.to).length ? 'No entries yet. Calendar shows what is planned.' : 'No entries this month', 'book');
    if (ui.sub === 'cal') { cls = 'scr calp'; body = calendar(r, C.inRange(S, r.from, r.to), s); }
    if (yearly) body = months(yr);
    if (ui.sub === 'sum') body = summary(r, txs, t) ;
    if (ui.sub === 'memo') { const ms = C.live(S, 'memo').filter(m => m.pin || (m.date >= r.from && m.date <= r.to)).sort((a, b) => (b.pin || 0) - (a.pin || 0) || (a.date < b.date ? 1 : -1)); body = ms.length ? ms.map(m => `<button class="row" data-a="memo" data-v="${m.id}"><span class="dot" style="background:${esc(m.color || 'var(--t3)')}"></span><span class="grow"><span class="el" style="display:block">${esc(m.title || 'Untitled')}</span><span class="sm mut el" style="display:block">${dm(m.date)} · ${esc(m.body)}</span></span>${m.pin ? ico('pin') : ''}</button>`).join('') : U.empty('No notes this month', 'edit'); }
    return `<header><div class="bar">${ib('search', 'search', 'Search')}<h1>Trans.</h1><span class="sp"></span>${ib('star', 'bookmarks', 'Bookmarks')}${ib('filter', 'filter', 'Filter')}</div>${monNav(yearly ? yr : ymLabel(ui.ym))}${subs('sub', ui.sub, subL)}</header>${ui.sub === 'memo' ? '' : yearly || s.carry ? totBar(show) : monthBar(C.monthLine(S, r.to, t), r.to >= C.today())}${top}${ui.sub === 'cal' ? `<div class="calh">${[...Array(7)].map((_, i) => { const d = (i + s.weekStart) % 7; return `<span class="${d === 0 ? 'ex' : d === 6 ? 'in' : ''}">${WD[d]}</span>`; }).join('')}</div>` : ''}<div class="${cls}" ${ui.sub === 'cal' ? 'style="display:flex;flex-direction:column"' : ''}>${body}</div>${ui.sel ? selBar() : `<button class="fab" data-a="${ui.sub === 'memo' ? 'memo' : 'add'}" aria-label="${ui.sub === 'memo' ? 'Add note' : 'Add entry'}">${ico('plus')}</button>`}`;
  },
  stats() {
    const per = periodOf(), PL = { W: 'Weekly', M: 'Monthly', Y: 'Yearly', P: 'Period', T: 'Trend' }, txs = C.soFar(S, per.from, per.to), t = C.totals(S, txs);
    const head = `<header><div class="bar" style="padding:0 16px">${segs('st', ui.st, [['stats', 'Stats'], ['budget', 'Budget'], ['note', 'Note']])}<button class="sq" data-a="per" aria-label="Period: ${PL[ui.per]}">${ui.per}${ico('down')}</button></div>${ui.per === 'P' ? `<div class="mon"><button class="lab grow" style="text-align:center" data-a="perDates">${esc(per.label)}</button></div>` : monNav(per.label, 'stMon')}${ui.st === 'budget' || ui.per === 'T' ? '' : `<div class="subt"><button data-a="stK" data-v="in" aria-selected="${ui.k === 'in'}">Income ${esc(money(t.in))}</button><button data-a="stK" data-v="ex" aria-selected="${ui.k === 'ex'}">Exp. ${esc(money(t.ex))}</button></div>`}</header>`;
    if (ui.st === 'budget') return head + `<div class="scr">${budget(per)}</div>`;
    if (ui.st === 'note') {
      const m = new Map(); txs.forEach(x => C.flows(S, x).filter(f => f.k === ui.k).forEach(f => { const n = x.note || 'No note', o = m.get(n) || { n, c: 0, a: 0 }; o.c++; o.a += f.a; m.set(n, o); }));
      const rows = [...m.values()].sort((a, b) => ui.noteSort === 'n' ? a.n.localeCompare(b.n) : b[ui.noteSort] - a[ui.noteSort]);
      return head + `<div class="scr"><div class="subt">${[['n', 'Name'], ['c', 'Count'], ['a', 'Amount']].map(([v, l]) => `<button data-a="nSort" data-v="${v}" aria-selected="${ui.noteSort === v}">${l}</button>`).join('')}</div>${rows.map(r => `<button class="row" data-a="noteTx" data-v="${esc(r.n)}"><span class="grow el">${esc(r.n)}</span><span class="mut num" style="width:44px;text-align:center">${r.c}</span><span class="r" style="min-width:110px">${M(r.a)}</span></button>`).join('') || U.empty('No entries in this period', 'stats')}</div>`;
    }
    if (ui.per === 'T') {
      const yms = [...Array(12)].map((_, i) => C.ymAdd(ui.at, i - 11)), ts = yms.map(y => { const r = range(y); return C.totals(S, C.soFar(S, r.from, r.to)); });
      return head + `<div class="scr"><div class="chart">${U.lines(yms.map(y => MON[+y.slice(5) - 1]), [{ v: ts.map(t => t.in), c: 'var(--in)' }, { v: ts.map(t => t.ex), c: 'var(--ex)' }], v => money(v))}</div>${yms.map((y, i) => `<button class="row" data-a="goMon" data-v="${y}"><span class="grow">${ymLabel(y)}</span><span class="two" style="display:flex;gap:14px">${M(ts[i].in, 'in', false)}${M(ts[i].ex, 'ex', false)}</span></button>`).reverse().join('')}</div>`;
    }
    const g = C.byCat(S, txs, ui.k), rows = g.rows.map(r => ({ ...r, ...C.catInfo(S, r.id), a: r.a, pc: r.pc })), big = rows.slice(0, 9), rest = rows.slice(9);
    if (rest.length) big.push({ name: 'Others', a: rest.reduce((s, r) => s + r.a, 0), pc: rest.reduce((s, r) => s + r.pc, 0) });
    return head + `<div class="scr">${rows.length ? `<div class="chart">${U.donut(big)}</div>${rows.map((r, i) => `<button class="row" data-a="catStat" data-v="${esc(r.id)}"><span class="pc" style="background:${U.PAL[Math.min(i, 9)]}">${r.pc < 1 ? '<1' : Math.round(r.pc)}%</span><span class="grow el">${catIcon(r)}${esc(r.name)}</span>${M(r.a)}</button>`).join('')}` : U.empty('No entries in this period', 'stats')}</div>`;
  },
  accs() {
    const w = C.worth(S), b = C.balances(S);
    const body = C.live(S, 'grp').map(g => {
      const as = C.live(S, 'acc').filter(a => a.grp === g.id && !a.hidden && !C.isLong(S, a) && (a.id !== C.DEP || b[a.id])); if (!as.length) return '';
      if (g.kind === 'card') { const ci = as.map(a => C.cardInfo(S, a.id)); return `<div class="sec"><span style="align-self:flex-end">${esc(g.name)}</span><span class="two"><span><span class="sm">Balance payable</span><br>${M(ci.reduce((s, c) => s + c.payable, 0))}</span><span><span class="sm">Outstanding</span><br>${M(ci.reduce((s, c) => s + c.outst, 0))}</span></span></div>${as.map((a, i) => `<button class="row" data-a="acc" data-v="${a.id}"><span class="grow" style="min-width:0"><span class="el" style="display:block">${esc(a.name)}</span>${limLine(a.id)}</span><span class="two" style="display:flex;gap:16px">${M(ci[i].payable, ci[i].payable ? 'ex' : '')}${M(ci[i].outst)}</span></button>`).join('')}`; }
      const bal = a => b[C.realAcc(S, a.id)] || 0, own = as.filter(a => !(g.kind === 'debit' && a.link));
      return `<div class="sec"><span>${esc(g.name)}</span>${own.length ? M(own.reduce((s, a) => s + bal(a), 0)) : ''}</div>${as.map(a => `<button class="row" data-a="acc" data-v="${a.id}"><span class="grow"><span class="el" style="display:block">${esc(a.name)}</span>${g.kind === 'debit' && a.link ? `<span class="sm mut">Uses ${esc(accName(a.link))}</span>` : g.kind === 'person' && bal(a) ? `<span class="sm mut">${bal(a) > 0 ? 'Owes you' : 'You owe'}</span>` : ''}</span>${g.kind === 'debit' && a.link ? '' : M(bal(a), bal(a) < 0 ? 'ex' : g.kind === 'person' && bal(a) > 0 ? 'in' : '')}</button>`).join('')}`;
    }).join('');
    const lg = accs(a => !a.hidden && C.isLong(S, a)), long = lg.length ? `<div class="sec"><span>Long term</span>${M(w.long)}</div>${lg.map(a => `<button class="row" data-a="acc" data-v="${a.id}"><span class="grow el">${esc(a.name)}</span>${M(b[a.id] || 0, (b[a.id] || 0) < 0 ? 'ex' : '')}</button>`).join('')}<div class="kv" style="padding:14px 16px 20px"><span>Everything together</span><b>${M(w.all)}</b></div>` : '';
    return `<header><div class="bar">${ib('line', 'worth', 'Net worth trend')}<h1>Accounts</h1><span class="sp"></span>${ib('edit', 'go', 'Edit accounts', 'accounts')}${ib('plus', 'newAcc', 'Add account')}</div></header>${totBar({ in: w.assets, ex: w.liab, net: w.total }, ['Assets', 'Liabilities', 'Total'])}<div class="scr">${freeRow()}${body + long || U.empty('Add your first account', 'wallet', ['Add account', 'newAcc'])}</div>`;
  },
  more() {
    const s = set(), u = St.user(), acc = St.syncOn(), sy = acc ? u.out ? 'Log in again' : { busy: 'Syncing', error: 'Problem' }[St.sync.state] || 'Synced' : 'Off', full = !s.simple, subM = C.subs(S).month, depM = C.deposits(S).reduce((s, x) => s + Math.max(0, x.left), 0), row = (i, l, a, v = '', d = '', dot = false) => `<button class="row" data-a="go" data-v="${a}">${ico(i)}<span class="grow"><span class="el" style="display:block">${l}</span>${d ? `<span class="sm mut el" style="display:block">${d}</span>` : ''}</span>${v ? `<span class="v">${esc(v)}</span>` : ''}${dot ? '<span class="dot"></span>' : ''}</button>`;
    return `<header><div class="bar"><h1>Settings</h1><span class="sp"></span><button class="mut sm vb" data-a="go" data-v="news">${VERSION}</button></div></header><div class="scr">${row('user', acc ? esc(u.name) : 'Log in or create account', 'me', acc ? sy : '', acc ? esc(u.email) : 'Backups, and the same data on every device', acc && (u.out || !!u.bkErr))}${u?.admin ? row('shield', 'People', 'people', '', 'Accounts, passwords and access') : ''}${row('gift', "What's New", 'news', '', '', newsDot())}
      <div class="sec">Every day</div>${row('cal', 'Pay Day', 'payday', '', 'Bills to pay this month')}${row('repeat', 'Subscriptions', 'subs', subM ? money(subM) : '', subM ? 'Each month, all together' : 'What renews, when and how much')}${row('people', 'Lending', 'lending', '', 'Money you gave or borrowed')}${row('coin', 'To get back', 'deposits', depM ? money(depM) : '', 'Deposits that are returned to you')}${row('brief', 'Work & Clients', 'work', '', 'Shoot income, costs and profit')}${row('scale', 'Balance check', 'check', '', 'Compare with your bank')}${full ? row('calc', 'Calculator', 'calc') : ''}
      <div class="sec">Setup</div>${row('wallet', 'Accounts and cards', full ? 'accSet' : 'accounts')}${row('cout', 'Expense categories', 'catsEx')}${row('cin', 'Income categories', 'catsIn')}${row('target', 'Budget', 'budgets')}${full ? row('repeat', 'Repeat', 'repeats') + row('tag', 'Tags', 'tags') + row('gear', 'Entry settings', 'entrySet', '', 'Month start, carry over, period and more') : ''}
      <div class="sec">App</div>${row('save', 'Backup', 'backup', acc && u.bkErr ? 'Problem' : '', acc ? 'Google Drive, Excel, import, restore' : 'Backup file, Excel, import, restore')}${row('trash', 'Recently deleted', 'trash', '', 'Bring back what you deleted')}${u?.admin ? row('brief', 'Studio Desk', 'studio', '', 'Client payments as income') : ''}${row('lock', 'Passcode', 'passcode', dev.get('pin') ? 'On' : 'Off')}${row('style', 'Style', 'style', { dark: 'Dark', light: 'Light', auto: 'Automatic' }[s.theme])}${row('bell', 'Daily reminder', 'reminder')}${full ? row('coin', 'Main currency', 'mainCur', `${s.currency} (${s.symbol})`) + row('coin', 'Other currencies', 'curs') : ''}${row('help', 'Help', 'help')}${row('bolt', 'Problem log', 'problems', '', 'Errors in the app, without your data')}
      <div class="row">${ico('leaf')}<span class="grow">Simple mode<span class="sm mut" style="display:block">Hides options you rarely need</span></span><button class="sw" role="switch" aria-checked="${!full}" aria-label="Simple mode" data-a="simple"></button></div><div style="height:24px"></div></div>`;
  },
};
function strip() {
  const d = C.today(), t = C.totals(S, C.inRange(S, d, d)).ex, bill = C.live(S, 'acc').filter(a => !a.hidden && C.kindOf(S, a.id) === 'card').map(a => ({ a, c: C.cardInfo(S, a.id) })).filter(x => x.c.payable > 0).sort((p, q) => p.c.due < q.c.due ? -1 : 1)[0];
  return `<div class="strip"><span>Today<b>${M(t, t ? 'ex' : '')}</b></span>${bill ? `<button data-a="go" data-v="payday"><span class="el">${esc(bill.a.name)}, pay by ${dLabel(bill.c.due).slice(5, -5)}</span><b>${M(bill.c.payable)}</b></button>` : ''}</div>`;
}
function calendar(r, txs, s) {
  const by = {}; txs.forEach(x => (by[x.date] ||= []).push(x)); let d = C.weekStartOf(r.from, s.weekStart), out = '';
  for (let i = 0; i < 42; i++, d = C.addDays(d, 1)) {
    if (i >= 35 && i % 7 === 0 && d > r.to) break;
    const off = d < r.from || d > r.to, t = by[d] && C.totals(S, by[d]), w = C.dow(d), sm = p => esc(C.fmtNum(p, 0, s.currency));
    out += `<button class="${off ? 'off' : ''}" data-a="day" data-v="${d}" aria-label="${dLabel(d)}"><span class="n ${d === C.today() ? 'now' : off ? '' : w === 0 ? 'ex' : w === 6 ? 'in' : ''}">${d.slice(8) === '01' || i === 0 ? `${+d.slice(8)}/${+d.slice(5, 7)}` : +d.slice(8)}</span>${t ? `${t.in ? `<span class="in num el">${sm(t.in)}</span>` : ''}${t.ex ? `<span class="ex num el">${sm(t.ex)}</span>` : ''}${t.in || t.ex ? `<span class="num el">${sm(t.net)}</span>` : '<span class="mut">⇄</span>'}` : ''}</button>`;
  }
  return `<div class="cal">${out}</div>`;
}
function months(y) {
  const ws = set().weekStart, line = (a, v, l, sub, t, cls = '') => `<button class="row ${cls}" data-a="${a}" data-v="${v}"><span class="grow">${l}<span class="sm mut" style="display:block">${sub}</span></span><span class="r">${M(t.in, 'in')}</span><span class="r" style="min-width:104px">${M(t.ex, 'ex')}<span class="sm mut num" style="display:block">${esc(money(t.net))}</span></span></button>`;
  return [...Array(12)].map((_, i) => `${y}-${String(12 - i).padStart(2, '0')}`).filter(m => m <= thisYm() || C.soFar(S, range(m).from, range(m).to).length).map(m => {
    const r = range(m); let out = line('openMon', m, `<b>${MON[+m.slice(5) - 1]}</b>`, `${dm(r.from)} to ${dm(r.to)}`, C.totals(S, C.soFar(S, r.from, r.to)));
    if (ui.open.has(m)) { const w = []; for (let d = C.weekStartOf(r.from, ws); d <= r.to; d = C.addDays(d, 7)) w.push(d); out += w.reverse().map(d => { const e = C.addDays(d, 6), now = C.today() >= d && C.today() <= e; return line('goWeek', d, `<span style="padding-left:26px">${dm(d)} to ${dm(e)}</span>`, '', C.totals(S, C.soFar(S, d, e)), now ? 'nowwk' : ''); }).join('') + `<button class="row" data-a="goMon" data-v="${m}"><span class="v grow" style="max-width:none">Open ${ymLabel(m)}</span></button>`; }
    return out;
  }).join('') || U.empty('No entries this year', 'book');
}
function summary(r, txs, t) {
  const pr = range(C.ymAdd(ui.ym, -1)), pt = C.totals(S, C.soFar(S, pr.from, pr.to)), by = {}; let tr = 0;
  txs.forEach(x => { C.flows(S, x).forEach(f => { if (f.k === 'ex') { const k = C.kindOf(S, x.acc); const g = k === 'card' ? 'Card' : k === 'cash' || k === 'bank' || k === 'debit' ? 'Cash and bank' : 'Others'; by[g] = (by[g] || 0) + f.a; } }); if (x.k === 'tr') tr += x.a; });
  const tot = C.budgetTotal(S, ui.ym), wk = P.workTotals(txs), len = C.diffDays(r.from, r.to) + 1, on = C.today(), mark = on < r.from || on > r.to ? null : (C.diffDays(r.from, on) + 1) / len * 100, chg = pt.ex ? Math.round((t.ex - pt.ex) / pt.ex * 100) : null;
  const next = C.live(S, 'rep').flatMap(x => C.repDates(x, r.to).filter(d => d > on && d >= r.from && !S.recs.has(`rp_${x.id}_${d}`)).map(d => ({ d, x: x.tpl }))).sort((a, b) => a.d < b.d ? -1 : 1);
  return `<div class="card"><h2>${ico('wallet')}Spending</h2>${['Cash and bank', 'Card', 'Others'].filter(k => k !== 'Others' || by[k]).map(k => `<div class="kv">${k}<b>${M(by[k] || 0)}</b></div>`).join('')}<div class="kv">Transfers<b>${M(tr)}</b></div><div class="kv">Compared with last month<b>${chg == null ? 'No data' : chg === 0 ? 'Same' : `${Math.abs(chg)}% ${chg > 0 ? 'more' : 'less'}`}</b></div></div>
  <div class="card"><h2>${ico('target')}Budget</h2>${tot ? `${budBar(t.ex, tot, mark)}<div class="kv"><span>Spent ${esc(money(t.ex))}</span><b>${t.ex > tot ? `Over by ${esc(money(t.ex - tot))}` : `${esc(money(tot - t.ex))} left`}</b></div>` : `<button class="btn o" data-a="go" data-v="budgets">Set a budget</button>`}</div>
  <div class="card"><h2>${ico('brief')}Work and home</h2><div class="kv">Work income<b>${M(wk.in, 'in')}</b></div><div class="kv">Work costs<b>${M(wk.ex, 'ex')}</b></div><div class="kv">Home spending<b>${M(t.ex - wk.ex)}</b></div></div>
  ${next.length ? `<div class="card"><h2>${ico('repeat')}Coming up</h2>${next.map(n => `<div class="kv"><span class="el">${dm(n.d)} · ${esc(n.x.note || (n.x.k === 'tr' ? 'Transfer' : C.catInfo(S, n.x.cat).name))}</span><b>${M(n.x.a)}</b></div>`).join('')}</div>` : ''}
  <div style="padding:6px 16px"><button class="btn o" data-a="excel" data-v="month">${ico('table')}Export to Excel</button></div>`;
}
function budget(per) {
  if (ui.per !== 'M' && ui.per !== 'Y') return `<div class="empty">${ico('target')}<div>Budgets are monthly. Choose Monthly or Yearly to see them.</div></div>`;
  const yms = ui.per === 'M' ? [ui.at] : [...Array(12)].map((_, i) => `${ui.at.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`), sum = f => yms.reduce((s, y) => s + f(y), 0);
  const g = C.byCat(S, C.soFar(S, per.from, per.to), 'ex'), used = Object.fromEntries(g.rows.map(r => [r.id, r.a])), total = sum(y => C.budgetTotal(S, y)), on = C.today(), mark = on < per.from || on > per.to ? null : (C.diffDays(per.from, on) + 1) / (C.diffDays(per.from, per.to) + 1) * 100;
  const cs = C.live(S, 'cat').filter(c => c.k === 'ex' && !c.par).map(c => ({ ...c, b: sum(y => C.budgetFor(S, c.id, y)) })).filter(c => c.b);
  if (!total && !cs.length) return `<div class="empty">${ico('target')}<div>You have no budget yet.${g.sum ? ` Spent so far: ${esc(money(g.sum))}.` : ''}</div><button class="btn o" data-a="go" data-v="budgets" style="margin:16px auto 0;max-width:220px">Set a budget</button></div>`;
  return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><span><span class="mut sm">${g.sum > total ? 'Over budget by' : 'Remaining'}</span><br><span style="font-size:25px" class="num">${esc(money(Math.abs(total - g.sum)))}</span></span><button class="chip" data-a="go" data-v="budgets" style="margin:0">Budget settings</button></div>${budBar(g.sum, total, mark)}<div class="kv"><span>Spent ${esc(money(g.sum))}</span><b>of ${esc(money(total))}</b></div></div>${cs.map(c => `<button class="row" data-a="catStat" data-v="${c.id}" style="display:block"><span style="display:flex;justify-content:space-between;margin-bottom:8px"><span>${catIcon(c)}${esc(c.name)}</span><span class="mut num">${esc(money(c.b))}</span></span>${budBar(used[c.id] || 0, c.b, mark)}<span class="kv sm" style="padding-bottom:0"><span>${esc(money(used[c.id] || 0))}</span><b>${(used[c.id] || 0) > c.b ? 'Over by ' + esc(money(used[c.id] - c.b)) : esc(money(c.b - (used[c.id] || 0))) + ' left'}</b></span></button>`).join('')}`;
}
export function periodOf(per = ui.per, at = ui.at) {
  if (per === 'W') { const from = C.weekStartOf(at.length > 7 ? at : C.today(), set().weekStart), to = C.addDays(from, 6); return { from, to, label: `${dm(from)} to ${dm(to)}` }; }
  if (per === 'Y') { const y = at.slice(0, 4); return { from: range(y + '-01').from, to: range(y + '-12').to, label: y }; }
  if (per === 'P') return { from: ui.from, to: ui.to, label: `${dLabel(ui.from).slice(5)} to ${dLabel(ui.to).slice(5)}` };
  if (per === 'T') return { ...range(at), label: `Up to ${ymLabel(at)}` };
  return { ...range(at), label: ymLabel(at) };
}
const selBar = () => { const xs = [...ui.sel].map(id => C.get(S, id)).filter(Boolean), t = C.totals(S, xs); return `<div class="selbar"><span class="grow"><b>${xs.length} selected</b><span class="sm mut num" style="display:block">${esc(money(t.net))}</span></span>${ib('copy', 'selCopy', 'Copy')}${ib('trash', 'selDel', 'Delete')}${ib('x', 'selOff', 'Close')}</div>`; };

/* ---------- actions ---------- */
export async function pickMonth(ym) {
  return new Promise(ok => {
    let y = +ym.slice(0, 4); const html = () => `<div class="mon">${ib('left', '', 'Previous year', -1)}<span class="lab b">${y}</span>${ib('right', '', 'Next year', 1)}</div><div class="grid" style="grid-template-columns:repeat(4,1fr)">${MON.map((m, i) => { const v = `${y}-${String(i + 1).padStart(2, '0')}`; return `<button class="${v === ym ? 'on' : ''}" data-m="${v}">${m}</button>`; }).join('')}</div><button class="op" data-m="${thisYm()}">This month</button>`;
    const v = U.custom(`<div class="sheet" data-box>${html()}</div>`, e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) v.close(b.dataset.m); else if (b.classList.contains('ib')) { y += +b.dataset.v; $('[data-box]', v).innerHTML = html(); } }); v.p.then(ok);
  });
}
const shift = n => { ui.ym = ui.sub === 'month' ? C.ymAdd(ui.ym, 12 * n) : C.ymAdd(ui.ym, n); ui.sel = null; drawMain(); };
const stShift = n => { ui.at = ui.per === 'W' ? C.addDays(ui.at, 7 * n) : C.ymAdd(ui.at.slice(0, 7), ui.per === 'Y' ? 12 * n : n); drawMain(); };
Object.assign(U.acts, {
  back: () => U.back(), simple: () => St.setPref({ simple: !set().simple }),
  tab(v) { if (ui.tab === v && v === 'trans') { ui.ym = thisYm(); if (ui.sub === 'month') ui.sub = set().start; } if (v === 'stats' && ui.tab !== 'stats' && !ui.at) ui.at = ui.ym; ui.tab = v; ui.sel = null; drawMain(); },
  sub(v) { ui.sub = v; ui.sel = null; drawMain(); }, mon: v => shift(+v), stMon: v => stShift(+v),
  async pickMon() { const st = ui.tab === 'stats', v = await pickMonth((st ? ui.at : ui.ym).slice(0, 7)); if (v) { st ? ui.at = ui.per === 'W' ? range(v).from : v : ui.ym = v; if (!st && ui.sub === 'month') ui.open.add(v); drawMain(); } },
  st(v) { ui.st = v; if (v === 'budget' && !'MY'.includes(ui.per)) { ui.per = 'M'; ui.at = thisYm(); } drawMain(); }, stK(v) { ui.k = v; drawMain(); }, nSort(v) { ui.noteSort = v; drawMain(); },
  async per() {
    const v = await U.sheet('Show', [['W', 'Weekly'], ['M', 'Monthly'], ['Y', 'Yearly'], ['P', 'Period'], ['T', 'Trend']].filter(([k]) => ui.st !== 'budget' || 'MY'.includes(k)).map(([v, l]) => ({ v, l, on: ui.per === v }))); if (!v) return;
    if (v === 'P') { if (!await askDates()) return; } else ui.at = v === 'W' ? C.today() : ui.at?.length === 7 ? ui.at : thisYm(); if (v === 'T') ui.st = 'stats'; ui.per = v; drawMain();
  },
  async perDates() { if (await askDates()) drawMain(); },
  goMon(v) { ui.ym = v; ui.tab = 'trans'; ui.sub = 'daily'; drawMain(); }, openMon(v) { ui.open.has(v) ? ui.open.delete(v) : ui.open.add(v); drawMain(); },
  goWeek: v => P.list(`${dm(v)} to ${dm(C.addDays(v, 6))}`, () => C.soFar(S, v, C.addDays(v, 6))),
  day: v => P.day(v), add: () => openEntry({ date: ui.ym === thisYm() ? C.today() : range(ui.ym).from }), addOn: v => ui.sel || openEntry({ date: v }),
  tx(v) { if (ui.sel && !U.stack.length) { ui.sel.has(v) ? ui.sel.delete(v) : ui.sel.add(v); if (!ui.sel.size) ui.sel = null; drawMain(); } else openTxMenu(v); },
  selOff() { ui.sel = null; drawMain(); },
  async selDel() { const ids = C.withDeposit(S, [...ui.sel]); ui.sel = null; await St.remove(...ids); U.toast(ids.length > 1 ? `Deleted ${ids.length} entries` : 'Deleted', () => St.write(ids.map(id => ({ id, x: 0 })))); },
  async selCopy() { const f = await U.form('Copy to another date', [{ n: 'd', l: 'Date', t: 'date', v: C.today() }], 'Copy', { check: v => C.validDate(v.d) ? '' : 'Choose a date.' }); if (!f) return; const ids = [...ui.sel]; ui.sel = null; await St.write(ids.map((id, i) => { const { id: _, rep, inst, ...x } = C.get(S, id); return { id: St.uid('t'), t: 'tx', d: { ...x, date: f.d, c: Date.now() + i } }; })); U.toast('Copied'); },
  go: v => P[v](), acc: v => P.account(v), collect: v => collect(v), dep: v => P.deposit(v), depBack: v => P.depBack(v), newAcc: () => P.accForm(), memo: v => P.memo(v), search: () => P.search(), filter: () => P.filter(), bookmarks: () => P.bookmarks(), worth: () => P.worth(),
  catStat: v => P.catStat(v, ui.per === 'T' ? 'M' : ui.per, ui.at, ui.k), noteTx(v) { const p = periodOf(), k = ui.k; P.list(v, () => C.soFar(S, p.from, p.to).filter(x => (x.note || 'No note') === v && C.flows(S, x).some(f => f.k === k))); },
  excel: () => { const r = range(ui.ym); P.excel(r.from, r.to, ui.ym); },
});
async function askDates() { const f = await U.form('Period', [{ n: 'a', l: 'From', t: 'date', v: ui.from || range(thisYm()).from }, { n: 'b', l: 'To', t: 'date', v: ui.to || C.today() }], 'Show', { check: v => !C.validDate(v.a) || !C.validDate(v.b) ? 'Choose both dates.' : v.a > v.b ? 'The start date must be before the end date.' : '' }); if (f) { ui.from = f.a; ui.to = f.b; } return f; }

const OPENS = new Set(['tab', 'add', 'addOn', 'tx', 'go', 'acc', 'newAcc', 'memo', 'search', 'filter', 'bookmarks', 'worth', 'catStat', 'noteTx', 'goWeek', 'day']);
document.addEventListener('click', async e => {
  if (held) { held = false; e.preventDefault(); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || !b.dataset.a || $('#over').contains(b)) return;
  const page = U.stack.find(p => p.el.contains(b)); if (!page && U.stack.length && OPENS.has(b.dataset.a) && !await U.clear()) return; const f = page?.acts?.[b.dataset.a] || U.acts[b.dataset.a];
  try { await f?.(b.dataset.v, b, e); } catch (x) { console.error(x); note(x); U.toast(x.message || 'Something went wrong.'); }
});
// Hold an entry to select several
let held = false, ht; const stopHold = () => clearTimeout(ht);
$('#main').addEventListener('pointerdown', e => { held = false; const b = e.target.closest('.tx'); stopHold(); if (b && ui.tab === 'trans' && ui.sub === 'daily' && !ui.sel) ht = setTimeout(() => { held = true; ui.sel = new Set([b.dataset.v]); navigator.vibrate?.(10); drawMain(); setTimeout(() => held = false, 700); }, 480); });
['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(n => $('#main').addEventListener(n, e => { if (n !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) stopHold(); }, true));
document.addEventListener('contextmenu', e => { if (e.target.closest('.tx')) e.preventDefault(); });
// Swipe left or right
let sx, sy; $('#main').addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
$('#main').addEventListener('touchend', e => { if (sx == null || ui.sel) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, from = sx; sx = null; if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy) || from < 24) return; stopHold(); const n = dx < 0 ? 1 : -1; if (ui.tab === 'trans') { if (set().swipe === 'tab') { const l = ['daily', 'cal', 'month', 'sum', 'memo'], i = l.indexOf(ui.sub) + n; if (l[i]) U.acts.sub(l[i]); } else shift(n); } else if (ui.tab === 'stats' && ui.per !== 'P') stShift(n); }, { passive: true });
// No zooming
['gesturestart', 'gesturechange', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || U.isOver() || !$('#lock').hidden || !$('#auth').hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase(), docked = wide.matches && !U.stack.some(p => p.guard), f = U.stack.length && !docked ? null : k === 'n' ? () => U.acts.add() : k === '/' ? () => P.search() : '1234'.includes(k) && k ? () => U.acts.tab(TABS[k - 1][0]) : (k === 'arrowleft' || k === 'arrowright') && !U.stack.length ? () => { const n = k === 'arrowleft' ? -1 : 1; ui.tab === 'trans' ? shift(n) : ui.tab === 'stats' && ui.per !== 'P' && stShift(n); } : null;
  if (f) { e.preventDefault(); U.clear().then(ok => ok && f()); }
});
wide.addEventListener('change', () => { if (!$('#app').hidden) drawMain(); });

export function theme() { const t = set().theme, l = t === 'light' || (t === 'auto' && matchMedia('(prefers-color-scheme:light)').matches), r = document.documentElement; r.dataset.theme = l ? 'light' : 'dark'; r.style.setProperty('--in', set().colors === 'in' ? 'var(--red)' : 'var(--blue)'); r.style.setProperty('--ex', set().colors === 'in' ? 'var(--blue)' : 'var(--red)'); $('meta[name=theme-color]').content = l ? '#ffffff' : '#26282e';
  // Lets the grey reach behind the clock. iOS reads this when the icon is added to the Home Screen
  $('meta[name=apple-mobile-web-app-status-bar-style]').content = l ? 'default' : 'black-translucent'; }
matchMedia('(prefers-color-scheme:light)').addEventListener('change', theme);

/* ---------- start ---------- */
let asked = false; // when the server says this device is logged out, ask once, and never in the middle of an entry
async function askLogin() { if (asked || !St.user()?.out || U.stack.length || U.isOver() || !$('#lock').hidden) return; asked = true; await gate('out', { email: St.user().email, login: St.user().email }); if (!St.user()?.out) location.reload(); }
async function start() {
  history.replaceState({ n: 0 }, '', location.pathname + location.search); theme();
  if (!St.user()) await gate();
  try { await St.open(); } catch (x) { x.open = 1; throw x; } theme(); ui.ym = ui.at = thisYm(); ui.sub = set().start;
  St.onChange(w => { if (w === 'write' || w === 'remote') { theme(); refresh(); } else if (ui.tab === 'more' && !U.stack.length) drawMain(); else U.stack.forEach(p => p.live && p.draw()); if (w === 'remote') St.runDue(); if (w === 'out') setTimeout(askLogin, 300); });
  await St.runDue().catch(x => { console.error(x); note(x); }); drawMain(); $('#app').hidden = false; await lockStart();
  if (St.syncOn() && !St.user().out && !dev.get('seq', 0)) { $('#main').classList.add('load'); await St.syncNow(); $('#main').classList.remove('load'); } else St.syncSoon(100);
  const q = new URLSearchParams(location.search);
  if (q.has('add')) { history.replaceState({ n: 0 }, '', '/'); openEntry({ k: { income: 'in', transfer: 'tr' }[q.get('add')] || 'ex', a: C.parseAmt(q.get('amount')) || 0, note: (q.get('note') || '').slice(0, 200) }); }
  else if (needsSetup() && !(St.syncOn() && St.sync.state === 'error')) { dev.set('ver', VERSION); dev.set('news', VERSION); drawMain(); if (await U.sheet('Welcome to Money Desk', [{ l: 'Set up my accounts', v: 1 }, { l: 'I will do it later', v: 2 }], 'Four short questions about your bank, card, cash and lending.') === 1) await firstSetup(); else await St.setPref({ setup: 1 }); }
  else { await askLogin(); if (!U.stack.length) await newsPopup(); comingUp(); }
  let day = C.today();
  const wake = async () => { if (document.visibilityState !== 'visible') return; if (day !== C.today()) { if (ui.ym === C.monthOf(day, set().monthStart)) ui.ym = thisYm(); day = C.today(); drawMain(); } await St.runDue(); St.syncSoon(100); askLogin(); update(); };
  document.addEventListener('visibilitychange', async () => { await wake(); comingUp(); }); addEventListener('online', () => St.syncSoon(100)); setInterval(wake, 60000);
}
function worker() { if ('serviceWorker' in navigator) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; swap(); } }); navigator.serviceWorker.register('/sw.js').catch(() => {}); } }
// A new version is downloaded in the background and starts when no screen is open
let fresh = false, lastCheck = Date.now(); const swap = () => { if (fresh && !U.stack.length && !U.isOver() && $('#lock').hidden && $('#auth').hidden) location.reload(); };
async function update() { swap(); if (Date.now() - lastCheck < 6e5) return; lastCheck = Date.now(); (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {}); }
worker(); start().catch(e => { console.error(e); note(e); document.body.innerHTML = `<div class="empty"><p>${e?.open ? 'Money Desk could not open its storage. Close other Money Desk windows, turn off Private Browsing, and open the app again.' : 'Money Desk could not start. Your entries are safe on this device. Open the app again.'}</p><button class="btn">Try again</button></div>`; document.querySelector('button').onclick = () => location.reload(); });
