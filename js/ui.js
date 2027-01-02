// Building blocks used by every screen: icons, pages, sheets, forms, toasts.
import * as C from './core.js'; import { dLabel } from './dates.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = {
  book: 'M5 5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1-2-2zm0 14a2 2 0 0 1 2-2h12M9 7h6M9 10.500h4', stats: 'M4 20h16M7 20v-6M12 20V5M17 20v-9', wallet: 'M4 7.500A2.5 2.5 0 0 1 6.5 5H18v3M4 7.500V17a2 2 0 0 0 2 2h14V8H6.500M16 13.500h.01',
  more: 'M5 12h.01M12 12h.01M19 12h.01', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5', star: 'M12 4l2.4 5 5.4.7-4 3.8 1 5.500L12 16.3 7.2 19l1-5.5-4-3.8 5.4-.700z', filter: 'M4 5h16l-6.2 7.500V19l-3.6-2v-4.500z',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', trash: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
  copy: 'M9 9h10v11H9zM5 15V4h10', repeat: 'M5 11V9a2 2 0 0 1 2-2h11l-3-3M19 13v2a2 2 0 0 1-2 2H6l3 3', cam: 'M4 8h4l1.5-2.500h5L16 8h4v11H4zM12 10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', check: 'M5 12.500l4.5 4.500L19 7', drag: 'M5 9h14M5 15h14', back: 'M9 6h11v12H9l-6-6zM12.5 9.500l5 5M17.5 9.500l-5 5',
  people: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 19c0-3.3 2.7-5.5 6-5.500s6 2.2 6 5.500M15.5 5.500a3 3 0 0 1 0 5.500M17.5 14c2 .8 3.5 2.6 3.5 5', brief: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.1 2.100M16.3 16.300l2.1 2.100M18.4 5.600l-2.1 2.100M7.7 16.300l-2.1 2.1',
  cin: 'M12 4v11M7.5 10.500L12 15l4.5-4.500M5 20h14', cout: 'M12 15V4M7.5 8.500L12 4l4.5 4.500M5 20h14', target: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8.500a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', tag: 'M4 5v6l9 9 7-7-9-9H5zM8 8.500h.01', save: 'M12 4v10M8 10.500l4 4 4-4M4 15v5h16v-5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.500v2',
  coin: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 8.500h6M9 11h6M9.5 8.500c4 0 4 5 0 5L13.5 17', bell: 'M6 16.500h12L16.5 14v-3.500a4.5 4.5 0 0 0-9 0V14zM10.5 19.500h3', style: 'M12 4a8 8 0 0 0 0 16zM12 4a8 8 0 0 1 0 16', cloud: 'M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6-1A4.5 4.5 0 0 1 17 18z', calc: 'M6 3.500h12v17H6zM9 7h6M9 11.500h.01M12 11.500h.01M15 11.500h.01M9 15.500h.01M12 15.500h.01M15 15.500h.01',
  help: 'M9 9a3 3 0 1 1 4.5 2.600c-1 .6-1.5 1.2-1.5 2.400M12 17.500h.01', table: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14', face: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9.500v1M15 9.500v1M9 15c1.8 1.4 4.2 1.4 6 0', bill: 'M6 3.500h12V20l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.300L6 20zM9 8h6M9 12h6', leaf: 'M4 20V9l8-5 8 5v11zM9 20v-6h6v6', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', line: 'M4 17l5-6 4 3 7-8',
  eye: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', bolt: 'M13 3L5 14h6l-1 7 8-11h-6z', gift: 'M4 10h16v10H4zM4 10V7h16v3M12 7v13M12 7c-1-3-5-3-5-1 0 1 2 1 5 1zM12 7c1-3 5-3 5-1 0 1-2 1-5 1z', shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z', user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20c.5-4 3.5-6 7.5-6s7 2 7.5 6',
  cal: 'M5 6h14v14H5zM5 10.5h14M9 4v4M15 4v4M9 15l2 2 4-4', scale: 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z',
};
export const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${n === 'more' ? '<g stroke-width="3.2">' : ''}<path d="${I[n] || ''}"/>${n === 'more' ? '</g>' : ''}</svg>`;
export const ib = (n, a, label, v = '') => `<button class="ib" data-a="${a}" data-v="${esc(v)}" aria-label="${esc(label)}" title="${esc(label)}">${ico(n)}</button>`;
export const empty = (t = 'Nothing here yet', i = 'leaf', b) => `<div class="empty">${ico(i)}<div>${esc(t)}</div>${b ? `<button class="btn" data-a="${b[1]}">${ico('plus')}${esc(b[0])}</button>` : ''}</div>`;
// Shown while a list is on its way
export const skel = (n = 4) => `<div class="sk" role="status" aria-label="Loading">${'<div><i></i><i></i></div>'.repeat(n)}</div>`;

/* ---------- pages ---------- */
export const stack = [];
export const acts = {}; // actions that work on every screen
export function push(make) {
  const p = make, el = document.createElement('section'); el.className = 'page'; el.setAttribute('role', 'dialog'); p.el = el;
  p.draw = () => {
    const top = $('.scr', el)?.scrollTop || 0;
    const t = typeof p.title === 'function' ? p.title() : p.title;
    el.innerHTML = `<header><div class="bar"><button class="back" data-a="back" aria-label="Back">${ico('left')}</button><h1 class="el">${p.icon?.() || ''}${esc(t)}</h1><span class="sp"></span>${p.right?.() || ''}</div>${p.head?.() || ''}</header>${p.top?.() || ''}<div class="scr">${p.body()}</div>${p.foot ? `<div class="foot">${p.foot()}</div>` : ''}`;
    const s = $('.scr', el); if (s) s.scrollTop = top; p.after?.(el);
  };
  el.setAttribute('aria-label', typeof p.title === 'function' ? p.title() : p.title);
  stack.push(p); $('#pages').append(el); p.draw(); setTimeout(() => el.classList.add('still'), 260);
  history.pushState({ n: stack.length }, ''); return p;
}
export function back() { if (stack.length) history.back(); }
export function backBy(n) { if (n > 0) history.go(-n); }
function drop() { const p = stack.pop(); if (p) { p.el.remove(); p.closed?.(); } }
addEventListener('popstate', async e => {
  if (over.length) { over[over.length - 1](); history.pushState({ n: stack.length }, ''); return; }
  const n = e.state?.n || 0, p = stack[stack.length - 1];
  if (p?.guard && !p.leave && await guard(p)) return;
  while (stack.length > n) drop(); onShow.forEach(f => f());
});
async function guard(p) { if (!p.guard()) return false; history.pushState({ n: stack.length }, ''); if (await confirm('Discard this entry?', 'What you typed has not been saved.', 'Discard')) { p.leave = true; history.back(); } return true; }
// Closes every open page. Used on wide screens, where the list stays usable beside an open page
export async function clear() {
  if (!stack.length) return true; if (stack.some(p => p.guard?.()) && !await confirm('Discard this entry?', 'What you typed has not been saved.', 'Discard')) return false;
  stack.forEach(p => p.leave = true); await new Promise(ok => { addEventListener('popstate', () => setTimeout(ok), { once: true }); history.go(-stack.length); }); return true;
}
export const onShow = [];

/* ---------- sheets ---------- */
const over = [];
function veil(html, cancel = true) {
  const v = document.createElement('div'); v.className = 'veil'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); $('#toast').classList.remove('on'); v.innerHTML = html + (cancel ? '<button class="cancel" data-x>Cancel</button>' : '');
  const focus = document.activeElement; $('#over').append(v); let res; const p = new Promise(ok => res = ok);
  const close = val => { if (!v.isConnected) return; over.splice(over.indexOf(close), 1); v.remove(); focus?.isConnected && focus.focus?.({ preventScroll: true }); res(val); };
  over.push(close); v.addEventListener('click', e => { if (e.target === v || e.target.closest('[data-x]')) close(); }); v.close = close; v.p = p; return v;
}
addEventListener('keydown', e => { if (e.key === 'Escape') { if (over.length) over[over.length - 1](); else if (stack.length) back(); } });
export const isOver = () => over.length > 0;
export function sheet(title, opts, text = '') {
  const v = veil(`<div class="sheet"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="scr">${opts.map((o, i) => `<button class="op ${o.on ? 'on' : ''} ${o.danger ? 'dan' : ''}" data-i="${i}"><span>${esc(o.l)}</span>${o.on ? ico('check') : ''}</button>`).join('')}</div></div>`);
  v.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) v.close(opts[+b.dataset.i].v); }); return v.p;
}
export const confirm = (t, text, yes = 'Delete') => sheet(t, [{ l: yes, v: true, danger: true }], text).then(Boolean);
export const info = (t, text) => veil(`<div class="sheet"><h2>${esc(t)}</h2><p>${esc(text)}</p></div><button class="cancel" data-x>OK</button>`, false).p;
export function pop(html, onClick) { const v = veil(html, false); v.addEventListener('click', e => onClick(e, v)); return v; }
export function custom(html, onClick) { const v = veil(html); v.addEventListener('click', e => onClick(e, v)); return v; }

const dayText = v => C.validDate(v) ? dLabel(v) : 'Choose a date';
/* Form fields: {n, l, t: text|money|number|select|toggle|date|area, v, opts:[[value,label]], if: values => bool, ph} */
export function form(title, fields, ok = 'Save', { check, extra, text } = {}) {
  const val = Object.fromEntries(fields.map(f => [f.n, f.v ?? (f.t === 'toggle' ? false : '')]));
  const one = f => {
    const id = 'f_' + f.n, a = `id="${id}" data-n="${f.n}"`;
    if (f.t === 'toggle') return `<span class="grow">${esc(f.l)}</span><button type="button" class="sw" role="switch" aria-label="${esc(f.l)}" aria-checked="${!!f.v}" ${a}></button>`;
    if (f.t === 'icon') return `<label id="${id}">${esc(f.l)}</label><div class="pick" role="radiogroup" aria-labelledby="${id}">${f.opts.map(n => `<button type="button" role="radio" data-n="${f.n}" data-ic="${n}" aria-checked="${n === f.v}" aria-label="${n.replace(/-/g, ' ')}">${f.draw(n)}</button>`).join('')}</div>`;
    const c = f.t === 'date' ? `<span class="dt"><span>${dayText(f.v)}</span><input ${a} type="date" value="${esc(f.v ?? '')}"></span>` : f.t === 'select' ? `<select ${a}>${f.opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(f.v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : f.t === 'area' ? `<textarea ${a} rows="4" placeholder="${esc(f.ph || '')}">${esc(f.v)}</textarea>`
      : `<input ${a} type="${f.t === 'password' ? 'password' : 'text'}" ${f.t === 'money' || f.t === 'number' ? 'inputmode="decimal"' : ''} value="${esc(f.v ?? '')}" placeholder="${esc(f.ph || '')}" autocomplete="off" autocapitalize="${f.cap || 'sentences'}" maxlength="${f.max || 2000}">`;
    return `<label for="${id}">${esc(f.l)}</label>${c}`;
  };
  const v = veil(`<form class="sheet" novalidate><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="scr">${fields.map(f => `<div class="fld" data-f="${f.n}">${one(f)}</div>`).join('')}</div><div class="err" role="alert"></div><div class="btns">${extra ? `<button type="button" class="btn o d" data-extra>${esc(extra)}</button>` : ''}<button class="btn">${esc(ok)}</button></div></form>`);
  const show = () => fields.forEach(f => { if (f.if) $(`[data-f="${f.n}"]`, v).hidden = !f.if(val); });
  show();
  const read = e => { const n = e.target.dataset?.n; if (n && e.target.tagName !== 'BUTTON') { val[n] = e.target.value; if (e.target.type === 'date') e.target.previousElementSibling.textContent = dayText(val[n]); show(); } };
  v.addEventListener('input', read); v.addEventListener('change', read);
  v.addEventListener('click', e => { const s = e.target.closest('.sw'); if (s) { val[s.dataset.n] = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', val[s.dataset.n]); show(); } const ic = e.target.closest('[data-ic]'); if (ic) { val[ic.dataset.n] = ic.dataset.ic; ic.parentNode.querySelectorAll('[data-ic]').forEach(b => b.setAttribute('aria-checked', b === ic)); } if (e.target.closest('[data-extra]')) v.close({ _extra: true }); });
  const at = $('.pick [aria-checked=true]', v); if (at) at.parentNode.scrollTop = at.offsetTop - at.parentNode.offsetTop - 50;
  $('form', v).addEventListener('submit', async e => { e.preventDefault(); const b = $('.btn:not(.o)', v); if (b.disabled) return; b.disabled = true; const l = b.textContent, slow = setTimeout(() => { b.textContent = 'Please wait'; }, 300); try { const m = await check?.(val); if (m) $('.err', v).textContent = m; else v.close(val); } catch (x) { $('.err', v).textContent = x.message; } clearTimeout(slow); b.textContent = l; b.disabled = false; });
  if (matchMedia('(hover:hover)').matches) $('input,textarea', v)?.focus();
  return v.p;
}

const DONE = /^(Saved|Restored|Copied|Added|Moved|Password changed|Ready)| (saved|copied)$/;
// hold: stays with a spinner until the work is done
let tt; export function toast(msg, undo, hold) {
  const t = $('#toast'); t.innerHTML = `${hold ? '<i class="sp"></i>' : DONE.test(msg) ? ico('check') : ''}<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`; t.classList.add('on'); clearTimeout(tt); if (!hold) tt = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 2600);
  if (undo) $('button', t).onclick = () => { t.classList.remove('on'); undo(); };
}

/* ---------- drag to reorder ---------- */
export function sortable(box, done) {
  box.addEventListener('pointerdown', e => {
    const h = e.target.closest('.drag'); if (!h) return; e.preventDefault();
    const row = h.closest('[data-id]'), id = e.pointerId, near = d => { let n = row[d]; while (n && !(n.dataset?.id && n.dataset.g === row.dataset.g)) n = null; return n; };
    row.classList.add('dragging');
    // The neighbours move around the held row, so the finger never loses it
    const mv = ev => { if (ev.pointerId !== id) return; for (let k = 0; k < 50; k++) { const up = near('previousElementSibling'), dn = near('nextElementSibling'), ur = up?.getBoundingClientRect(), dr = dn?.getBoundingClientRect(); if (dn && ev.clientY > dr.top + dr.height / 2) row.before(dn); else if (up && ev.clientY < ur.top + ur.height / 2) row.after(up); else break; } };
    const end = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); row.classList.remove('dragging'); done([...box.querySelectorAll('[data-id]')].map(x => x.dataset.id)); };
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  });
}

