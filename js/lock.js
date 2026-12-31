// Passcode and Face ID / Touch ID lock. This keeps other people out of the app on this device.
import * as St from './store.js'; import * as U from './ui.js';
const { dev } = St, { $, ico } = U, b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function hash(pin, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un(salt), iterations: 150000 }, k, 256)); }
export async function setPin(pin) { const salt = b64(crypto.getRandomValues(new Uint8Array(16))); dev.set('pin', { salt, h: await hash(pin, salt) }); }
export const checkPin = async pin => { const p = dev.get('pin'); return !!p && await hash(pin, p.salt) === p.h; };
export function clearPin() { ['pin', 'bio', 'fails'].forEach(k => dev.set(k, null)); }
export const bioOk = async () => { try { return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };
export async function bioOn() { const c = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Money Desk' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'Money Desk', displayName: 'Money Desk' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } }); dev.set('bio', b64(c.rawId)); }
async function bioAsk() { const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: un(dev.get('bio')), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } }); return !!(new Uint8Array(a.response.authenticatorData)[32] & 4); }

// Shows the keypad. check(pin) says if it is right. Resolves true, or false when cancelled.
export function pad(title, check, { cancel, bio } = {}) {
  return new Promise(ok => {
    const L = $('#lock'); let pin = '', busy = false, msg = title; L.hidden = false;
    const draw = () => { L.innerHTML = `<div style="text-align:center;min-height:48px;text-wrap:balance" role="status">${ico('lock').replace('class="i"', 'class="i" style="margin:0 auto 8px"')}${U.esc(msg)}</div><div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'f' : ''}"></i>`).join('')}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}${cancel ? '<button class="n" data-k="x">Cancel</button>' : bio && dev.get('bio') ? `<button class="n" data-k="b" aria-label="Use Face ID or Touch ID">${ico('face')}</button>` : '<span></span>'}<button data-k="0">0</button><button class="n" data-k="<" aria-label="Delete">${ico('back')}</button></div>${bio ? '<button class="mut" data-k="f" style="min-height:44px">Forgot passcode</button>' : ''}`; };
    const end = r => { L.hidden = true; L.innerHTML = ''; L.onclick = null; removeEventListener('keydown', kd); ok(r); };
    const face = async () => { try { if (await bioAsk()) end(true); } catch {} };
    const press = async k => {
      if (busy) return; if (k === 'x') return end(false); if (k === 'b') return face();
      if (k === 'f') { L.hidden = true; const y = await U.confirm('Forgot passcode', 'The only way in is to erase Money Desk from this device. If you have an account, your entries come back when you log in again. Without an account they are lost.', 'Erase this device'); L.hidden = false; if (y) { await St.wipeDevice(); location.reload(); } return; }
      const until = dev.get('until', 0); if (Date.now() < until) { msg = `Too many tries. Wait ${Math.ceil((until - Date.now()) / 1000)} seconds.`; pin = ''; return draw(); }
      pin = k === '<' ? pin.slice(0, -1) : (pin + k).slice(0, 4); draw();
      if (pin.length === 4) { busy = true; const r = await check(pin); busy = false; if (r === true) { dev.set('fails', null); return end(true); } const n = dev.get('fails', 0) + 1; if (bio) { dev.set('fails', n); if (n % 5 === 0) dev.set('until', Date.now() + 30000 * n / 5); } msg = typeof r === 'string' ? r : 'Wrong passcode. Try again.'; pin = ''; draw(); $('.dots', L).classList.add('shake'); }
    };
    const kd = e => { if (L.hidden) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('<'); else if (e.key === 'Escape' && cancel) { e.stopImmediatePropagation(); press('x'); } };
    addEventListener('keydown', kd); L.onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); }; draw(); if (bio && dev.get('bio')) face();
  });
}
let locked = false; async function lock() { if (locked || !dev.get('pin')) return; locked = true; await pad('Enter your passcode', checkPin, { bio: true }); locked = false; }
export async function lockStart() { let left = 0; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') left = Date.now(); else if (left && Date.now() - left >= dev.get('lockAfter', 60) * 1000) lock(); }); await lock(); }
