// Promotes one existing, email-confirmed account to administrator.
// Use it only to create the FIRST real admin after the demo accounts are
// removed, or to recover when no admin can sign in. Day-to-day role changes
// belong in /dashboard/admin/users.
//
// Usage:
//   npm run admin:promote -- name@yourorg.org
//
// Run it with the credentials of the environment you intend to change.
// See docs/ADMIN_BOOTSTRAP.md.
import dotenv from "dotenv";
import pg from "pg";
import { DEMO_EMAILS } from "./demo-accounts.mjs";

dotenv.config({ path: ".env.development.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

const DB_URL = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;

if (!DB_URL || !SUPABASE_URL) {
  throw new Error("Supabase credentials are not configured in the environment");
}

const email = process.argv
  .slice(2)
  .find((arg) => !arg.startsWith("--"))
  ?.trim()
  .toLowerCase();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin:promote -- name@yourorg.org");
  process.exit(1);
}

if (DEMO_EMAILS.includes(email)) {
  console.error("Refusing to promote a demo account. Use a real account.");
  process.exit(1);
}

const target = SUPABASE_URL.replace(/^https?:\/\//, "").split(".")[0];
console.log(`Target Supabase project: ${target}`);

const parsedUrl = new URL(DB_URL);
parsedUrl.searchParams.delete("sslmode");

const pool = new pg.Pool({
  connectionString: parsedUrl.toString(),
  ssl: DB_URL.includes("localhost") ? false : { rejectUnauthorized: false },
});

async function main() {
  const client = await pool.connect();
  try {
    const user = (
      await client.query(
        "select id, email, email_confirmed_at, last_sign_in_at from auth.users where lower(email) = $1",
        [email],
      )
    ).rows[0];

    if (!user) {
      console.error(
        `No account found for ${email}. Sign up at /auth/sign-up and confirm the email first.`,
      );
      process.exitCode = 1;
      return;
    }
    if (!user.email_confirmed_at) {
      console.error(
        `${email} has not confirmed its email yet. Confirm it (Supabase → Authentication → Users, or the sign-up link) and re-run.`,
      );
      process.exitCode = 1;
      return;
    }

    const current = (
      await client.query("select role from public.profiles where id = $1", [user.id])
    ).rows[0];

    if (current?.role === "admin") {
      console.log(`${email} is already an administrator. Nothing to change.`);
      return;
    }

    await client.query("begin");
    try {
      await client.query("select set_config('annai.privileged', 'on', true)");
      await client.query(
        `insert into public.profiles (id, full_name, role)
         values ($1, split_part($2, '@', 1), 'admin')
         on conflict (id) do update set role = 'admin'`,
        [user.id, email],
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }

    const admins = (
      await client.query("select count(*)::int as n from public.profiles where role = 'admin'")
    ).rows[0].n;

    console.log(`Promoted ${email} to administrator (${admins} admin(s) now).`);
    console.log(
      "Next: sign in and open /dashboard/admin. Add a second admin from the Users page " +
        "so no single account is the only way back in.",
    );
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
