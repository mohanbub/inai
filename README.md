# ANNAI — Technology for Community. Impact for Everyone.

ANNAI is a full-stack MVP for a hybrid social enterprise piloting in **Tiruvannamalai, Tamil Nadu**. It connects people who need community assistance with individuals and organisations ready to support them, and keeps every request, initiative, contribution and report on a transparent, auditable record.

- **Stack:** Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS v4 · shadcn/ui · Supabase (Postgres, Auth, Storage, RLS) · Vercel
- **Languages:** English and Tamil (cookie-based locale, full dictionary, Tamil font fallback, bilingual DB content)
- **Roles:** Guest · Registered user · Organisation · Administrator (enforced in Postgres RLS, triggers **and** server actions)

---

## 1. What is implemented

| Area | Details |
| --- | --- |
| **Public website** | Home, About, Explore Initiatives (search + category/district filters), Initiative detail, Request Support, Donate (non-transactional), Contact + FAQ, Transparency (reports, progress, verified records), 404 |
| **Authentication** | Supabase email/password via server actions, email confirmation callback, session refresh in `proxy.ts`, protected routes, rate limiting, privacy-safe error copy |
| **User dashboard** | Overview, profile, submitted support requests with status, donation history, saved initiatives, notifications |
| **Organisation dashboard** | Organisation registration, verification status, profile editing, registration document upload, initiative submission, edit/resubmit/withdraw, supporting documents |
| **Admin dashboard** | Analytics overview, initiative review/approval/rejection/publishing, contribution toggles, organisation verification, support request decisions, donation verification, transparency report authoring/publishing, contact messages, user role management, audit logs |
| **Database** | 15 tables, FKs, checks, indexes, triggers, security-definer helpers, RLS on every table, private storage bucket with folder-scoped policies |
| **Donations** | Non-transactional pledges only while fundraising is off; verified only by signed webhook or an admin with proof; ledger rows in `donation_records`; no card data stored |
| **Security** | Server-side authorization on every mutation, DB rate limiting, upload MIME/size validation, security headers, service-role key server-only |
| **Tests** | `vitest`: validation schemas, webhook signature verification, RBAC rules, uploads, i18n parity |
| **Demo data** | Safe idempotent seed script; every seeded record is flagged `is_demo` and labelled "Demo data" in the UI |

### Pages

```
/                             /dashboard               /dashboard/admin
/about                        /dashboard/profile       /dashboard/admin/initiatives
/initiatives                  /dashboard/requests      /dashboard/admin/organizations
/initiatives/[slug]           /dashboard/donations     /dashboard/admin/requests
/request-support              /dashboard/saved         /dashboard/admin/donations
/donate                       /dashboard/notifications /dashboard/admin/reports
/contact                      /dashboard/organization  /dashboard/admin/messages
/transparency                 /dashboard/organization/initiatives
/auth/login · /auth/sign-up   /dashboard/organization/initiatives/new
/auth/sign-up-success         /dashboard/organization/initiatives/[id]
/auth/error · /auth/callback
```

---

## 2. Project structure

```
app/
  (site)/            public pages (shared header + footer)
  (auth)/auth/       sign in, sign up, confirmation, error
  auth/callback/     Supabase code exchange route
  dashboard/         authenticated shells for user, organisation and admin
  actions/           Server Actions (auth, profile, support, donations, organization, admin, …)
  api/payments/webhook/  signed payment notification endpoint
components/
  annai/             header, footer, cards, badges, nav, language switcher …
  dashboard/         sidebar/mobile navigation, panels, stat cards
  forms/             client forms (useActionState) for each workflow
  ui/                shadcn/ui primitives
lib/
  supabase/          browser, server, service-role clients + proxy session refresh
  i18n/              en.ts, ta.ts, format.ts (pure), index.ts (server cookie reader)
  auth.ts, rbac.ts   session guards and pure permission rules
  validations.ts     zod schemas shared by client hints and server actions
  payments.ts        HMAC signing/verification + webhook event parsing
  uploads.ts, slug.ts, queries.ts, types.ts, forms.ts, request.ts
supabase/migrations/ 0001 schema · 0002 RLS/grants/views · 0003 storage bucket + policies
scripts/             db-apply.mjs (migrations) · seed.mjs (DEMO DATA)
tests/               vitest suites
proxy.ts             Next.js 16 session refresh + route protection
```

