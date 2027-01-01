// Welcome, sign up, log in, email code and new password screens.
import * as St from './store.js'; import * as U from './ui.js';
const { $, esc, ico } = U;
const PRIV = 'Your entries are kept in the Google Drive of the person who runs Money Desk. They can open those files. Other people who use Money Desk cannot see your entries.';
export const okPw = p => p.length < 8 ? 'Use at least 8 characters.' : /^(\d+|(.)\2+|password.*|qwerty.*)$/i.test(p) ? 'Choose a password that is harder to guess.' : '';

export const okUser = s => s.length < 3 || s.length > 20 ? 'Use 3 to 20 characters for the username.' : !/^[a-z0-9._]+$/.test(s) ? 'Use only letters, numbers, dots and underscores in the username.' : !/[a-z]/.test(s) || /^[._]|[._]$|[._]{2}/.test(s) ? 'Start and end the username with a letter or number, and use at least one letter.' : '';

// Resolves when someone is signed in, or chose to go on without an account
export function gate(start = 'home', given = {}) {
  return new Promise(ok => {
    const box = $('#auth'); box.hidden = false; let v = start, f = { email: '', name: '', login: '', username: '', ...given }, err = '', busy = false, note = '', pw = '', temp = null, wait = 0, tick, ks = '', tpw = '', later = false, chk;
    const inp = (n, l, t, ac, x = '') => `<label class="af"><span>${l}</span><span class="aw"><input name="${n}" type="${t}" value="${esc(t === 'password' ? '' : f[n] || '')}" autocomplete="${ac}" ${t === 'email' ? 'inputmode="email"' : ''} autocapitalize="${n === 'name' ? 'words' : 'none'}" autocorrect="off" spellcheck="false" maxlength="100" ${x}>${t === 'password' ? `<button type="button" class="ib" data-eye aria-label="Show password">${ico('eye')}</button>` : ''}</span></label>`;
    const UH = '<p class="mut sm uh" aria-live="polite">3 to 20 letters, numbers, dots or underscores.</p>';
    const link = (to, l) => `<button type="button" class="al" data-to="${to}">${l}</button>`;
    const V = {
      home: () => ['Money Desk', 'Your income, spending, cards and lending in one place.', `<button type="button" class="btn" data-to="login">Log in</button><button type="button" class="btn o" data-to="signup">Create account</button>${link('guest', 'Use without an account')}`],
      login: () => ['Log in', '', inp('login', 'Email or username', 'text', 'username', 'inputmode="email"') + inp('pw', 'Password', 'password', 'current-password') + `<button class="btn">Log in</button>${link('forgot', 'Forgot password')}${link('signup', 'Create account')}${start === 'home' ? link('home', 'Back') : ''}`],
      signup: () => ['Create account', '', inp('name', 'Name', 'text', 'name') + inp('username', 'Username', 'text', 'username') + UH + inp('email', 'Email', 'email', 'email') + inp('pw', 'Password', 'password', 'new-password') + `<p class="mut sm">Use at least 8 characters.</p><p class="mut sm">${PRIV}</p><button class="btn">Create account</button>${link('login', 'I already have an account')}${start === 'home' ? link('home', 'Back') : ''}`],
      code: () => ['Check your email', `Enter the 6 digit code sent to ${f.email}.`, inp('code', 'Code', 'text', 'one-time-code', 'inputmode="numeric" class="big"') + `<button class="btn">Continue</button>${link('resend', wait > 0 ? `Send again in ${wait}s` : 'Send again')}${link('signup', 'Change email')}`],
      forgot: () => ['Forgot password', 'We will email you a code to set a new one.', inp('login', 'Email or username', 'text', 'username', 'inputmode="email"') + `<button class="btn">Send code</button>${link('login', 'Back to log in')}`],
      reset: () => ['Set a new password', `If ${f.login} has an account, a code is on its way to its email. Check spam too.`, inp('code', 'Code', 'text', 'one-time-code', 'inputmode="numeric" class="big"') + inp('pw', 'New password', 'password', 'new-password') + `<button class="btn">Save password</button>${link('resend', wait > 0 ? `Send again in ${wait}s` : 'Send again')}${link('login', 'Back to log in')}`],
      must: () => ['Choose a new password', 'You logged in with a temporary password. Choose your own to continue.', inp('pw', 'New password', 'password', 'new-password') + '<button class="btn">Save password</button>'],
      uname: () => ['Choose a username', 'You can log in with it instead of your email.', inp('username', 'Username', 'text', 'username') + UH + `<button class="btn">Save username</button>${link('unameLater', 'Not now')}`],
      out: () => ['Log in again', 'Your entries are still on this device. Log in to keep them in step.', `<p>${esc(f.email)}</p>` + inp('pw', 'Password', 'password', 'current-password') + `<button class="btn">Log in</button>${link('forgot', 'Forgot password')}${link('later', 'Not now')}${link('leave', 'Log out and remove from this device')}`],
      merge: () => ['Add your entries?', `This device has ${f.n} ${f.n === 1 ? 'entry' : 'entries'} made without an account.`, `<button type="button" class="btn" data-to="mergeYes">Add to my account</button><button type="button" class="btn o" data-to="mergeNo">Leave them out</button>`],
    };
    const draw = () => { const [t, s, h] = V[v](); box.innerHTML = `<form novalidate class="abox"><img src="/icons/icon-192.png" alt="" width="64" height="64"><h1>${t}</h1>${s ? `<p class="mut">${esc(s)}</p>` : ''}${note ? `<p class="anote">${esc(note)}</p>` : ''}${h}<p class="err" role="alert">${esc(err)}</p></form>`; const b = $('.btn:not([type=button])', box); if (busy && b) { b.disabled = true; b.textContent = 'Please wait'; } if (matchMedia('(hover:hover)').matches || v === 'code') [...box.querySelectorAll('input')].find(i => !i.value)?.focus(); };
    const go = (to, n = '') => { v = to; err = ''; note = n; draw(); };
    const cool = () => { wait = 50; clearInterval(tick); tick = setInterval(() => { wait--; const b = $('[data-to=resend]', box); if (b) b.textContent = wait > 0 ? `Send again in ${wait}s` : 'Send again'; if (wait <= 0) clearInterval(tick); }, 1000); };
    const end = () => { clearInterval(tick); box.hidden = true; box.innerHTML = ''; box.onclick = box.onsubmit = box.oninput = null; clearTimeout(chk); ok(); };
    const before = St.user()?.id; let who = null; const inside = async r => { who = { ...r.user, token: r.token }; if (r.user.must) { temp = pw; tpw = f.pw; return go('must'); } if (!r.user.username && !later) return go('uname'); const { must, ...u } = who; who = u; if (before !== u.id) { f.n = await St.guestCount(); if (f.n) return go('merge'); } await St.enter(u, false); end(); };
    const doing = async fn => { if (busy) return; busy = true; err = ''; const keep = [...box.querySelectorAll('input')].map(i => [i.name, i.value]), v0 = v; const b = $('.btn:not([type=button])', box); if (b) { b.disabled = true; b.dataset.l = b.textContent; b.textContent = 'Please wait'; } $('.err', box).textContent = '';
      try { await fn(); } catch (x) { err = x.message; if (x.code === 'FIRST') { busy = false; go('forgot'); err = x.message; draw(); return; } }
      busy = false; if (box.hidden) return; draw(); if (v === v0) { keep.forEach(([n, val]) => { const i = box.querySelector(`[name="${n}"]`); if (i && !(n === 'code' && err)) i.value = val; }); } };
    const D = () => ({ dev: St.device() }), mailOk = () => { f.email = f.email.trim().toLowerCase(); if (!/^\S+@\S+\.[a-z]{2,}$/.test(f.email)) throw new Error('Check the email address.'); }, unOk = () => { f.username = (f.username || '').trim().toLowerCase(); const m = okUser(f.username); if (m) throw new Error(m); }, logOk = () => { f.login = (f.login || '').trim().toLowerCase(); if (!f.login) throw new Error('Enter your email or username.'); }, fresh = async () => { ks = St.newSalt(); return pw = await St.scramble(ks, f.pw); }, need = () => { const m = okPw(f.pw || ''); if (m) throw new Error(m); };
    box.onsubmit = e => { e.preventDefault(); box.querySelectorAll('input').forEach(i => f[i.name] = i.value);
      doing(async () => {
        if (v === 'login' || v === 'out') { logOk(); if (!f.pw) throw new Error('Enter your password.'); pw = await St.scramble(await St.saltOf(f.login), f.pw); await inside(await St.api('login', { login: f.login, pw, ...D() })); }
        else if (v === 'signup') { if (!f.name.trim()) throw new Error('Enter your name.'); unOk(); mailOk(); need(); await fresh(); await St.api('signup', { email: f.email, username: f.username, name: f.name.trim(), pw, ks }); cool(); go('code'); }
        else if (v === 'code') { if (!/\d{6}/.test(f.code.replace(/\D/g, ''))) throw new Error('Enter the 6 digit code.'); await inside(await St.api('verify', { email: f.email, code: f.code, ...D() })); }
        else if (v === 'forgot') { logOk(); await St.api('forgot', { login: f.login }); cool(); go('reset'); }
        else if (v === 'reset') { if (!/\d{6}/.test(f.code.replace(/\D/g, ''))) throw new Error('Enter the 6 digit code.'); need(); await fresh(); await inside(await St.api('reset', { login: f.login, code: f.code, pw, ks, ...D() })); }
        else if (v === 'must') { need(); if (f.pw === tpw) throw new Error('Choose a password different from the temporary one.'); await fresh(); await inside(await St.api('changePw', { old: temp, pw, ks, ...D() }, who.token)); }
        else if (v === 'uname') { unOk(); const m = await St.api('setUser', { username: f.username }, who.token); await inside({ user: { ...who, ...m }, token: who.token }); }
      }); };
    box.onclick = async e => {
      const eye = e.target.closest('[data-eye]'); if (eye) { const i = eye.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; eye.setAttribute('aria-label', i.type === 'password' ? 'Show password' : 'Hide password'); return; }
      const b = e.target.closest('[data-to]'); if (!b || busy) return; box.querySelectorAll('input').forEach(i => { if (i.name !== 'pw' && i.name !== 'code') f[i.name] = i.value; }); const to = b.dataset.to;
      if (to === 'guest') { St.setUser({ guest: true }); return end(); } if (to === 'later') return end(); if (to === 'unameLater') { later = true; return doing(() => inside({ user: who, token: who.token })); }
      if (to === 'leave') { if (await U.confirm('Remove from this device?', St.unsent() ? `${St.unsent()} changes were not sent yet and will be lost.` : 'Your account is not deleted. Log in any time to see your entries.', 'Log out')) { await St.logout(); location.reload(); } return; }
      if (to === 'mergeYes' || to === 'mergeNo') { await St.enter(who, to === 'mergeYes'); return end(); }
      if (to === 'resend') { if (wait > 0) return; return doing(async () => { if (v === 'code') await St.api('signup', { email: f.email, username: f.username, name: f.name, pw, ks }); else await St.api('forgot', { login: f.login }); cool(); note = 'A new code was sent.'; }); }
      go(to);
    };
    // Says at once whether the username is free
    box.oninput = e => {
      if (err) { err = ''; $('.err', box).textContent = ''; }
      if (e.target.name !== 'username') return; const h = $('.uh', box), s = e.target.value.trim().toLowerCase(); clearTimeout(chk); h.className = 'mut sm uh'; const bad = s && okUser(s); if (!s || bad) { h.textContent = bad && s.length > 2 ? bad : '3 to 20 letters, numbers, dots or underscores.'; return; }
      h.textContent = 'Checking'; chk = setTimeout(async () => { let t = 'This username is free.', c = 'in'; try { await St.api('userFree', { username: s }); } catch (x) { t = x.code === 'TAKEN' ? x.message : ''; c = 'ex'; } if (e.target.isConnected && e.target.value.trim().toLowerCase() === s) { h.textContent = t; h.className = 'sm uh ' + c; } }, 450);
    };
    draw();
  });
}
