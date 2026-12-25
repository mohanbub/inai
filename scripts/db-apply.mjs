// Applies SQL files from supabase/migrations in filename order.
// Usage: node scripts/db-apply.mjs [--reset]
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.development.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

const url = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!url) throw new Error("POSTGRES_URL_NON_POOLING is not set");

const parsed = new URL(url);
parsed.searchParams.delete("sslmode");

const client = new pg.Client({
  connectionString: parsed.toString(),
  ssl: url.includes("localhost") ? false : { rejectUnauthorized: false },
});

const migrationsDir = path.resolve("supabase/migrations");

async function main() {
  await client.connect();
  await client.query(`
    create schema if not exists app_private;
    revoke all on schema app_private from anon, authenticated;
    create table if not exists app_private.app_migrations (
      filename text primary key,
      applied_at timestamptz not null default now()
    );
  `);
  const applied = new Set(
    (await client.query("select filename from app_private.app_migrations")).rows.map((r) => r.filename)
  );
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) {
      console.log(`skip  ${file}`);
      continue;
    }
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("insert into app_private.app_migrations(filename) values ($1)", [file]);
      await client.query("commit");
      console.log(`apply ${file}`);
    } catch (error) {
      await client.query("rollback");
      console.error(`FAILED ${file}: ${error.message}`);
      if (error.position) {
        const pos = Number(error.position);
        console.error("near:", sql.slice(Math.max(0, pos - 200), pos + 120));
      }
      process.exitCode = 1;
      return;
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.end());