---

## 3. Local setup

```bash
npm install

# 1. Copy environment variables
cp .env.example .env.local        # fill Supabase values (or use .env.development.local from v0)

# 2. Apply database migrations (schema, RLS, storage bucket)
npm run db:apply

# 3. Seed clearly-labelled DEMO DATA and demo accounts
DEMO_SEED_PASSWORD='choose-a-strong-password' npm run seed

# 4. Start the app
npm run dev                       # http://localhost:3000
```

> On v0 / Vercel the Supabase integration injects all required variables automatically and the schema is already applied. Only the seed step is needed for sample content.

### Demo accounts

`npm run seed` creates four accounts (the printed password is the value of `DEMO_SEED_PASSWORD`, or a generated one shown once):

| Role | Email |
| --- | --- |
| Administrator | `admin@annai-demo.org` |
| Organisation (Meenakshi Trust) | `org1@annai-demo.org` |
| Organisation (Annamalai Collective) | `org2@annai-demo.org` |
| Registered user | `user@annai-demo.org` |

All four accounts are pre-confirmed, and re-running the seed refreshes their password to the current `DEMO_SEED_PASSWORD`, so the printed password always works. Never reuse these demo credentials in production — delete or disable the demo accounts before the platform goes live.

### Removing demo accounts before launch

```bash
npm run demo:purge                 # dry run: lists everything that would be removed
npm run demo:purge -- --execute    # removes demo accounts, DEMO DATA and their audit logs
```

The purge aborts if any record that is **not** flagged `is_demo` references a demo account, so real data is never silently deleted. After the purge no administrator exists — sign up a real confirmed account, then bootstrap it as the first admin:

```bash
npm run admin:promote -- admin@yourorg.org
```

Step-by-step instructions, the SQL-editor alternative, recovery and the security checklist are in **[docs/ADMIN_BOOTSTRAP.md](docs/ADMIN_BOOTSTRAP.md)**.

Every seeded initiative, donation, report and request is marked `is_demo = true` and displays a **Demo data** badge. No figure on the site claims to be real community activity.

### Email confirmation

Supabase email confirmation is ON by default. New sign-ups receive a confirmation link that returns through `/auth/callback`. Sign-up and login are server actions that set the v0 redirect proxy (`NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL`) when present. The seeded demo accounts are pre-confirmed through the Supabase Admin API.

---

## 4. Security model

**Defence in depth — three layers:**

1. **Postgres RLS + column grants + triggers** (`supabase/migrations/0002_rls.sql`, `0001_schema.sql`)
   - Private rows (`support_requests`, `notifications`, `saved_initiatives`, `documents`) are visible only to their owner or an admin.
   - Unapproved initiatives are never publicly selectable. Inserts from organisations are forced to `status = 'pending'`, `created_by = auth.uid()` and **verified** organisation ownership by trigger.
   - `profiles.role` cannot be changed by users: the `authenticated` role only has column-level `UPDATE` on `full_name, phone, city, locale`, and a trigger rejects any role change outside an admin workflow (`admin_set_user_role`, audited).
   - Funding is **RPC-only**: clients can call `create_donation_pledge` (creates `status = 'pledged'`), never insert into `donations`. `record_verified_donation` is executable only by `service_role`; `admin_verify_donation` requires `is_admin()` and writes a ledger receipt.
   - Reviews and declarations on the webhook are idempotent and require amount + currency match.
   - `log_audit`/`notify_user` are not executable by clients; audit triggers capture sensitive row changes.
2. **Server actions** re-check session, role and pure RBAC rules (`lib/rbac.ts`) and validate input with zod before touching the database. Service-role credentials are used only in the webhook route.
3. **Request hardening** — security headers in `next.config.ts` (nosniff, HSTS, referrer policy, frame options, permissions policy), rate limits on login, signup, contact, support requests and pledges, upload validation (MIME allow-list, 5 MB cap, UUID paths under `${userId}/`).

**Storage:** private `documents` bucket; policies restrict objects to the owner's `auth.uid()` folder (admins can read). Files are downloaded only through authorised, server-side flows; no public URLs are stored.

