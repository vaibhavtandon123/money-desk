# Money Desk

Personal income and expense tracker. Works offline on iPhone, iPad and Mac. Everyone has their own account, and each person's entries are kept in their own Google Sheet.

- `index.html`, `style.css`, `js/` : the app, served by Cloudflare Pages
- `js/core.js` : all money maths (balances, card cycles, repeats, budgets)
- `functions/api.js` : passes sync calls to Apps Script. Needs `APPS_SCRIPT_URL` in the Cloudflare Pages settings
- `apps-script/Code.gs.txt` : backend. Paste it by hand into the Apps Script project, save, then Deploy, Manage deployments, Edit, New version
- `tests/` : `node --test tests/core.test.mjs`, and `node tests/server.mjs` for a local copy with a stand-in backend

## Releasing
Add the changes to `js/news.js` (the What's New page) and change the version in two places together: `VERSION` in `js/app.js` and `V` in `sw.js`. Change `APP_VERSION` in `apps-script/Code.gs.txt` only when the backend changes.
Bug fix: last number. New feature: middle number. Major change: first number.

No entries, keys or passwords are kept in this repo.
