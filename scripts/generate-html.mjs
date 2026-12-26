// Generates the static HTML page shells from the original INAI MVP's i18n copy.
import { writeFileSync } from "node:fs";

const scripts = `
  <script src="assets/config.js"></script>
  <script src="assets/i18n.js"></script>
  <script src="assets/seed.js"></script>
  <script src="assets/store.js"></script>
  <script src="assets/db.js"></script>
  <script src="assets/ui.js"></script>
  <script src="assets/pages-public.js"></script>
  <script src="assets/pages-app.js"></script>
  <script src="assets/pages.js"></script>`;

function shell(page, title) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} | INAI</title>
  <meta name="description" content="INAI — Technology for Community. Impact for Everyone. Community support platform piloting in Tiruvannamalai, Tamil Nadu." />
  <link rel="icon" href="favicon.ico" />
  <link rel="stylesheet" href="assets/styles.css" />
</head>
<body data-page="${page}">
  <div id="header"></div>
  <main id="main"><div class="container section"><p class="muted">Loading…</p></div></main>
  <div id="footer"></div>${scripts}
</body>
</html>
`;
}

const pages = [
  ["about", "About"], ["initiatives", "Explore initiatives"], ["initiative", "Initiative"],
  ["request-support", "Request support"], ["donate", "Support an initiative"],
  ["transparency", "Transparency"], ["contact", "Contact"],
  ["login", "Sign in"], ["sign-up", "Create account"], ["sign-up-success", "Account created"],
  ["dashboard", "Dashboard"], ["dashboard-requests", "My requests"],
  ["dashboard-donations", "My support"], ["dashboard-saved", "Saved initiatives"],
  ["dashboard-notifications", "Notifications"], ["dashboard-profile", "Profile"],
  ["dashboard-organization", "Organisation"], ["dashboard-organization-initiatives", "Initiatives"],
  ["dashboard-admin", "Administration"], ["dashboard-admin-requests", "Requests"],
  ["dashboard-admin-organizations", "Organisations"], ["dashboard-admin-initiatives", "Initiatives review"],
  ["dashboard-admin-reports", "Reports"], ["dashboard-admin-donations", "Records"],
  ["dashboard-admin-users", "Users"], ["dashboard-admin-audit", "Audit log"],
  ["dashboard-admin-messages", "Messages"],
];
for (const [page, title] of pages) writeFileSync(`${page}.html`, shell(page, title));
writeFileSync("404.html", shell("not-found", "Page not found"));
writeFileSync(".nojekyll", "");

const index = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>INAI — Technology for Community. Impact for Everyone.</title>
  <meta name="description" content="INAI connects people who need community assistance with individuals and organisations ready to support them — and keeps every step on the record. Piloting in Tiruvannamalai, Tamil Nadu." />
  <link rel="icon" href="favicon.ico" />
  <link rel="stylesheet" href="assets/styles.css" />
</head>
<body data-page="home">
  <div id="header"></div>
  <main id="main">
    <section class="hero">
      <div class="container hero-inner">
        <div>
          <p class="mono muted"><span class="hero-dot"></span><span data-i18n="home.hero.eyebrow">Tiruvannamalai pilot · Tamil Nadu</span></p>
          <h1 data-i18n="home.hero.title">Technology for Community. Impact for Everyone.</h1>
          <p class="muted" style="font-size:1.08rem" data-i18n="home.hero.body">INAI connects people who need community assistance with individuals and organisations ready to support them — and keeps every step on the record.</p>
          <div class="row" style="margin-top:1.5rem">
            <a href="initiatives.html" class="btn btn-primary btn-lg" data-i18n="home.hero.primary">Explore initiatives</a>
            <a href="request-support.html" class="btn btn-outline btn-lg" data-i18n="home.hero.secondary">Request support</a>
          </div>
        </div>
        <aside class="ledger" aria-label="Public noticeboard">
          <div class="between"><h2 data-i18n="home.hero.ledgerTitle">Public noticeboard</h2><span class="mono" style="color:rgba(248,250,252,.5)">INAI</span></div>
          <p class="hint" data-i18n="home.hero.ledgerHint">The newest initiatives published on INAI.</p>
          <ul id="ledgerList"></ul>
          <a href="initiatives.html" class="ledger-footer" data-i18n="home.hero.ledgerViewAll">All initiatives</a>
        </aside>
      </div>
    </section>

    <section class="section-white">
      <div class="container section" style="display:grid;grid-template-columns:0.85fr 1.15fr;gap:3rem">
        <div><p class="eyebrow" data-i18n="home.mission.eyebrow">Why INAI exists</p>
          <h2 data-i18n="home.mission.title">Community support, recorded in the open.</h2></div>
        <div><p data-i18n="home.mission.body1">In many towns help moves quietly — a neighbour contributes, a local group organises, a family receives support. What is missing is a shared record everyone can trust.</p>
          <p data-i18n="home.mission.body2">INAI gives every request, initiative and verified contribution a clear record. Organisations submit initiatives, the INAI team verifies them, and published reports show how support was used.</p>
          <p><a href="about.html" data-i18n="nav.about">About</a> →</p></div>
      </div>
    </section>

    <section>
      <div class="container section">
        <p class="eyebrow" data-i18n="home.categories.eyebrow">Support categories</p>
        <h2 data-i18n="home.categories.title">Where INAI can help</h2>
        <p class="muted" data-i18n="home.categories.body">Requests and initiatives are organised by the kind of support involved.</p>
        <ul class="grid grid-3" id="categoryGrid" style="list-style:none;padding:0;margin-top:2rem"></ul>
      </div>
    </section>

    <section class="section-white">
      <div class="container section">
        <div class="between" style="margin-bottom:2rem">
          <div><p class="eyebrow" data-i18n="home.featured.eyebrow">Featured initiatives</p>
            <h2 data-i18n="home.featured.title">Initiatives open on INAI</h2>
            <p class="muted" data-i18n="home.featured.body">Each initiative is reviewed before it appears here.</p></div>
          <a href="initiatives.html" class="btn btn-outline" data-i18n="common.viewAll">View all</a>
        </div>
        <div class="grid grid-3" id="featuredInitiatives"></div>
      </div>
    </section>

    <section>
      <div class="container section">
        <p class="eyebrow" data-i18n="home.how.eyebrow">How INAI works</p>
        <h2 data-i18n="home.how.title">Three steps, one shared record</h2>
        <div class="grid grid-3" style="margin-top:2rem">
          ${[1, 2, 3].map((n) => `<div class="card"><span class="icon-box">0${n}</span><h3 data-i18n="home.how.step${n}.title"></h3><p class="small muted" data-i18n="home.how.step${n}.body"></p></div>`).join("")}
        </div>
      </div>
    </section>

    <section class="section-white">
      <div class="container section">
        <p class="eyebrow" data-i18n="home.transparency.eyebrow">Transparency</p>
        <h2 data-i18n="home.transparency.title">Every record can be checked.</h2>
        <p class="muted" data-i18n="home.transparency.body">INAI publishes transparency and utilisation reports, and verifies a contribution only once payment or an approved record confirms it.</p>
        <div class="grid grid-4" style="margin:2rem 0">
          <div class="card"><div class="stat-value" data-stat="initiatives">0</div><div class="stat-label" data-i18n="home.transparency.statInitiatives">Published initiatives</div></div>
          <div class="card"><div class="stat-value" data-stat="organizations">0</div><div class="stat-label" data-i18n="home.transparency.statOrganisations">Verified organisations</div></div>
          <div class="card"><div class="stat-value" data-stat="districts">0</div><div class="stat-label" data-i18n="home.transparency.statDistricts">Districts represented</div></div>
          <div class="card"><div class="stat-value" data-stat="reports">0</div><div class="stat-label" data-i18n="home.transparency.statReports">Published reports</div></div>
        </div>
        <a href="transparency.html" class="btn btn-primary" data-i18n="home.transparency.cta">Open the transparency page</a>
      </div>
    </section>

    <section>
      <div class="container section center">
        <h2 data-i18n="home.cta.title">Need support, or ready to help?</h2>
        <p class="muted" data-i18n="home.cta.body">Start a support request, or explore the initiatives already open for support in Tamil Nadu.</p>
        <div class="row" style="justify-content:center;margin-top:1.25rem">
          <a href="request-support.html" class="btn btn-primary btn-lg" data-i18n="home.cta.support">Request support</a>
          <a href="initiatives.html" class="btn btn-outline btn-lg" data-i18n="home.cta.initiatives">Explore initiatives</a>
        </div>
      </div>
    </section>
  </main>
  <div id="footer"></div>${scripts}
</body>
</html>
`;
writeFileSync("index.html", index);
console.log(`Generated ${pages.length + 3} HTML pages and .nojekyll`);
