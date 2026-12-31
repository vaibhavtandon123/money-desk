// Cloudflare Pages Function at /api. Passes the app's calls to the Google Apps Script backend.
// APPS_SCRIPT_URL is an environment variable in the Cloudflare Pages project, not in this repo.
const json = o => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
export async function onRequestPost({ request, env }) {
  if (!env.APPS_SCRIPT_URL) return json({ e: 'Accounts are not switched on yet. You can use Money Desk on this device for now.', c: 'SETUP' });
  const o = request.headers.get('Origin');
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (o && o !== new URL(request.url).origin)) return json({ e: 'Not allowed.' });
  const body = await request.text(); if (!body || body.length > 12e6) return json({ e: 'This is too large to send.' });
  let q; try { q = JSON.parse(body); } catch { return json({ e: 'Bad request.' }); }
  if (!/^[a-zA-Z]{3,12}$/.test(q?.fn) || (q.token && !/^[0-9a-f]{80}$/.test(q.token))) return json({ e: 'Bad request.' });
  try {
    const r = await fetch(env.APPS_SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fn: q.fn, arg: q.arg, token: q.token }), redirect: 'follow', signal: AbortSignal.timeout(55000) });
    const t = await r.text(); if (t[0] !== '{') return json({ e: 'The server is busy. It will try again by itself.' });
    return new Response(t, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  } catch { return json({ e: 'The server could not be reached. It will try again by itself.' }); }
}
export const onRequestGet = () => json({ ok: true, info: 'Money Desk API is running.' });
