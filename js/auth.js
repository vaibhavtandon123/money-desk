// Welcome, sign up, log in, email code and new password screens.
import * as St from './store.js'; import * as U from './ui.js';
const { $, esc, ico } = U;
const PRIV = 'Your entries are kept in the Google Drive of the person who runs Money Desk. They can open those files. Other people who use Money Desk cannot see your entries.';
const okPw = p => p.length < 8 ? 'Use at least 8 characters.' : /^(\d+|(.)\2+|password.*|qwerty.*)$/i.test(p) ? 'Choose a password that is harder to guess.' : '';

// Resolves when someone is signed in, or chose to go on without an account
export function gate(start = 'home', given = {}) {
  return new Promise(ok => {
    const box = $('#auth'); box.hidden = false; let v = start, f = { email: '', name: '', ...given }, err = '', busy = false, note = '', pw = '', temp = null, wait = 0, tick;
    const inp = (n, l, t, ac, x = '') => `<label class="af"><span>${l}</span><span class="aw"><input name="${n}" type="${t}" value="${esc(t === 'password' ? '' : f[n] || '')}" autocomplete="${ac}" ${t === 'email' ? 'inputmode="email"' : ''} autocapitalize="${n === 'name' ? 'words' : 'none'}" autocorrect="off" spellcheck="false" maxlength="100" ${x}>${t === 'password' ? `<button type="button" class="ib" data-eye aria-label="Show password">${ico('eye')}</button>` : ''}</span></label>`;
    const link = (to, l) => `<button type="button" class="al" data-to="${to}">${l}</button>`;
    const V = {
      home: () => ['Money Desk', 'Your income, spending, cards and lending in one place.', `<button type="button" class="btn" data-to="login">Log in</button><button type="button" class="btn o" data-to="signup">Create account</button>${link('guest', 'Use without an account')}`],
      login: () => ['Log in', '', inp('email', 'Email', 'email', 'username') + inp('pw', 'Password', 'password', 'current-password') + `<button class="btn">Log in</button>${link('forgot', 'Forgot password')}${link('signup', 'Create account')}`],
      signup: () => ['Create account', '', inp('name', 'Name', 'text', 'name') + inp('email', 'Email', 'email', 'username') + inp('pw', 'Password', 'password', 'new-password') + `<p class="mut sm">Use at least 8 characters.</p><p class="mut sm">${PRIV}</p><button class="btn">Create account</button>${link('login', 'I already have an account')}`],
      code: () => ['Check your email', `Enter the 6 digit code sent to ${f.email}.`, inp('code', 'Code', 'text', 'one-time-code', 'inputmode="numeric" class="big"') + `<button class="btn">Continue</button>${link('resend', wait > 0 ? `Send again in ${wait}s` : 'Send again')}${link('signup', 'Change email')}`],
      forgot: () => ['Forgot password', 'We will email you a code to set a new one.', inp('email', 'Email', 'email', 'username') + `<button class="btn">Send code</button>${link('login', 'Back to log in')}`],
      reset: () => ['Set a new password', `If ${f.email} has an account, a code is on its way. Check spam too.`, inp('code', 'Code', 'text', 'one-time-code', 'inputmode="numeric" class="big"') + inp('pw', 'New password', 'password', 'new-password') + `<button class="btn">Save password</button>${link('resend', wait > 0 ? `Send again in ${wait}s` : 'Send again')}${link('login', 'Back to log in')}`],
      must: () => ['Choose a new password', 'You logged in with a temporary password. Choose your own to continue.', inp('pw', 'New password', 'password', 'new-password') + '<button class="btn">Save password</button>'],
      out: () => ['Log in again', 'Your entries are still on this device. Log in to keep them in step.', `<p>${esc(f.email)}</p>` + inp('pw', 'Password', 'password', 'current-password') + `<button class="btn">Log in</button>${link('forgot', 'Forgot password')}${link('later', 'Not now')}${link('leave', 'Log out and remove from this device')}`],
      merge: () => ['Add your entries?', `This device has ${f.n} ${f.n === 1 ? 'entry' : 'entries'} made without an account.`, `<button type="button" class="btn" data-to="mergeYes">Add to my account</button><button type="button" class="btn o" data-to="mergeNo">Leave them out</button>`],
    };
    const draw = () => { const [t, s, h] = V[v](); box.innerHTML = `<form novalidate class="abox"><img src="/icons/icon-192.png" alt="" width="64" height="64"><h1>${t}</h1>${s ? `<p class="mut">${esc(s)}</p>` : ''}${note ? `<p class="anote">${esc(note)}</p>` : ''}${h}<p class="err" role="alert">${esc(err)}</p></form>`; const b = $('.btn:not([type=button])', box); if (busy && b) { b.disabled = true; b.textContent = 'Please wait'; } if (matchMedia('(hover:hover)').matches || v === 'code') [...box.querySelectorAll('input')].find(i => !i.value)?.focus(); };
    const go = (to, n = '') => { v = to; err = ''; note = n; draw(); };
    const cool = () => { wait = 50; clearInterval(tick); tick = setInterval(() => { wait--; const b = $('[data-to=resend]', box); if (b) b.textContent = wait > 0 ? `Send again in ${wait}s` : 'Send again'; if (wait <= 0) clearInterval(tick); }, 1000); };
    const end = () => { clearInterval(tick); box.hidden = true; box.innerHTML = ''; box.onclick = box.onsubmit = null; ok(); };
    const before = St.user()?.id; let who = null; const inside = async r => { who = { ...r.user, token: r.token }; if (r.user.must) { temp = pw; St.setUser(who); return go('must'); } const { must, ...u } = who; who = u; if (before !== u.id) { f.n = await St.guestCount(); if (f.n) return go('merge'); } await St.enter(u, false); end(); };
    const doing = async fn => { if (busy) return; busy = true; err = ''; const keep = [...box.querySelectorAll('input')].map(i => [i.name, i.value]), v0 = v; const b = $('.btn:not([type=button])', box); if (b) { b.disabled = true; b.dataset.l = b.textContent; b.textContent = 'Please wait'; } $('.err', box).textContent = '';
      try { await fn(); } catch (x) { err = x.message; if (x.code === 'FIRST') { busy = false; go('forgot'); err = x.message; draw(); return; } }
      busy = false; if (box.hidden) return; draw(); if (v === v0) { keep.forEach(([n, val]) => { const i = box.querySelector(`[name="${n}"]`); if (i && !(n === 'code' && err)) i.value = val; }); } };
    const D = () => ({ dev: St.device() }), mailOk = () => { f.email = f.email.trim().toLowerCase(); if (!/^\S+@\S+\.[a-z]{2,}$/.test(f.email)) throw new Error('Check the email address.'); }, need = () => { const m = okPw(f.pw || ''); if (m) throw new Error(m); };
    box.onsubmit = e => { e.preventDefault(); box.querySelectorAll('input').forEach(i => f[i.name] = i.value);
      doing(async () => {
        if (v === 'login' || v === 'out') { mailOk(); if (!f.pw) throw new Error('Enter your password.'); pw = await St.scramble(f.email, f.pw); await inside(await St.api('login', { email: f.email, pw, ...D() })); }
        else if (v === 'signup') { if (!f.name.trim()) throw new Error('Enter your name.'); mailOk(); need(); pw = await St.scramble(f.email, f.pw); await St.api('signup', { email: f.email, name: f.name.trim(), pw }); cool(); go('code'); }
        else if (v === 'code') { if (!/\d{6}/.test(f.code.replace(/\D/g, ''))) throw new Error('Enter the 6 digit code.'); await inside(await St.api('verify', { email: f.email, code: f.code, ...D() })); }
        else if (v === 'forgot') { mailOk(); await St.api('forgot', { email: f.email }); cool(); go('reset'); }
        else if (v === 'reset') { if (!/\d{6}/.test(f.code.replace(/\D/g, ''))) throw new Error('Enter the 6 digit code.'); need(); pw = await St.scramble(f.email, f.pw); await inside(await St.api('reset', { email: f.email, code: f.code, pw, ...D() })); }
        else if (v === 'must') { need(); const n = await St.scramble(who.email, f.pw); if (n === temp) throw new Error('Choose a password different from the temporary one.'); await inside(await St.api('changePw', { old: temp, pw: n, ...D() })); }
      }); };
    box.onclick = async e => {
      const eye = e.target.closest('[data-eye]'); if (eye) { const i = eye.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; eye.setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password'); return; }
      const b = e.target.closest('[data-to]'); if (!b || busy) return; box.querySelectorAll('input').forEach(i => { if (i.name === 'email' || i.name === 'name') f[i.name] = i.value; }); const to = b.dataset.to;
      if (to === 'guest') { St.setUser({ guest: true }); return end(); } if (to === 'later') return end();
      if (to === 'leave') { if (await U.confirm('Remove from this device?', St.unsent() ? `${St.unsent()} changes were not sent yet and will be lost.` : 'Your account is not deleted. Log in any time to see your entries.', 'Log out')) { await St.logout(); location.reload(); } return; }
      if (to === 'mergeYes' || to === 'mergeNo') { await St.enter(who, to === 'mergeYes'); return end(); }
      if (to === 'resend') { if (wait > 0) return; return doing(async () => { if (v === 'code') await St.api('signup', { email: f.email, name: f.name, pw }); else await St.api('forgot', { email: f.email }); cool(); note = 'A new code was sent.'; }); }
      go(to);
    };
    draw();
  });
}
