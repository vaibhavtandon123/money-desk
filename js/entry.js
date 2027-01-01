// Add and edit screen for income, expenses and transfers.
import * as C from './core.js'; import * as St from './store.js'; import * as U from './ui.js';
import { catIcon } from './icons.js';
import { set, money, accName, accs, dLabel } from './app.js'; import { expenseWrites } from './dep.js';
const { S } = St, { $, esc, ico, ib } = U;
// petrol -> Petrol. A first word with its own capitals, such as iPhone, stays as it is
const capital = s => /^\p{Ll}+(?=\s|$)/u.test(s) ? s[0].toUpperCase() + s.slice(1) : s;
const exprOf = a => a ? String(a / 100) : '';

export function openEntry(init = {}, opt = {}) {
  const last = St.dev.get('last', {}), isNew = !init.id, pick = id => id && C.get(S, id) ? id : '';
  const f = { k: 'ex', date: C.today(), time: set().timeInput && isNew ? C.nowTime() : '', note: '', desc: '', tags: [], photos: [], rep: null, n: 0, ...structuredClone(init) };
  f.acc ||= pick(last[f.k + 'a']); f.expr = f.fa ? exprOf(f.fa) : exprOf(f.a); f.feeE = exprOf(f.fee); f.cur = f.fc || '';
  const dep0 = C.depOf(S, init.id), used0 = dep0 ? C.deposits(S).find(x => x.id === dep0.id) : null; if (dep0) f.expr = exprOf(f.a + dep0.a); f.rfE = exprOf(dep0?.a || f.rf); delete f.rf;
  const rf = () => f.k === 'ex' ? Math.abs(C.calc(f.rfE) || 0) : 0, canRf = () => f.k === 'ex' && !f.cur && !f.rep && !(f.n > 1) && !f.inst && !opt.book && !opt.repId;
  if (f.tplRep) f.rep = f.tplRep;
  let on = '', drawer = '', dirty = false, saving = false, autoCat = false, full = !set().simple || !!(f.desc || f.photos.length || f.tags.length || f.client || f.wk !== undefined || f.fee || f.rfE || f.rep || f.fa || opt.repId);
  const kindTitle = () => ({ in: 'Income', ex: 'Expense', tr: 'Transfer' })[f.k], order = () => f.k === 'tr' ? ['amt', 'acc', 'to', 'note'] : set().order === 'amount' ? ['amt', 'cat', 'acc', 'note'] : ['acc', 'cat', 'amt', 'note'];
  const filled = n => n === 'amt' ? f.expr : n === 'note' ? 0 : f[n];
  const rate = () => f.cur ? (C.live(S, 'cur').find(c => c.code === f.cur)?.rate || f.fr || 1) : 1;
  const amt = () => { const v = C.calc(f.expr); return v == null ? null : Math.round(v * rate()); };
  const field = (n, l, val, extra = '', pic = '') => `<div class="ef"><span class="l">${l}</span><button class="f ${on === n ? 'on' : ''}" data-a="fld" data-v="${n}" aria-label="${l}: ${esc(val || 'not set')}"><span class="el grow ${n === 'amt' ? 'num' : ''}">${pic}${esc(val)}</span></button>${extra}</div>`;
  const amtText = () => { if (!f.expr) return ''; const c = f.cur ? C.live(S, 'cur').find(x => x.code === f.cur) : null, plain = /^\d*\.?\d*$/.test(f.expr), t = plain ? f.expr.replace(/^\d+/, d => Number(d).toLocaleString(set().currency === 'INR' ? 'en-IN' : 'en-US')) : f.expr; return c ? `${c.symbol || c.code} ${t}  =  ${money(amt() || 0)}` : `${set().symbol} ${t}`; };
  const catName = () => { if (!f.cat) return ''; const c = C.catInfo(S, f.cat), p = c.par && C.get(S, c.par); return `${p ? p.name + ' / ' : ''}${c.name}`; }, catIc = () => { if (!f.cat) return ''; const c = C.catInfo(S, f.cat), p = c.par && C.get(S, c.par); return catIcon(c.icon || !p ? c : p); };
  const repText = () => f.rep ? C.FREQ[f.rep.freq] : f.n > 1 ? `${f.n} installments` : '';

  const page = U.push({
    keep: true, title: () => isNew ? kindTitle() : 'Edit',
    guard: () => dirty && !saving && (isNew ? !!(f.expr || f.note || f.desc || f.photos.length) : true),
    right: () => opt.book || opt.repId ? '' : (full ? ib('star', 'book', 'Save as bookmark') : '') + (isNew ? '' : ib('copy', 'dup', 'Copy') + ib('trash', 'del', 'Delete')),
    body() {
      const wk = f.wk ?? !!(f.cat && C.get(S, f.cat)?.wk), person = f.k === 'tr' && [f.acc, f.to].some(a => a && C.kindOf(S, a) === 'person');
      return `<div class="kinds">${[['in', 'Income'], ['ex', 'Expense'], ['tr', 'Transfer']].map(([k, l]) => `<button class="k${k}" data-a="kind" data-v="${k}" aria-pressed="${f.k === k}">${l}</button>`).join('')}</div>
      ${opt.book || opt.repId ? '' : `<div class="ef"><span class="l">Date</span><div class="f"><span class="dt">${dLabel(f.date)}<input type="date" data-i="date" value="${f.date}" aria-label="Date"></span>${set().timeInput ? `<span class="dt mut">${f.time || '--:--'}<input type="time" data-i="time" value="${f.time}" aria-label="Time"></span>` : ''}<span class="grow"></span>${(isNew || f.tplRep) && full ? `<button class="chip" style="margin:0" data-a="rep" aria-label="Repeat or installments">${ico('repeat')}${esc(repText())}</button>` : f.inst ? `<span class="mut sm">${f.inst.i} of ${f.inst.n}</span>` : ''}</div></div>`}
      ${field('amt', 'Amount', amtText(), f.k === 'tr' && full ? `<button class="chip" style="margin:0" data-a="fld" data-v="fee">${f.feeE ? 'Fee ' + esc(f.feeE) : 'Fee'}</button>` : '')}
      ${rf() && amt() != null ? `<p class="sm ${rf() > amt() ? 'ex' : 'mut'}" style="padding:6px 16px 2px;margin:0">${rf() > amt() ? 'The refundable part is more than the amount.' : `${esc(money(amt() - rf()))} is spending. ${esc(money(rf()))} comes back to you.`}</p>` : ''}
      ${f.k === 'tr' ? field('acc', 'From', f.acc && accName(f.acc), ib('repeat', 'swap', 'Swap accounts')) + field('to', 'To', f.to && accName(f.to)) : field('cat', 'Category', catName(), '', catIc()) + field('acc', 'Account', f.acc && accName(f.acc))}
      <div class="ef"><span class="l">Note</span><div class="f"><input data-i="note" value="${esc(f.note)}" maxlength="200" aria-label="Note" autocomplete="off" enterkeyhint="done"></div></div><div class="sugs" id="sugs"></div>
      ${person ? `<p class="mut sm" style="padding:4px 16px;margin:0">Lending is a transfer, so it does not count as income or spending.</p>` : ''}
      ${full ? `<div style="height:8px;background:var(--bg);margin-top:12px"></div>
      <div class="ef" style="align-items:flex-start;padding-top:8px"><textarea data-i="desc" rows="2" placeholder="Description" aria-label="Description" maxlength="4000">${esc(f.desc)}</textarea>${opt.book || opt.repId ? '' : ib('cam', 'photo', 'Add photo')}</div>
      ${f.photos.length ? `<div style="display:flex;gap:10px;padding:8px 16px;flex-wrap:wrap">${f.photos.map(p => `<button data-a="seePhoto" data-v="${p}" aria-label="Open photo"><img class="ph-img" data-ph="${p}" alt="Receipt"></button>`).join('')}</div>` : ''}
      <div style="padding:10px 16px 0">${f.k === 'tr' ? '' : `<button class="chip" data-a="work" aria-pressed="${wk}">${ico('brief')}Work</button>${wk ? `<button class="chip" data-a="client">${f.client ? esc(f.client) : 'Client'}</button>` : ''}`}${f.tags.map(t => C.get(S, t)).filter(Boolean).map(t => `<button class="chip" data-a="tag" aria-pressed="true">#${esc(t.name)}</button>`).join('')}<button class="chip" data-a="tag">${ico('tag')}Tag</button>${canRf() || rf() ? `<button class="chip" data-a="fld" data-v="rf" aria-pressed="${!!rf()}">${ico('coin')}Refundable</button>` : ''}</div>` : `<button class="mut md" data-a="full">${ico('down')}More details</button>`}`;
    },
    foot() {
      const b = `<div class="btns"><button class="btn" data-a="save">Save</button>${isNew && !opt.book && !opt.repId ? '<button class="btn o" style="width:46%" data-a="more">Continue</button>' : ''}</div>`;
      return drawer ? panel() : b;
    },
    after(el) {
      el.querySelectorAll('[data-ph]').forEach(async i => { const d = await St.getPhoto(i.dataset.ph); d ? i.src = d : i.alt = 'Photo is on another device'; });
      el.querySelectorAll('[data-i]').forEach(i => i.addEventListener(i.dataset.i === 'date' || i.dataset.i === 'time' ? 'change' : 'input', () => { const n = i.dataset.i; if (n === 'date' && !C.validDate(i.value)) return; f[n] = i.value; dirty = true; if (n === 'date' || n === 'time') page.draw(); if (n === 'note') { sugs(); learn(); } }));
      const nt = $('[data-i=note]', el); nt.addEventListener('focus', () => { if (drawer) { on = drawer = ''; const v = nt.selectionStart; page.draw(); const x = $('[data-i=note]', el); x.focus(); x.setSelectionRange(v, v); } sugs(); }); nt.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nt.blur(); if (matchMedia('(hover:hover)').matches) page.acts.save(); } });
      $('textarea', el)?.addEventListener('focus', () => { if (drawer) { on = drawer = ''; page.draw(); $('textarea', el).focus(); } });
      const o = $('.f.on', el); o?.scrollIntoView({ block: 'nearest' });
    },
    acts: {
      kind(v) { if (f.k === v) return; f.k = v; f.cat = ''; delete f.wk; if (isNew) f.acc = pick(last[v + 'a']) || f.acc; dirty = true; go(['cat', 'to', 'rf', 'fee'].includes(drawer) ? '' : on); },
      full() { full = true; page.draw(); }, fld(v) { go(v); }, close() { go(''); },
      key(v) { const n = on === 'fee' ? 'feeE' : on === 'rf' ? 'rfE' : 'expr'; key(n, v); },
      setCat(v) { autoCat = false; const c = C.get(S, v), kids = set().subcat && C.live(S, 'cat').some(x => x.par === v); f.cat = v; if (c && f.wk === undefined && !c.wk) delete f.client; dirty = true; if (kids && !c.par) { open = v; page.draw(); } else next('cat'); },
      catUp() { open = ''; page.draw(); },
      setAcc(v) { f[drawer] = v; dirty = true; next(drawer); }, swap() { [f.acc, f.to] = [f.to, f.acc]; dirty = true; page.draw(); },
      sug(v) { const x = C.get(S, v); if (!x) return; f.note = x.note; if (!f.cat && f.k === x.k) f.cat = pick(x.cat) || f.cat; if (!f.expr && x.a) f.expr = exprOf(x.fa || x.a); dirty = true; page.draw(); },
      work() { f.wk = !(f.wk ?? !!C.get(S, f.cat)?.wk); if (!f.wk) f.client = ''; dirty = true; page.draw(); },
      async client() { const names = [...new Set(C.live(S, 'tx').map(x => x.client).filter(Boolean))].sort(); let v = names.length ? await U.sheet('Client', [...names.map(n => ({ l: n, v: n, on: n === f.client })), { l: 'New client', v: '+' }, ...(f.client ? [{ l: 'No client', v: '-' }] : [])]) : '+'; if (v === '+') v = (await U.form('New client', [{ n: 'c', l: 'Name', max: 60, cap: 'words' }], 'Add', { check: x => x.c.trim() ? '' : 'Enter a name.' }))?.c.trim(); if (v) { f.client = v === '-' ? '' : v; dirty = true; page.draw(); } },
      async tag() {
        const all = C.live(S, 'tag'), v = all.length ? await U.sheet('Tags', [...all.map(t => ({ l: '#' + t.name, v: t.id, on: f.tags.includes(t.id) })), { l: 'New tag', v: '+' }]) : '+'; if (!v) return; let id = v;
        if (v === '+') { const r = await U.form('New tag', [{ n: 't', l: 'Name', max: 40, cap: 'off' }], 'Add', { check: x => x.t.replace(/#/g, '').trim() ? '' : 'Enter a name.' }); if (!r) return; id = await St.save('tag', { name: r.t.replace(/#/g, '').trim() }); }
        f.tags = f.tags.includes(id) ? f.tags.filter(t => t !== id) : [...f.tags, id]; dirty = true; page.draw();
      },
      async photo() { const file = await U.pickFile('image/*'); if (!file) return; f.photos.push(await St.putPhoto(await shrink(file))); dirty = true; page.draw(); },
      async seePhoto(v) { const d = await St.getPhoto(v); if (!d) return U.toast('This photo is still on your other device.'); U.push({ keep: true, title: 'Photo', right: () => ib('trash', 'rm', 'Remove photo'), body: () => `<img src="${d}" alt="Receipt" style="width:100%;display:block">`, acts: { rm() { f.photos = f.photos.filter(p => p !== v); dirty = true; U.back(); page.draw(); } } }); },
      async rep() {
        if (rf()) return U.toast('An entry with a refundable part cannot repeat.');
        const v = await U.sheet('Repeat', [{ l: 'Does not repeat', v: '-', on: !f.rep && !f.n }, ...Object.entries(C.FREQ).map(([v, l]) => ({ v, l, on: f.rep?.freq === v })), ...(f.k === 'ex' ? [{ l: 'Installments', v: '#', on: f.n > 1 }] : [])]); if (!v) return; dirty = true;
        if (v === '-') { f.rep = null; f.n = 0; } else if (v === '#') { const r = await U.form('Installments', [{ n: 'n', l: 'Months', t: 'number', v: f.n || 3 }], 'Set', { text: 'The amount is split equally over these months.', check: x => +x.n >= 2 && +x.n <= 60 && Number.isInteger(+x.n) ? '' : 'Enter a number from 2 to 60.' }); if (r) { f.n = +r.n; f.rep = null; } } else { f.rep = { freq: v }; f.n = 0; } page.draw();
      },
      save: () => save(false), more: () => save(true),
      async del() { const ids = C.withDeposit(S, [f.id]); if (!await U.confirm('Delete this entry?', ids.length > 1 ? 'Its refundable part is deleted too.' : '')) return; saving = true; U.backBy(1); await St.remove(...ids); U.toast('Deleted', () => St.write(ids.map(id => ({ id, x: 0 })))); },
      dup() { const { id, date, time, inst, rep, c, photos, ...x } = C.get(S, f.id); if (dep0) { x.a += dep0.a; x.rf = dep0.a; } page.leave = true; U.back(); setTimeout(() => openEntry(x), 60); },
      async book() { const d = clean(); if (!d.a && !d.cat && !d.note) return U.toast('Fill in something to bookmark first.'); const { date, time, photos, inst, rep, c, ...t } = d; await St.save('bmk', { ...t, o: Date.now() }); U.toast('Bookmark saved'); },
      async cur() { if (rf()) return U.toast('Refundable works only in your main currency.'); const cs = C.live(S, 'cur'); if (!cs.length) return U.info('Other currencies', 'Add a currency in Settings, Other currencies. You can then use it here.'); const v = await U.sheet('Currency', [{ l: set().currency, v: '-', on: !f.cur }, ...cs.map(c => ({ l: `${c.code}  (1 = ${set().symbol} ${c.rate})`, v: c.code, on: c.code === f.cur }))]); if (v) { f.cur = v === '-' ? '' : v; dirty = true; page.draw(); } },
    },
  });
  let open = '';
  function go(n) { on = n; open = ''; if (n === 'note') { drawer = ''; page.draw(); if (matchMedia('(hover:hover)').matches) $('[data-i=note]', page.el).focus(); return; } drawer = n; document.activeElement?.blur?.(); page.draw(); }
  function next(n) { const o = order(), i = o.indexOf(n), t = o.slice(i + 1).find(x => !filled(x)); go(t === 'note' && !isNew ? '' : t || ''); }
  function key(n, v) {
    let e = f[n]; dirty = true;
    if (v === 'ok') { const r = C.calc(e); if (r == null) return U.toast('Check the amount.'); f[n] = exprOf(Math.abs(r)); return on === 'fee' ? go('') : next('amt'); }
    if (v === '=') { const r = C.calc(e); if (r != null) e = exprOf(r); } else if (v === '<') e = e.slice(0, -1); else if ('+−×÷'.includes(v)) { e = /[+−×÷]$/.test(e) ? e.slice(0, -1) + v : e ? e + v : ''; }
    else { const part = e.split(/[+−×÷]/).pop(); if (v === '.') { if (part.includes('.')) return; e += part ? '.' : '0.'; } else { if (/\.\d\d/.test(part) || (part.replace('.', '').length + v.length > 11)) return; e = part === '0' ? e.slice(0, -1) + v.replace(/^0+(?=.)/, '') : !part && /^0+$/.test(v) ? e + '0' : e + v; } }
    f[n] = e; page.draw();
  }
  function panel() {
    const ph = (t, x = '') => `<div class="ph"><span>${t}</span><span style="display:flex;align-items:center">${x}${ib('x', 'close', 'Close')}</span></div>`;
    if (drawer === 'amt' || drawer === 'fee' || drawer === 'rf') { const K = [['+', 'op'], ['−', 'op'], ['×', 'op'], ['÷', 'op'], 7, 8, 9, ['='], 4, 5, 6, ['.'], 1, 2, 3, ['<'], '00', 0, '000', ['ok', 'ok']]; return `<div class="panel">${ph(drawer === 'fee' ? 'Transfer fee' : drawer === 'rf' ? 'How much comes back?' : 'Amount', drawer === 'amt' && f.k !== 'tr' ? `<button class="chip" style="margin:0" data-a="cur">${esc(f.cur || set().currency)}</button>` : '')}<div class="keys">${K.map(k => { const [v, c = ''] = Array.isArray(k) ? k : [k]; return `<button class="${c}" data-a="key" data-v="${v}" aria-label="${v === '<' ? 'Delete' : v === 'ok' ? 'Done' : v}">${v === '<' ? `<span style="display:inline-block;vertical-align:middle">${ico('back')}</span>` : v === 'ok' ? 'Done' : v}</button>`; }).join('')}</div></div>`; }
    if (drawer === 'cat') { const cs = C.live(S, 'cat').filter(c => c.k === f.k && (open ? c.par === open : !c.par)), o = open && C.get(S, open); return `<div class="panel">${ph(o ? esc(o.name) : 'Category', (o ? ib('left', 'catUp', 'All categories') : '') + ib('edit', 'go', 'Edit categories', f.k === 'in' ? 'catsIn' : 'catsEx'))}<div class="grid">${o ? `<button class="${f.cat === open ? 'on' : ''}" data-a="catOnly" data-v="${open}">${catIcon(o)}${esc(o.name)}</button>` : ''}${cs.map(c => `<button class="${f.cat === c.id ? 'on' : ''}" data-a="setCat" data-v="${c.id}">${c.icon || !o ? catIcon(c) : ''}<span>${esc(c.name)}${!open && set().subcat && C.live(S, 'cat').some(x => x.par === c.id) ? ' ›' : ''}</span></button>`).join('')}</div></div>`; }
    const list = accs((a, g) => !a.hidden && (f.k === 'tr' ? !(g.kind === 'debit' && a.link) : g.kind !== 'person' || f.acc === a.id)); let g0 = '';
    return `<div class="panel">${ph(f.k === 'tr' ? (drawer === 'to' ? 'To' : 'From') : 'Account', ib('plus', 'newAcc', 'Add account'))}<div class="grid">${list.map(a => { const h = a.grp !== g0 ? `<div class="gh">${esc(C.get(S, g0 = a.grp)?.name)}</div>` : ''; return `${h}<button class="${f[drawer] === a.id ? 'on' : ''}" data-a="setAcc" data-v="${a.id}">${esc(a.name)}</button>`; }).join('')}</div></div>`;
  }
  page.acts.catOnly = v => { autoCat = false; f.cat = v; dirty = true; next('cat'); };
  page.closed = () => off(); const off = subscribe(() => { if (U.stack.includes(page) && !(page.el.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) page.draw(); });
  // Fills the category from what was chosen for this note before, until the person picks one
  function learn() { if (f.k === 'tr' || (f.cat && !autoCat)) return; const g = C.guessCat(S, f.note, f.k); if (g === f.cat) return; f.cat = g; autoCat = !!g; const e = $('[data-v=cat] .el', page.el); if (e) e.innerHTML = catIc() + esc(catName()); }
  function sugs() { const b = $('#sugs', page.el), q = f.note.trim().toLowerCase(); if (!set().autocomplete || !q) { b.innerHTML = ''; return; } const seen = new Set(), out = []; for (const x of C.live(S, 'tx')) { const n = x.note?.trim(), l = n?.toLowerCase(); if (!n || x.k !== f.k || l === q || seen.has(l) || !l.includes(q)) continue; seen.add(l); out.push(x); if (out.length > 5) break; } b.innerHTML = out.map(x => `<button class="chip" data-a="sug" data-v="${x.id}">${esc(x.note)}</button>`).join(''); }
  function clean() {
    const d = { k: f.k, date: f.date, a: Math.abs(amt() || 0), acc: f.acc, note: capital(f.note.trim()), c: f.c || Date.now() }; const opt1 = { time: f.time, desc: f.desc.trim(), client: f.client }; for (const k in opt1) if (opt1[k]) d[k] = opt1[k];
    if (f.tags.length) d.tags = f.tags; if (f.photos.length) d.photos = f.photos; if (f.inst) d.inst = f.inst; if (f.pay) d.pay = f.pay; if (f.pay && f.payA) d.payA = f.payA; if (f.src) d.src = f.src; if (f.rep && typeof f.rep === 'string') d.rep = f.rep;
    if (f.k === 'tr') { d.to = f.to; const fee = C.calc(f.feeE); if (fee) d.fee = Math.abs(fee); delete d.client; } else { d.cat = f.cat; if (f.wk !== undefined) d.wk = f.wk; }
    if (f.cur) { d.fc = f.cur; d.fa = Math.abs(C.calc(f.expr) || 0); d.fr = rate(); } return d;
  }
  async function save(again) {
    if (saving) return; if (!f.cat && f.note) learn(); const d = clean(), bad = m => U.toast(m);
    if (amt() == null) return go('amt'), bad('Check the amount.');
    if (!opt.book) {
      if (!d.a) return go('amt'), bad('Enter an amount.'); if (d.a > 1e13) return bad('This amount is too large.');
      if (d.k !== 'tr' && !d.cat && !(rf() && rf() === d.a)) return go('cat'), bad('Choose a category.'); if (!d.acc) return go('acc'), bad(d.k === 'tr' ? 'Choose the account the money leaves.' : 'Choose an account.');
      if (d.k === 'tr') { if (!d.to) return go('to'), bad('Choose where the money goes.'); if (C.realAcc(S, d.acc) === C.realAcc(S, d.to)) return go('to'), bad('Choose two different accounts.'); }
    }
    const r = opt.book || opt.repId ? 0 : rf(); if (C.calc(f.rfE) == null) return go('rf'), bad('Check the refundable amount.'); if (r > d.a) return go('rf'), bad('The refundable part is more than the amount.');
    if (used0 && r < used0.back + used0.lost) return bad(`${money(used0.back + used0.lost)} of the refundable part is already recorded.`);
    saving = true;
    try {
      if (opt.book) await St.write([{ id: opt.book, t: 'bmk', d: { ...d, o: init.o ?? Date.now() } }]);
      else if (opt.repId) { const { date, c, ...tpl } = d; await St.patch(opt.repId, { tpl }); }
      else {
        St.dev.set('last', { ...St.dev.get('last', {}), [d.k + 'a']: d.acc });
        if (isNew && f.rep) { const { date, c, ...tpl } = d; await St.save('rep', { start: date, freq: f.rep.freq, tpl }); await St.runDue(); if (date > C.today()) U.toast(`Will be added on ${dLabel(date)}`); }
        else if (isNew && f.n > 1) { const g = St.uid('g'); await St.write(C.splitInstallments(d.a, f.n).map((a, i) => ({ id: St.uid('t') + i, t: 'tx', d: { ...d, a, date: C.addMonths(d.date, i), inst: { i: i + 1, n: f.n, g, sum: d.a } } }))); }
        else if (r || dep0) await St.write(expenseWrites(d, f.id || St.uid('t'), r));
        else await St.save('tx', d, f.id || St.uid('t'));
      }
    } catch (x) { saving = false; throw x; }
    const done = d.date > C.today() ? `Saved. It shows on ${dLabel(d.date).slice(5, -5)}` : 'Saved';
    if (again) { Object.assign(f, { expr: '', feeE: '', rfE: '', note: '', desc: '', cat: '', tags: [], photos: [], rep: null, n: 0, client: '', c: 0 }); delete f.wk; saving = dirty = autoCat = false; go(order()[0]); U.toast(done); }
    else { U.back(); if (!(isNew && f.rep && d.date > C.today())) U.toast(done); }
  }
  const kd = e => { if (U.stack[U.stack.length - 1] !== page || U.isOver() || !['amt', 'fee', 'rf'].includes(drawer) || /INPUT|TEXTAREA/.test(document.activeElement.tagName) || e.metaKey || e.ctrlKey) return; const k = { Enter: 'ok', Backspace: '<', '*': '×', '/': '÷', '-': '−', ',': '.' }[e.key] || e.key; if (/^([0-9.+−×÷=<]|ok)$/.test(k)) { e.preventDefault(); page.acts.key(k); } };
  addEventListener('keydown', kd); const c0 = page.closed; page.closed = () => { c0(); removeEventListener('keydown', kd); };
  if (isNew || opt.start) { const s = order().find(x => !filled(x)); go(opt.start || (s === 'note' ? '' : s)); }
  return page;
}
const subscribers = new Set(); St.onChange(w => { if (w !== 'sync') subscribers.forEach(f => f()); });
const subscribe = f => { subscribers.add(f); return () => subscribers.delete(f); };

export async function openTxMenu(id) {
  const x = C.get(S, id); if (!x) return;
  if (x.k === 'adj') { const v = await U.form('Balance change', [{ n: 'date', l: 'Date', t: 'date', v: x.date }, { n: 'a', l: 'Amount', t: 'money', v: x.a / 100 }], 'Save', { extra: 'Delete', text: accName(x.acc), check: v => C.validDate(v.date) ? '' : 'Choose a date.' }); if (!v) return; if (v._extra) { await St.remove(id); return U.toast('Deleted', () => St.write([{ id, x: 0 }])); } return St.patch(id, { date: v.date, a: C.parseAmt(v.a) }); }
  if (x.dep) return U.acts.dep(id); if (x.dpf) return U.acts.depBack(id);
  openEntry(x);
}
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try { const i = new Image(); i.src = url; await i.decode(); const s = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .72); }
  catch { throw new Error('This photo could not be opened.'); } finally { URL.revokeObjectURL(url); }
}
