# Money Desk

Personal income and expense tracker. Works offline on iPhone, iPad and Mac, and syncs through a Google Sheet.

- `index.html`, `style.css`, `js/` : the app, served by Cloudflare Pages
- `js/core.js` : all money maths (balances, card cycles, repeats, budgets)
- `functions/api.js` : passes sync calls to Apps Script. Needs `APPS_SCRIPT_URL` in the Cloudflare Pages settings
- `apps-script/Code.gs.txt` : backend. The live project updates itself from here
- `tests/` : `node --test tests/core.test.mjs`, and `node tests/server.mjs` for a local copy with a stand-in backend

## Releasing
Change the version in three places together: `VERSION` in `js/app.js`, `V` in `sw.js`, and `APP_VERSION` in `apps-script/Code.gs.txt`.
Bug fix: last number. New feature: middle number. Major change: first number.

No entries, keys or passwords are kept in this repo.