/* ---------- charts ---------- */
export const PAL = ['#c94f3f', '#c2702b', '#a58317', '#5e8f3a', '#2f8f7f', '#3580b8', '#5a6bc4', '#8a5bb5', '#b04f8b', '#7c7468'];
export function donut(rows) {
  const R = 74, cx = 180, cy = 110; let a = -Math.PI / 2, out = '';
  const pt = (r, t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)].map(n => n.toFixed(2)).join(' ');
  rows.forEach((r, i) => {
    const w = r.pc / 100 * 2 * Math.PI, b = a + w, mid = a + w / 2, c = PAL[i % PAL.length];
    out += r.pc > 99.99 ? `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${c}"/>` : `<path d="M${cx} ${cy}L${pt(R, a)}A${R} ${R} 0 ${w > Math.PI ? 1 : 0} 1 ${pt(R, b)}Z" fill="${c}" stroke="var(--sf)" stroke-width="1.5"/>`;
    if (r.pc >= 6) { const right = Math.cos(mid) >= 0, [x, y] = pt(R + 12, mid).split(' ').map(Number); out += `<text x="${x}" y="${y}" text-anchor="${right ? 'start' : 'end'}">${esc(r.name.length > 14 ? r.name.slice(0, 13) + '…' : r.name)}</text><text x="${x}" y="${y + 13}" text-anchor="${right ? 'start' : 'end'}">${r.pc.toFixed(1)}%</text>`; }
    a = b;
  });
  return `<svg viewBox="0 0 360 220" role="img" aria-label="Share by category">${out}</svg>`;
}
export function lines(labels, series, fmt) {
  const W = 360, H = 170, L = 8, B = 24, T = 18, all = series.flatMap(s => s.v), mx = Math.max(1, ...all), mn = Math.min(0, ...all), X = i => L + 14 + i * (W - 2 * L - 28) / Math.max(1, labels.length - 1), Y = v => T + (mx - v) / (mx - mn) * (H - T - B);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend"><path d="M${L} ${Y(0)}H${W - L}" stroke="var(--ln)"/><text x="${L}" y="11">${esc(fmt(mx))}</text>${series.map(s => `<path d="${s.v.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round"/>${s.v.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" fill="${s.c}"/>`).join('')}`).join('')}${labels.map((l, i) => labels.length > 8 && i % 2 ? '' : `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`).join('')}</svg>`;
}

/* ---------- files ---------- */
export async function giveFile(name, blob) {
  const f = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true;
}
export const pickFile = accept => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.hidden = true; document.body.append(i); i.onchange = () => { ok(i.files[0]); i.remove(); }; i.oncancel = () => { ok(null); i.remove(); }; i.click(); });
