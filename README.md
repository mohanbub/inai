# INAI — Connecting People. Creating Impact.

Static HTML/CSS/JS community support and social-impact platform for Tamil Nadu, piloting in
**Tiruvannamalai**. Published on GitHub Pages from `index.html` (no build step, no framework runtime).

## Features
- **Public website**: `index.html` (Home), About, Explore Initiatives (filter/search + details),
  How It Works, Volunteer, Verified Organizations, Transparency, Contact — in **English and Tamil**.
- **Authentication & dashboards**: Supabase Auth when configured; localStorage demo mode otherwise.
  Role-based dashboards for residents, volunteers, organizations, and administrators.
- **Support requests**: Education, community, emergency, accessibility, and basic-needs requests with
  urgency, district, and three privacy levels. Public listings strip sensitive fields.
- **Volunteer network**: Application with interests, availability, and skills; admin review.
- **Organization portal**: Profile, verification workflow, initiative proposals, progress reports.
- **Admin dashboard**: User roles, request triage, organization verification, initiative approval,
  volunteer review, impact reports, and audit logs.
- **Transparency**: Public approved initiatives, admin-verified progress updates, impact reports.
- **Financial readiness**: Donations and payment collection are disabled pending legal review.

## Run locally
```bash
npm run serve        # http://localhost:3000
npm test             # Node built-in test runner (no dependencies)
```
Or open `index.html` directly in a browser — demo mode works without any server.

## Connect Supabase
Edit `assets/config.js` and set `supabaseUrl` and `supabaseAnonKey`, then apply
`supabase/migrations/20260101000000_init.sql` to your Supabase project. All data access is
protected by PostgreSQL Row Level Security; the anon key is safe in client-side code.

Demo seed accounts (localStorage mode only): `admin@local.inai` / `Admin@12345`,
`org@local.inai` / `Org@12345`, `volunteer@local.inai` / `Volunteer@12345`,
`resident@local.inai` / `Resident@12345`.

## GitHub Pages
`.nojekyll` is present and all links are relative, so enabling Pages on the `main` branch root
serves the site at `https://mohanbub.github.io/inai/`. See `DEPLOYMENT.md`.
