// Recently deleted: everything deleted in the last 30 days can come back from here
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { money, dLabel, accName, catLabel } from './app.js'; import { cico, catIcon } from './icons.js'; import { P } from './pages.js';
const { S } = St, { esc, ico, push, toast } = U, day = d => dLabel(d).slice(5);
const KIND = { rep: 'Repeat', bill: 'Bill', bmk: 'Bookmark', memo: 'Note', tag: 'Tag', cat: 'Category', cur: 'Currency' }, ICON = { rep: 'repeat', bill: 'cal', bmk: 'star', memo: 'edit', tag: 'tag', cur: 'coin' };

function about({ r, parts }) {
  const d = r.d, more = parts.length ? `with ${parts.length} more` : '';
  if (r.t === 'tx') {
    const tr = d.k === 'tr', c = tr || d.k === 'adj' ? null : catLabel(d), where = tr ? `${accName(d.acc)} → ${accName(d.to)}` : accName(d.acc);
    return [tr ? cico('arrow-left-right') : c ? c.icon : cico('scale'), d.note || (c ? c.name : tr ? 'Transfer' : 'Balance'), [money(d.a), d.note ? where : '', day(d.date), more]];
  }
  const b = d.tpl || d, name = r.t === 'rep' ? b.note || 'Repeat' : r.t === 'bmk' ? d.note || 'Bookmark' : r.t === 'memo' ? d.title || d.text || 'Note' : d.name || d.code || KIND[r.t];
  return [r.t === 'cat' ? catIcon(d) : ico(ICON[r.t]), name, [r.t === 'rep' && d.sub ? 'Subscription' : KIND[r.t], b.a ? money(b.a) : '', more]];
}
P.trash = () => push({ title: 'Recently deleted', body: () => {
  const l = C.trash(S), bad = C.unread(S);
  return `<p class="mut" style="padding:16px;margin:0">What you deleted in the last 30 days. Accounts and people are in Accounts, Deleted accounts.</p>${bad ? `<p class="ex" style="padding:0 16px 12px;margin:0">${bad === 1 ? '1 damaged entry is' : `${bad} damaged entries are`} left out of your lists and totals.</p>` : ''}${l.map(x => { const [pic, name, sub] = about(x); return `<div class="row del1"><span class="pic">${pic}</span><span class="grow" style="min-width:0"><span class="el" style="display:block">${esc(name)}</span><span class="sm mut el" style="display:block">${esc(sub.filter(Boolean).join(' · '))}</span><span class="sm mut el" style="display:block">Deleted ${esc(day(C.dayOf(x.r.u)))}</span></span><button class="chip" style="margin:0" data-a="back1" data-v="${esc(x.r.id)}">Bring back</button></div>`; }).join('') || U.empty('Nothing was deleted in the last 30 days', 'trash')}`;
}, acts: { async back1(id) { const x = C.trash(S).find(x => x.r.id === id); if (!x) return; await St.write(C.untrash(S, x)); toast('Restored'); } } });
