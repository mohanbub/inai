import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

function createEnv() {
  const storage = new Map();
  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
    clear: () => storage.clear(),
  };
  const ctx = {
    window: {},
    localStorage,
    crypto: webcrypto,
    TextEncoder,
    URLSearchParams,
    console,
    location: { href: "http://localhost/", search: "" },
    document: {
      documentElement: { lang: "en" },
      body: { dataset: {} },
      getElementById: () => null,
      querySelectorAll: () => [],
      dispatchEvent: () => {},
    },
    setTimeout,
    CustomEvent: class CustomEvent {},
  };
  ctx.window = ctx;
  for (const file of ["config.js", "i18n.js", "store.js", "db.js", "ui.js", "pages-public.js", "pages-app.js"]) {
    runInNewContext(readFileSync(`assets/${file}`, "utf8"), ctx, { filename: file });
  }
  return ctx;
}

test("English and Tamil dictionaries have complete key parity", () => {
  const { en, ta } = createEnv().INAI_I18N;
  const keys = (obj, prefix = "") =>
    Object.entries(obj).flatMap(([k, v]) =>
      v && typeof v === "object" ? keys(v, prefix ? `${prefix}.${k}` : k) : [prefix ? `${prefix}.${k}` : k],
    );
  assert.deepEqual(keys(ta).sort(), keys(en).sort());
  assert.equal(en.brand.tagline, "Connecting People. Creating Impact.");
});

test("UI escaping prevents HTML injection", () => {
  const { esc } = createEnv().INAI_UI;
  assert.equal(esc('<img src=x onerror="alert(1)">'), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});

test("demo mode enforces roles, privacy, and the full moderation workflow", async () => {
  const ctx = createEnv();
  const db = ctx.INAI_DB;
  assert.equal(await db.init(), "demo");

  const stats = await db.getStats();
  assert.equal(stats.verifiedOrganizations, 1);
  assert.equal(stats.approvedInitiatives, 2);

  await assert.rejects(() => db.login({ email: "resident@local.inai", password: "wrong" }), /Invalid email or password/);
  const resident = await db.login("resident@local.inai", "Resident@12345");
  assert.equal(resident.role, "user");

  const created = await db.createRequest({
    title: "Tamil books for village children",
    description: "Our reading group needs age-appropriate Tamil story books.",
    category: "education", urgency: "medium", district: "Tiruvannamalai",
    location_detail: "Private address", needed_by: null, privacy_level: "limited",
  });
  assert.equal(created.status, "open");
  assert.equal((await db.listMyRequests()).some((r) => r.id === created.id), true);
  assert.equal((await db.listPublicRequests()).some((r) => r.id === created.id), false);
  await assert.rejects(() => db.listAllRequests(), /Administrator access required/);

  const admin = await db.login("admin@local.inai", "Admin@12345");
  assert.equal(admin.role, "admin");
  const reviewed = await db.updateRequestStatus(created.id, { status: "in_review", admin_notes: "Checking with volunteers" });
  assert.equal(reviewed.admin_notes, "Checking with volunteers");

  const approved = await db.setInitiativeStatus("66666666-6666-4666-8666-666666666663", "approved", "Approved");
  assert.equal(approved.status, "approved");
  assert.equal((await db.listPublicInitiatives()).some((i) => i.id === approved.id), true);

  await assert.rejects(() => db.changeRole(admin.id, "user"), /Cannot demote an administrator/);
  await db.logout();
  assert.equal(await db.actor(), null);
});

test("all HTML shells exist and load the shared assets", () => {
  const htmlFiles = readdirSync(".").filter((f) => f.endsWith(".html"));
  assert.ok(htmlFiles.length >= 30, `expected 30+ HTML pages, got ${htmlFiles.length}`);
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    assert.match(html, /<link rel="stylesheet" href="assets\/styles\.css"/, file);
    assert.match(html, /src="assets\/pages\.js"/, file);
    assert.match(html, /id="header"/, file);
    assert.match(html, /id="footer"/, file);
  }
  assert.equal(existsSync(".nojekyll"), true);
  assert.equal(existsSync("logo.svg"), true);
  assert.equal(existsSync("favicon.ico"), true);
  const home = readFileSync("index.html", "utf8");
  assert.match(home, /data-i18n="brand\.tagline"/);
  assert.match(home, /id="featuredInitiatives"/);
  assert.match(home, /id="openRequests"/);

  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const ref = match[1].split("?")[0].split("#")[0];
      if (!ref || ref.startsWith("http") || ref.startsWith("mailto:")) continue;
      assert.equal(existsSync(ref), true, `${file} references missing ${ref}`);
    }
  }
});
