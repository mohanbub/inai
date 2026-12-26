# Bootstrap the first real administrator

ANNAI ships with four demo accounts. The demo admin is **not** a production
administrator. This guide creates the first real admin safely, after the demo
accounts have been removed and before the platform opens to the public.

Use it in two situations only:

- **First launch** — right after `npm run demo:purge -- --execute`, when the
  platform has zero administrators.
- **Recovery** — when no administrator can sign in any more.

Every other role change goes through the admin dashboard
(`/dashboard/admin/users`), where the superuser-only `admin_set_user_role`
RPC enforces the rules.

---

## Prerequisites

1. The production app is deployed and pointing at the production Supabase
   project (all `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_*` and `POSTGRES_*`
   variables come from the Vercel project).
2. Demo accounts are gone:
   ```bash
   npm run demo:purge -- --execute   # targets whatever env is loaded
   ```
   If you skipped the purge, do it now — a leftover `admin@annai-demo.org`
   with a known password would be a back door.
3. You can run a command locally with the **production** `POSTGRES_URL_NON_POOLING`
   and `NEXT_PUBLIC_SUPABASE_URL` exported. For example:
   ```bash
   vercel env pull .env.production.local --environment=production
   set -a; . ./.env.production.local; set +a
   ```
   Never commit that file.

---

## Step 1 — Create the real account through the site

1. Open the production site → **Sign up** (`/auth/sign-up`).
2. Use an email on the organisation's own domain that is monitored by the
   person who will be the primary admin (for example
   `admin@yourorg.org`) — not a personal throwaway address.
3. Pick a long, unique password from a password manager.
4. Click the confirmation email so the address is verified. The account now
   exists with role `user`; it cannot open any admin page yet.

> The script refuses accounts whose email is not confirmed, so an unverified
> address can never be promoted.

## Step 2 — Promote the account

With the production environment loaded in your shell:

```bash
npm run admin:promote -- admin@yourorg.org
```

The script:

- prints the Supabase project it is about to change — check it is your
  production project, not a preview;
- refuses demo addresses (`@annai-demo.org`);
- verifies the account exists and its email is confirmed;
- sets `profiles.role = 'admin'` inside a transaction using the same
  privilege guard as the admin RPC;
- reports how many admins exist afterwards.

Expected output:

```
Target Supabase project: <project-ref>
Promoted admin@yourorg.org to administrator (1 admin(s) now).
```

The role change is recorded automatically in `audit_logs`
(`entity_type = 'profiles'`, `action = 'UPDATE'`, `actor_role = 'system'`).

### Alternative: Supabase SQL editor

If you prefer not to run the script, the same change in the Supabase dashboard
→ SQL Editor:

```sql
begin;
select set_config('annai.privileged', 'on', true);
update public.profiles
   set role = 'admin'
 where id = (
   select id from auth.users
    where lower(email) = lower('admin@yourorg.org')
      and email_confirmed_at is not null
 );
commit;
```

Confirm the row count is `1` before committing.

## Step 3 — Verify and add a second admin

1. Sign in as the new admin and open `/dashboard/admin`. The overview,
   initiative review, organisations, users and audit log pages must load.
2. Have a **second** trusted person sign up and confirm their email, then add
   them from **Admin → Users** (or promote with the script).
3. Two admins means one can lock out or leave without stranding the platform:
   admins cannot change their own role (`admin_set_user_role` rejects it), so a
   second admin is required to demote, suspend or remove the first.

## Ongoing admin management

| Task | Where |
| --- | --- |
| Promote or demote another user | `/dashboard/admin/users` (as an admin) |
| Your own role | Ask another admin — self-changes are rejected |
| Review who changed what | `/dashboard/admin/audit` |
| Remove a compromised admin | Another admin demotes them from Users, then rotate credentials |

## Recovery when no admin can sign in

1. Confirm the account still exists and its email is verified in Supabase →
   Authentication → Users.
2. If it does not, create a new account through the site and confirm it.
3. Re-run `npm run admin:promote -- <that-email>` with production credentials.
4. Review `/dashboard/admin/audit` for unexpected role changes before
   continuing.

## Security checklist

- [ ] `npm run demo:purge` reported all demo accounts and DEMO DATA removed.
- [ ] At least two real admin accounts exist, each with its own confirmed
      mailbox and unique password in a password manager.
- [ ] No `@annai-demo.org` account appears in Authentication → Users.
- [ ] Supabase email confirmation is ON and SMTP sending works (Authentication
      → Providers → Email).
- [ ] Production env vars live only in Vercel; `.env*.local` files are never
      committed.
- [ ] First admin has reviewed `/dashboard/admin/audit` and the default
      `platform_settings` (fundraising stays disabled until payment gateway
      configuration and legal review are complete — see README).
