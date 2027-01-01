// Free to spend: the money in cash and bank accounts, less everything already spent on cards and everything you owe people
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { money, M, accName } from './app.js'; import { P } from './pages.js';
const { S } = St, { esc, ico, push } = U;

const what = f => f.bills && f.owed ? 'card bills and people' : f.owed ? 'people you owe' : 'card bills';
export function freeRow() {
  const f = C.freeMoney(S); if (!f.kept) return '';
  return `<button class="row free" data-a="go" data-v="free"><span class="grow"><b>Free to spend</b><span class="sm mut" style="display:block">${esc(money(f.kept))} kept for ${what(f)}</span></span><b>${M(f.free, f.free < 0 ? 'ex' : '')}</b>${ico('right')}</button>`;
}
export const freeSide = () => { const f = C.freeMoney(S); return f.kept ? `<div class="kv" style="border-top:1px solid var(--ln);margin-top:6px;padding-top:12px">Kept for ${what(f)}<b>${M(f.kept)}</b></div><div class="kv">Free to spend<b>${M(f.free, f.free < 0 ? 'ex' : '')}</b></div>` : ''; };
P.free = () => push({ title: 'Free to spend', body() {
  const f = C.freeMoney(S), b = C.balances(S), ids = [...new Set(f.cards.flatMap(c => c.parts.map(p => p.who)))].filter(id => id && b[id] > 0), kv = (l, v, c = '') => `<div class="kv">${esc(l)}<b>${M(v, c)}</b></div>`;
  return `<div class="card" style="margin:0">${kv('Cash and bank', f.have)}${f.bills ? kv('Kept for card bills', -f.bills) : ''}${f.owed ? kv('Kept for people you owe', -f.owed) : ''}<div class="kv" style="border-top:1px solid var(--ln);margin-top:6px;padding-top:12px">Free to spend<b>${M(f.free, f.free < 0 ? 'ex' : '')}</b></div></div>${f.cards.length ? '<div class="sec">Kept for card bills</div>' : ''}${f.cards.map(c => `<button class="row" data-a="acc" data-v="${c.id}"><span class="grow" style="min-width:0"><span class="el" style="display:block">${esc(c.name)}</span>${c.parts.map(p => `<span class="sm mut el" style="display:block">${p.who ? `For ${esc(accName(p.who))}` : 'Yours'}: ${esc(money(p.a))}</span>`).join('')}</span>${M(c.a)}</button>`).join('')}${f.people.length ? `<div class="sec">Kept for people you owe</div>${f.people.map(p => `<button class="row" data-a="acc" data-v="${p.id}"><span class="grow el">${esc(p.name)}</span>${M(p.a)}</button>`).join('')}` : ''}${ids.length ? `<div class="sec">Still to come to you</div>${ids.map(id => `<button class="row" data-a="acc" data-v="${id}"><span class="grow el">${esc(accName(id))}</span>${M(b[id], 'in')}</button>`).join('')}` : ''}<p class="mut sm" style="padding:14px 16px;margin:0">The money stays in your bank. This only shows how much of it is already needed for your cards and for people you owe.${ids.length ? ' When these people pay you, free to spend goes up.' : ''} Long term money is not counted.</p>`;
} });
