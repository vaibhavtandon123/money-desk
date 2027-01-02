// Problems are noted on this device so they can be found later. Only the kind of error and the place in the code, never names, notes or amounts
const KEY = 'mderrs', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const clean = s => String(s || '').replace(/(["'`“”‘’]).*?\1/g, '…').replace(/\S+@\S+/g, '…').replace(/[\d.,]{3,}/g, '…').slice(0, 140);
export let V = ''; export const setV = v => { V = v; };
export function note(e) {
  const m = String(e?.message || e || ''); if (!m || /fetch|load failed|network|abort|ResizeObserver/i.test(m)) return; // no internet is not a problem in the app
  const at = (String(e?.stack || '').match(/\/js\/(\w+\.js:\d+)/) || [])[1] || '', x = { t: Date.now(), v: V, m: `${e?.name && !m.startsWith(e.name) ? e.name + ': ' : ''}${clean(m)}`, at, n: 1 }, l = read(), same = l.find(y => y.m === x.m && y.at === at && y.v === V);
  if (same) { same.n++; same.t = x.t; } else l.unshift(x); try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 30))); } catch {}
}
export const list = read, wipe = () => { try { localStorage.removeItem(KEY); } catch {} };
addEventListener('error', e => note(e.error || e.message)); addEventListener('unhandledrejection', e => note(e.reason));
