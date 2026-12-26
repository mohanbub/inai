// Removes the four demo accounts and every DEMO DATA record created by
// scripts/seed.mjs. Dry-run by default; pass --execute to mutate.
//
// Aborts instead of touching records that are not flagged is_demo and would
// be lost — inspect those manually before re-running.
//
// Usage:
//   node scripts/purge-demo.mjs              # show what would be removed
//   node scripts/purge-demo.mjs --execute    # remove demo accounts and data
import dotenv from "dotenv";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";
import { DEMO_EMAILS } from "./demo-accounts.mjs";

dotenv.config({ path: ".env.development.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
const DB_URL = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;

if (!SUPABASE_URL || !SERVICE_KEY || !DB_URL) {
  throw new Error("Supabase credentials are not configured in the environment");
}

const execute = process.argv.includes("--execute");
const parsedUrl = new URL(DB_URL);
parsedUrl.searchParams.delete("sslmode");

const pool = new pg.Pool({
  connectionString: parsedUrl.toString(),
  ssl: DB_URL.includes("localhost") ? false : { rejectUnauthorized: false },
});

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const DEMO_EMAIL_LIST = DEMO_EMAILS.map((email) => email.toLowerCase());

async function collectPlan(client) {
  const demoUsers = (
    await client.query(
      "select id, email from auth.users where lower(email) = any($1::text[]) order by email",
      [DEMO_EMAIL_LIST],
    )
  ).rows;
  const userIds = demoUsers.map((user) => user.id);

  const ids = async (sql, params = [userIds]) =>
    (await client.query(sql, params)).rows.map((row) => row.id);

  const orgIds = await ids(
    "select id from public.organizations where is_demo or owner_id = any($1::uuid[])",
  );
  const initiativeIds = await ids(
    "select id from public.initiatives where is_demo or created_by = any($1::uuid[])",
  );
  const donationIds = await ids(
    "select id from public.donations where is_demo or donor_id = any($1::uuid[])",
  );
  const reportIds = await ids(
    "select id from public.reports where is_demo or created_by = any($1::uuid[])",
  );
  const requestIds = await ids(
    "select id from public.support_requests where user_id = any($1::uuid[])",
  );
  const documentIds = await ids(
    `select id from public.documents
      where owner_id = any($1::uuid[])
         or organization_id = any($2::uuid[])
         or initiative_id = any($3::uuid[])
         or support_request_id = any($4::uuid[])`,
    [userIds, orgIds, initiativeIds, requestIds],
  );
  const recordIds = await ids(
    `select id from public.donation_records
      where donation_id = any($2::uuid[]) or recorded_by = any($1::uuid[])`,
    [userIds, donationIds],
  );
  const savedIds = await ids(
    `select user_id::text || ':' || initiative_id::text as id from public.saved_initiatives
      where user_id = any($1::uuid[]) or initiative_id = any($2::uuid[])`,
    [userIds, initiativeIds],
  );
  const notificationIds = await ids(
    "select id from public.notifications where user_id = any($1::uuid[])",
  );
  const auditIds = await ids(
    `select id from public.audit_logs
      where actor_id = any($1::uuid[]) or entity_id = any($2::text[])`,
    [
      userIds,
      [...userIds, ...orgIds, ...initiativeIds, ...donationIds, ...reportIds, ...requestIds],
    ],
  );

  // Records that are NOT flagged as demo but would be removed with the demo
  // accounts. Those need a human decision, so the purge refuses to guess.
  const blockers = (
    await client.query(
      `select 'initiative' as kind, id::text, title_en as label
         from public.initiatives
        where not is_demo and (created_by = any($1::uuid[]) or reviewed_by = any($1::uuid[]))
       union all
       select 'organization', id::text, name
         from public.organizations
        where not is_demo and (owner_id = any($1::uuid[]) or verified_by = any($1::uuid[]))
       union all
       select 'donation', id::text, reference_code
         from public.donations
        where not is_demo and (donor_id = any($1::uuid[]) or verified_by = any($1::uuid[]))
       union all
       select 'report', id::text, title_en
         from public.reports
        where not is_demo and created_by = any($1::uuid[])`,
      [userIds],
    )
  ).rows;

  const remainingAdmins = (
    await client.query(
      "select count(*)::int as n from public.profiles where role = 'admin' and not (id = any($1::uuid[]))",
      [userIds],
    )
  ).rows[0].n;

  const storagePaths = (
    await client.query(
      "select name from storage.objects where bucket_id = 'documents' and owner = any($1::uuid[])",
      [userIds],
    )
  ).rows.map((row) => row.name);

  return {
    demoUsers,
    userIds,
    tables: [
      ["profiles", userIds.length],
      ["organizations", orgIds.length],
      ["initiatives", initiativeIds.length],
      ["donations", donationIds.length],
      ["donation_records", recordIds.length],
      ["reports", reportIds.length],
      ["support_requests", requestIds.length],
      ["documents", documentIds.length],
      ["saved_initiatives", savedIds.length],
      ["notifications", notificationIds.length],
      ["audit_logs", auditIds.length],
      ["storage objects", storagePaths.length],
    ],
    ids: {
      userIds,
      orgIds,
      initiativeIds,
      donationIds,
      reportIds,
      requestIds,
      documentIds,
      recordIds,
      auditIds,
    },
    storagePaths,
    blockers,
    remainingAdmins,
  };
}

async function purge(client, plan) {
  const { userIds, orgIds, initiativeIds, donationIds, reportIds, requestIds, auditIds } =
    plan.ids;

  await client.query("begin");
  try {
    await client.query(
      `delete from public.donation_records
        where donation_id = any($2::uuid[]) or recorded_by = any($1::uuid[])`,
      [userIds, donationIds],
    );
    await client.query(
      "delete from public.donations where is_demo or donor_id = any($1::uuid[])",
      [userIds],
    );
    await client.query("delete from public.reports where is_demo", []);
    await client.query(
      `delete from public.documents
        where owner_id = any($1::uuid[])
           or organization_id = any($2::uuid[])
           or initiative_id = any($3::uuid[])
           or support_request_id = any($4::uuid[])`,
      [userIds, orgIds, initiativeIds, requestIds],
    );
    await client.query(
      `delete from public.saved_initiatives
        where user_id = any($1::uuid[]) or initiative_id = any($2::uuid[])`,
      [userIds, initiativeIds],
    );
    await client.query(
      "delete from public.notifications where user_id = any($1::uuid[])",
      [userIds],
    );
    await client.query(
      "delete from public.support_requests where user_id = any($1::uuid[])",
      [userIds],
    );
    await client.query("delete from public.initiatives where is_demo", []);
    await client.query("delete from public.organizations where is_demo", []);
    await client.query(
      `delete from public.audit_logs
        where actor_id = any($1::uuid[]) or entity_id = any($2::text[])`,
      [
        userIds,
        [...userIds, ...orgIds, ...initiativeIds, ...donationIds, ...reportIds, ...requestIds],
      ],
    );

    // Clear any remaining attribution to demo accounts.
    await client.query(
      "update public.organizations set verified_by = null where verified_by = any($1::uuid[])",
      [userIds],
    );
    await client.query(
      "update public.initiatives set reviewed_by = null where reviewed_by = any($1::uuid[])",
      [userIds],
    );
    await client.query(
      "update public.support_requests set reviewed_by = null where reviewed_by = any($1::uuid[])",
      [userIds],
    );
    await client.query(
      "update public.donations set verified_by = null where verified_by = any($1::uuid[])",
      [userIds],
    );
    await client.query(
      "update public.platform_settings set updated_by = null where updated_by = any($1::uuid[])",
      [userIds],
    );
    await client.query(
      "update public.audit_logs set actor_id = null where actor_id = any($1::uuid[])",
      [userIds],
    );
    await client.query("delete from public.profiles where id = any($1::uuid[])", [userIds]);

    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  }

  const failures = [];
  for (const user of plan.demoUsers) {
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) failures.push(`${user.email}: ${error.message}`);
  }

  if (plan.storagePaths.length > 0) {
    const { error } = await admin.storage.from("documents").remove(plan.storagePaths);
    if (error) failures.push(`storage: ${error.message}`);
  }

  return failures;
}

async function main() {
  const client = await pool.connect();
  try {
    const plan = await collectPlan(client);

    console.log(execute ? "PURGE MODE" : "DRY RUN (pass --execute to remove)");
    console.log(`\nDemo accounts found: ${plan.demoUsers.length}`);
    for (const user of plan.demoUsers) console.log(`  ${user.email}`);

    console.log("\nRecords to remove:");
    for (const [table, count] of plan.tables) {
      console.log(`  ${table.padEnd(20)} ${count}`);
    }

    if (plan.blockers.length > 0) {
      console.error("\nAborted: non-demo records reference demo accounts:");
      for (const row of plan.blockers) {
        console.error(`  ${row.kind} ${row.id} (${row.label})`);
      }
      console.error("Reassign or remove those records, then re-run.");
      process.exitCode = 1;
      return;
    }

    if (!execute) {
      console.log(
        plan.remainingAdmins === 0
          ? "\nWarning: no admin account would remain. Create a real admin before going live."
          : `\nAdmins remaining after purge: ${plan.remainingAdmins}`,
      );
      return;
    }

    const failures = await purge(client, plan);
    if (failures.length > 0) {
      console.error("\nSome auth/storage deletions failed:");
      for (const failure of failures) console.error(`  ${failure}`);
      process.exitCode = 1;
      return;
    }

    console.log("\nDemo accounts and DEMO DATA removed.");
    if (plan.remainingAdmins === 0) {
      console.log(
        "No admin account remains. Promote a real account after sign-up:\n" +
          "  select set_config('annai.privileged', 'on', true);\n" +
          "  update public.profiles set role = 'admin' where id = '<user-id>';",
      );
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