**Payments:** no card fields exist in the UI or schema. Public fundraising is switched off (`platform_settings.fundraising_enabled = false`). The Donate page explains the process and allows **non-transactional pledges** only, clearly labelled "No payment has been collected".

### Webhook contract (when a gateway is configured)

Set `PAYMENT_PROVIDER` (e.g. `razorpay`), `PAYMENT_WEBHOOK_SECRET` (16+ chars), optional `PAYMENT_SIGNATURE_HEADER` (default `x-annai-signature`).

`POST /api/payments/webhook` with body:

```json
{
  "event": "payment.captured",
  "donation_id": "<uuid>",
  "payment_id": "pay_123456",
  "amount": 1500,
  "currency": "INR"
}
```

Signature = hex HMAC-SHA256 of the raw request body using `PAYMENT_WEBHOOK_SECRET` (an optional `sha256=` prefix is accepted). The route verifies the signature in constant time, rejects unknown donation states, checks amount and currency against the stored record, marks the donation `verified`, and appends a receipt row to `donation_records`. `payment.failed` / `payment.refunded` events update the record without creating receipts. Unconfigured deployments return **503**, so verification can never be bypassed.

**Before activating real fundraising**, complete the legal structure, eligibility review, gateway agreement and applicable Indian donation regulations review; then set `fundraising_enabled = true`, wire your gateway's checkout and point its webhook here.

---

## 5. Database design

Core tables: `profiles`, `organizations`, `initiatives`, `support_requests`, `donations`, `donation_records`, `categories`, `documents`, `reports`, `notifications`, `audit_logs`, plus `saved_initiatives`, `contact_messages`, `platform_settings`, `rate_limits` and the aggregate view `initiative_funding` (no PII).

Run migrations with `npm run db:apply` (uses `POSTGRES_URL_NON_POOLING`, records applied files in `app_private.app_migrations`). The migrations are also mirrored in `supabase/migrations/` so they can be run through the Supabase SQL editor or MCP.

---

## 6. Localisation

- Locale is stored in the `annai_locale` cookie and mirrored to `profiles.locale`.
- `lib/i18n/en.ts` and `lib/i18n/ta.ts` hold the full interface dictionary with an enforced key parity test.
- Bilingual database columns (`*_en`, `*_ta`) are selected with `pick(locale, …)`.
- `Noto Sans Tamil` is loaded as a fallback face so Tamil renders correctly alongside the Latin display/body fonts.

---

## 7. Testing & quality

```bash
npm run test        # vitest: schemas, payment signatures, RBAC, uploads, i18n parity
npm run typecheck   # next typegen + tsc --noEmit
npm run lint        # eslint
npm run build       # production build
```

Covered behaviours include: users cannot read another user's private request (RLS + RBAC rules), unapproved initiatives never appear publicly, non-admins cannot reach admin functions, and payment records cannot be fabricated from the browser (RPC-only writes, service-role-only verification, signed webhooks). Additional manual QA: role-by-role walkthrough with the demo accounts, responsive checks at mobile and desktop widths, English/Tamil switching.

---

## 8. Deployment (Vercel + Supabase)

1. Push the repository and import it into Vercel (or use **Publish** in v0).
2. Attach the Supabase integration — it injects `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and Postgres URLs.
3. If deploying to a fresh Supabase project, run `npm run db:apply` against its `POSTGRES_URL_NON_POOLING`, then optionally `npm run seed`.
4. In Supabase Auth → URL configuration, add the production domain (and `https://<preview>`) to the allowed redirect URLs; the confirmation link returns to `/auth/callback`.
5. Optional: set `PAYMENT_*` variables and `DEMO_SEED_PASSWORD` in Vercel project settings.
6. Deploy. The MVP runs on Vercel serverless/edge with Supabase as the backend; no other services are required.

For the full go-live sequence — demo-data purge, first real admin, Supabase auth/URL/SMTP settings, production smoke tests and the fundraising activation gate — use **[docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md)**.

---

## 9. Roadmap hooks

The architecture anticipates: real gateway checkout, email/SMS notifications, additional districts, downloadable report PDFs, and more assistance categories — all additive to the current schema and RLS model.
