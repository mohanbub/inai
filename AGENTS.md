# INAI — Static HTML Frontend Guidelines

This branch hosts the static HTML/CSS/JS frontend for INAI, built from the original MVP's
supabase schema, English/Tamil dictionaries, and demo seed data. The Next.js MVP remains
preserved on the `main` branch.

## Stack
- Plain HTML pages at the repository root (`index.html` is the homepage)
- Vanilla CSS (`assets/styles.css`) and browser JS (`assets/*.js`), no build step
- Supabase JS SDK via CDN when `assets/config.js` has `supabaseUrl` + `supabaseAnonKey`;
  otherwise localStorage demo mode seeded from `scripts/seed.mjs`
- Original PostgreSQL schema and RLS in `supabase/migrations/`

## Conventions
- All links are relative so the site works at `https://mohanbub.github.io/inai/`.
- Never edit generated assets directly:
  - `assets/i18n.js` and `assets/seed.js` come from `npm run generate:data`
  - HTML shells come from `npm run generate:html`
- Public copy uses `data-i18n` keys from `lib/i18n/en.ts` / `ta.ts` (on `main`, kept in
  `assets/i18n.js` here); keep English/Tamil key parity.
- Escape all dynamic strings with `INAI_UI.esc()` before inserting into HTML.
- No payment collection: `INAI_CONFIG.donationsEnabled = false`; only non-transactional pledges.
- All Supabase access must be protected by RLS; the anon key is public by design.

## Commands
```bash
npm test             # node:test unit + link integrity checks
npm run serve        # local static server on :3000
npm run generate:data
npm run generate:html
```
