# INAI — Technology for Community. Impact for Everyone.

Static HTML/CSS/JS frontend for INAI, a community support and social-impact platform piloting in
**Tiruvannamalai, Tamil Nadu**. Published on GitHub Pages from `index.html` with no build step.

The data model, English/Tamil dictionaries, and demo dataset are generated directly from the
original MVP (`lib/i18n/`, `scripts/seed.mjs`, `supabase/migrations/`). The original Next.js MVP
remains on the `main` branch.

## Features
- **Public site**: `index.html` (Home), About, Explore Initiatives (category/district/search
  filters + detail pages), Request support, Donate (non-transactional pledges only),
  Transparency, Contact — in **English and Tamil**.
- **Accounts & dashboards**: Supabase Auth when configured; localStorage demo mode otherwise.
  Role-based dashboards for users, organizations, and admins.
- **Support requests**, **organization verification**, **initiative review**, **saved initiatives**,
  **notifications**, **pledges**, **reports**, **contact messages**, and **audit log**.
- **No payment collection**: public fundraising stays disabled pending legal/payment review.

## Run locally
```bash
npm run serve        # http://localhost:3000
npm test             # Node built-in test runner
```
Demo accounts (localStorage mode): `admin@inai-demo.org`, `org1@inai-demo.org`,
`user@inai-demo.org` — password `INAI-Demo-2026`. All demo records are labelled "Demo data".

## Connect Supabase
Set `supabaseUrl` and `supabaseAnonKey` in `assets/config.js`, and apply the original migrations
in `supabase/migrations/`. The anon key is public; PostgreSQL RLS enforces access control.

## Regenerate assets
```bash
npm run generate:data   # assets/i18n.js + assets/seed.js from the original MVP sources
npm run generate:html   # 29 HTML shells including index.html and .nojekyll
```
