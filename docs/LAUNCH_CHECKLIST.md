# ANNAI launch checklist

Work top to bottom. Items in **bold** block the launch; the rest should be done
before inviting the public. Related guides: [ADMIN_BOOTSTRAP.md](ADMIN_BOOTSTRAP.md)
and [README](../README.md) (sections 3, 4, 8).

## 1. Before you publish

- [ ] `npm ci && npm run test && npm run lint && npm run typecheck && npm run build` all pass on the branch to ship.
- [ ] The open PR has been reviewed and merged; production branch is `main`.
- [ ] No secrets are committed (`git grep -nE "SUPABASE_SERVICE|PAYMENT_|POSTGRES_PASSWORD"` returns only code references, never values). `.env*.local` files are ignored.
- [ ] Mobile (360 px) and desktop layouts checked on the pages you changed; English and Tamil both render.

## 2. Supabase (production project)

- [ ] The Supabase integration is attached to the Vercel project; Vercel production env has `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `POSTGRES_URL_NON_POOLING`.
- [ ] **Migrations applied** to the production database: `npm run db:apply` with the production `POSTGRES_URL_NON_POOLING`. Creates 15 tables, RLS policies, triggers, functions, the private `documents` bucket and default `platform_settings`.
- [ ] **Auth → URL Configuration**: Site URL is the production origin; Redirect URLs include `https://<your-domain>/auth/callback` (plus any preview domains you use).
- [ ] **Auth → Email**: Confirm email is ON; custom SMTP is configured. Supabase's built-in SMTP is rate-limited and not suitable for public sign-up or password resets.
- [ ] Auth → Users contains no `@annai-demo.org` accounts (see step 3).
- [ ] Storage → `documents` bucket exists and is private.
- [ ] Supabase backups / point-in-time recovery enabled, and the recovery window is written down.

## 3. Remove demo data and bootstrap the real admin

Run these with **production** credentials loaded in your shell (see
[ADMIN_BOOTSTRAP.md](ADMIN_BOOTSTRAP.md#prerequisites) for `vercel env pull`).

- [ ] `npm run demo:purge` — dry run lists only the 4 demo accounts and demo rows.
- [ ] `npm run demo:purge -- --execute` — removes demo accounts, demo content, their audit logs and storage objects. Categories and platform settings stay.
- [ ] Verify: Authentication → Users shows 0 `@annai-demo.org` users; public pages show no **Demo data** badge and no initiatives.
- [ ] Primary admin signs up on the production site (`/auth/sign-up`) with a monitored organisation mailbox and confirms the email.
- [ ] `npm run admin:promote -- admin@yourorg.org` — check the printed Supabase project reference is production. The account lands on `/dashboard/admin` and the audit log shows the role update.
- [ ] A **second** trusted admin is added from **Admin → Users** (admins cannot change their own role, so one admin is a single point of failure).
- [ ] Placeholder contact details replaced (contact page reads `platform_settings`):

```sql
begin;
update public.platform_settings set value = to_jsonb('admin@yourorg.org'::text)   where key = 'contact_email';
update public.platform_settings set value = to_jsonb('+91 00000 00000'::text)      where key = 'contact_phone';
update public.platform_settings set value = to_jsonb('Your office address'::text) where key = 'contact_address';
update public.platform_settings set value = to_jsonb('Your district'::text)       where key = 'pilot_district';
commit;
```

## 4. Deploy to Vercel

- [ ] Vercel project is connected to the GitHub repository with **Publish** / production deployment on `main`.
- [ ] Production environment variables show the Supabase values; no `DEMO_SEED_PASSWORD` and no `PAYMENT_*` values for launch.
- [ ] Custom domain attached and HTTPS active (if you have one).
- [ ] Security headers present on the production URL:

```bash
curl -sI https://<your-domain> | grep -iE 'strict-transport|x-content-type|x-frame|referrer-policy|permissions-policy'
```

## 5. Post-deploy walkthrough (on the production URL)

- [ ] Public pages in English and Tamil: home, about, initiatives (empty state), transparency (empty state), contact, donate.
- [ ] `/donate` shows fundraising as not yet active; any pledge is labelled "No payment has been collected".
- [ ] Contact form saves a message that appears under **Admin → Messages**.
- [ ] Signed-out visitors are redirected from `/dashboard` to `/auth/login`; a normal user is refused `/dashboard/admin`.
- [ ] Organisation journey: sign up → register organisation → admin verifies → submit initiative → admin approves → visible publicly.
- [ ] Delete the test user, test organisation and test initiative afterwards so the platform launches clean; confirm the audit log has no surprises.
- [ ] Payments webhook fails closed while unconfigured: `curl -s -o /dev/null -w "%{http_code}\n" -X POST https://<your-domain>/api/payments/webhook` returns `503`.
- [ ] Vercel runtime logs and Supabase logs are clean for the walkthrough.

## 6. Fundraising activation (only when legally ready)

Do **not** enable fundraising at launch. Read the README sections on payments
and legal review first.

- [ ] Legal structure, organisation eligibility and applicable Indian donation regulations reviewed.
- [ ] Gateway account approved and checkout wired to create a `pledged` donation.
- [ ] `PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET` (16+ chars), optional `PAYMENT_GATEWAY_API_KEY` and `PAYMENT_SIGNATURE_HEADER` set in Vercel production.
- [ ] Gateway webhook points to `https://<your-domain>/api/payments/webhook`; a signed test payment marks the donation `verified` and writes one receipt row to `donation_records`.
- [ ] Replayed webhook creates no duplicate receipt; wrong amount or currency is rejected.
- [ ] Only then set `fundraising_enabled = true` and confirm the `/donate` page updates.

```sql
update public.platform_settings set value = 'true'::jsonb where key = 'fundraising_enabled';
```

## 7. First 48 hours

- [ ] Someone owns monitoring: Vercel deployments/logs, Supabase Auth and database alerts, **Admin → Messages** and **Admin → Support requests**.
- [ ] First transparency report published once real activity exists.
- [ ] Response times / moderation duty agreed for initiatives, organisations and support requests.
- [ ] Backup restore path tested once in a staging copy.
