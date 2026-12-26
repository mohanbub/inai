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
    localStorage,
    crypto: webcrypto,
    TextEncoder,
    URLSearchParams,
    console,
    location: { href: "http://localhost/", search: "" },
    document: {
      documentElement: { lang: "en" }, body: { dataset: {} },
      getElementById: () => null, querySelectorAll: () => [], dispatchEvent: () => {},
    },
    setTimeout,
    CustomEvent: class CustomEvent {},
  };
  ctx.window = ctx;
  for (const file of ["config.js", "i18n.js", "seed.js", "store.js", "db.js", "ui.js", "pages-public.js", "pages-app.js"]) {
    runInNewContext(readFileSync(`assets/${file}`, "utf8"), ctx, { filename: file });
  }
  return ctx;
}

test("original MVP English/Tamil dictionaries have complete key parity", () => {
  const { en, ta } = createEnv().INAI_I18N;
  assert.equal(Object.keys(en).length, 527);
  assert.deepEqual(Object.keys(ta).sort(), Object.keys(en).sort());
  assert.equal(en["app.tagline"], "Technology for Community. Impact for Everyone.");
});

test("static demo seed matches the original MVP seed", () => {
  const seed = createEnv().INAI_SEED;
  assert.equal(seed.categories.length, 6);
  assert.equal(seed.organizations.length, 2);
  assert.equal(seed.initiatives.length, 6);
  assert.equal(seed.donations.length, 6); // 5 verified + 1 non-transactional pledge
  assert.equal(seed.reports.length, 2);
  assert.equal(seed.users.length, 4);
  assert.ok(seed.initiatives.every((i) => i.is_demo === true && i.status === "published"));
  assert.ok(seed.organizations.every((o) => o.is_demo === true && o.status === "verified"));
  assert.equal(seed.donations.filter((d) => d.status === "pledged").length, 1);
});

test("UI escaping prevents HTML injection", () => {
  const { esc } = createEnv().INAI_UI;
  assert.equal(esc('<img src=x onerror="alert(1)">'), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});

test("demo mode enforces roles, support workflow, verification and non-transactional pledges", async () => {
  const ctx = createEnv();
  const db = ctx.INAI_DB;
  assert.equal(await db.init(), "demo");

  const stats = await db.getStats();
  assert.equal(stats.initiatives, 6);
  assert.equal(stats.organizations, 2);
  assert.equal(stats.reports, 2);

  await assert.rejects(() => db.login("user@inai-demo.org", "wrong"), /Invalid email or password/);
  const user = await db.login("user@inai-demo.org", ctx.INAI_CONFIG.demoPassword);
  assert.equal(user.role, "user");

  await assert.rejects(() => db.listAllRequests(), /common.notAuthorized/);
  const request = await db.createSupportRequest({
    requester_name: "Kavin Raj (Demo)", contact_phone: "+91 98765 00001",
    contact_email: "user@inai-demo.org", location_city: "Tiruvannamalai",
    location_district: "Tiruvannamalai", category_id: "demo-cat-1",
    title: "Notebooks for school children",
    description: "Need notebooks and workbooks for village school children.",
    amount_requested: null, consent: true,
  });
  assert.match(request.reference_code, /^ANN-SR-/);
  assert.equal(request.status, "submitted");
  assert.equal((await db.listMyRequests()).some((r) => r.id === request.id), true);

  await assert.rejects(() => db.recordPledge({ initiative_id: "demo-init-1", amount: 10, donor_name: "Test", donor_email: "t@e.com" }), /donate.min/);
  const pledge = await db.recordPledge({ initiative_id: "demo-init-1", amount: 1000, donor_name: "Test", donor_email: "t@e.com", donor_type: "individual" });
  assert.equal(pledge.status, "pledged");
  assert.equal(pledge.payment_gateway, "none");

  const admin = await db.login("admin@inai-demo.org", ctx.INAI_CONFIG.demoPassword);
  assert.equal(admin.role, "admin");
  const reviewed = await db.updateRequestStatus(request.id, "under_review", "Checking with field team");
  assert.equal(reviewed.review_notes, "Checking with field team");
  await db.setInitiativeStatus("demo-init-1", "completed", "Done");
  assert.equal((await db.getInitiativeBySlug("demo-village-library-kilpennathur")).status, "completed");

  await db.logout();
  assert.equal(await db.actor(), null);
});

test("all HTML shells load shared assets, valid i18n keys, and existing local links", () => {
  const { en } = createEnv().INAI_I18N;
  const htmlFiles = readdirSync(".").filter((f) => f.endsWith(".html"));
  assert.ok(htmlFiles.length >= 29);
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    assert.match(html, /<link rel="stylesheet" href="assets\/styles\.css"/, file);
    assert.match(html, /src="assets\/pages\.js"/, file);
    for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) {
      assert.ok(m[1] in en, `${file} uses missing i18n key ${m[1]}`);
    }
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const ref = m[1].split("?")[0].split("#")[0];
      if (!ref || ref.startsWith("http") || ref.startsWith("mailto:")) continue;
      assert.equal(existsSync(ref), true, `${file} references missing ${ref}`);
    }
  }
  assert.equal(existsSync(".nojekyll"), true);
  assert.match(readFileSync("index.html", "utf8"), /id="ledgerList"/);
});
