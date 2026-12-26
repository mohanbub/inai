// Generates the static HTML page shells for GitHub Pages.
import { writeFileSync } from "node:fs";

const scripts = `
  <script src="assets/config.js"></script>
  <script src="assets/i18n.js"></script>
  <script src="assets/store.js"></script>
  <script src="assets/db.js"></script>
  <script src="assets/ui.js"></script>
  <script src="assets/pages-public.js"></script>
  <script src="assets/pages-app.js"></script>
  <script src="assets/pages.js"></script>`;

function shell(page, titleKey, description) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${description}</title>
  <meta name="description" content="INAI — Connecting People. Creating Impact. Community support and social impact across Tamil Nadu, piloting in Tiruvannamalai." />
  <link rel="icon" href="favicon.ico" />
  <link rel="stylesheet" href="assets/styles.css" />
</head>
<body data-page="${page}" data-title="${titleKey}">
  <div id="header"></div>
  <main id="main"><div class="container section"><p class="muted">Loading…</p></div></main>
  <div id="footer"></div>${scripts}
</body>
</html>
`;
}

const pages = [
  ["about", "nav.about", "About | INAI"],
  ["how-it-works", "nav.howItWorks", "How It Works | INAI"],
  ["initiatives", "nav.initiatives", "Initiatives | INAI"],
  ["initiative", "nav.initiatives", "Initiative | INAI"],
  ["volunteer", "nav.volunteer", "Volunteer | INAI"],
  ["volunteer-apply", "volunteer.applyTitle", "Volunteer Application | INAI"],
  ["organizations", "nav.organizations", "Organizations | INAI"],
  ["organization-detail", "nav.organizations", "Organization | INAI"],
  ["transparency", "nav.transparency", "Transparency | INAI"],
  ["contact", "nav.contact", "Contact | INAI"],
  ["login", "nav.login", "Sign In | INAI"],
  ["register", "nav.register", "Join INAI"],
  ["forgot-password", "auth.resetTitle", "Reset Password | INAI"],
  ["dashboard", "nav.dashboard", "Dashboard | INAI"],
  ["requests", "requests.myTitle", "My Support Requests | INAI"],
  ["request-new", "requests.newTitle", "Request Support | INAI"],
  ["request-detail", "requests.title", "Support Request | INAI"],
  ["profile", "dashboard.profile", "Profile | INAI"],
  ["organization-portal", "organizations.portalTitle", "Organization Portal | INAI"],
  ["org-initiatives", "organizations.manageInitiatives", "Manage Initiatives | INAI"],
  ["org-initiative-detail", "initiatives.editTitle", "Manage Initiative | INAI"],
  ["initiative-new", "initiatives.newTitle", "Propose Initiative | INAI"],
  ["admin", "admin.overview", "Administration | INAI"],
  ["admin-requests", "admin.requests", "Admin · Support Requests | INAI"],
  ["admin-organizations", "admin.organizations", "Admin · Organizations | INAI"],
  ["admin-initiatives", "admin.initiatives", "Admin · Initiatives | INAI"],
  ["admin-volunteers", "admin.volunteers", "Admin · Volunteers | INAI"],
  ["admin-users", "admin.users", "Admin · Users | INAI"],
  ["admin-reports", "admin.reports", "Admin · Reports | INAI"],
];

for (const [page, titleKey, title] of pages) {
  writeFileSync(`${page}.html`, shell(page, titleKey, title));
}

const index = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>INAI — Connecting People. Creating Impact.</title>
  <meta name="description" content="INAI is a Tamil Nadu community support and social-impact platform connecting people who need support with volunteers, verified NGOs, and donors. Piloting in Tiruvannamalai." />
  <link rel="icon" href="favicon.ico" />
  <link rel="stylesheet" href="assets/styles.css" />
</head>
<body data-page="home">
  <div id="header"></div>
  <main id="main">
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <span class="hero-pill">📍 <span data-i18n="brand.pilot">Piloting in Tiruvannamalai, Tamil Nadu</span></span>
          <h1 data-i18n="home.title">Together, we turn support into lasting impact.</h1>
          <p data-i18n="home.subtitle">INAI connects neighbours who need help with volunteers, verified organizations, and donors who care — starting in Tiruvannamalai and growing across Tamil Nadu.</p>
          <div class="row" style="margin-top:1.5rem">
            <a href="request-new.html" class="btn btn-emerald btn-lg" data-i18n="home.ctaPrimary">Request support</a>
            <a href="initiatives.html" class="btn btn-outline btn-lg" style="border-color:rgba(255,255,255,.25);background:rgba(255,255,255,.05);color:#fff" data-i18n="home.ctaSecondary">Explore initiatives</a>
          </div>
          <p style="margin-top:1.5rem;color:#99f6e4;font-weight:600">♥ <span data-i18n="brand.tagline">Connecting People. Creating Impact.</span></p>
        </div>
        <div class="hero-card">
          <h2 data-i18n="home.trustTitle">Built on trust and accountability</h2>
          <p style="font-size:.9rem" data-i18n="home.trustBody">Organizations are verified before publishing, progress reports are reviewed, and private request details stay protected. Donations are disabled while legal and financial frameworks are put in place.</p>
          <div class="hero-stat-grid">
            <div class="hero-stat"><strong data-stat="orgs">1</strong><span data-i18n="home.statOrgs">Verified organizations</span></div>
            <div class="hero-stat"><strong data-stat="initiatives">2</strong><span data-i18n="home.statInitiatives">Approved initiatives</span></div>
            <div class="hero-stat"><strong data-stat="requests">1</strong><span data-i18n="home.statRequests">Open requests</span></div>
            <div class="hero-stat"><strong data-stat="reports">2</strong><span data-i18n="home.statReports">Verified reports</span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="container overlap">
      <div class="grid grid-4">
        <div class="card"><div class="stat-value" data-stat="orgs">1</div><div class="stat-label" data-i18n="home.statOrgs">Verified organizations</div></div>
        <div class="card"><div class="stat-value" data-stat="initiatives">2</div><div class="stat-label" data-i18n="home.statInitiatives">Approved initiatives</div></div>
        <div class="card"><div class="stat-value" data-stat="requests">1</div><div class="stat-label" data-i18n="home.statRequests">Open requests</div></div>
        <div class="card"><div class="stat-value" data-stat="reports">2</div><div class="stat-label" data-i18n="home.statReports">Verified reports</div></div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="center" style="margin-bottom:2.5rem">
          <p class="eyebrow">INAI</p>
          <h2 data-i18n="home.pillarsTitle">One platform, many ways to help</h2>
          <p class="muted" data-i18n="home.pillarsSubtitle">Every connection is verified, transparent, and rooted in local community.</p>
        </div>
        <div class="grid grid-4">
          <div class="card"><span class="icon-box icon-teal">📋</span><h3 data-i18n="requests.newTitle">Request support</h3><p class="small muted" data-i18n="home.pillar1Body">Residents share what they need with clear privacy controls, so help reaches the right people.</p><p class="small"><a href="request-new.html" data-i18n="common.viewDetails">View details</a> →</p></div>
          <div class="card"><span class="icon-box icon-emerald">🤝</span><h3 data-i18n="nav.volunteer">Volunteer</h3><p class="small muted" data-i18n="home.pillar2Body">Neighbours offer their time, skills, and care through a verified volunteer network.</p><p class="small"><a href="volunteer.html" data-i18n="common.viewDetails">View details</a> →</p></div>
          <div class="card"><span class="icon-box icon-navy">🏛</span><h3 data-i18n="nav.organizations">Organizations</h3><p class="small muted" data-i18n="home.pillar3Body">Local NGOs and community groups verify their profile and publish reviewed initiatives.</p><p class="small"><a href="organizations.html" data-i18n="common.viewDetails">View details</a> →</p></div>
          <div class="card"><span class="icon-box icon-amber">🛡</span><h3 data-i18n="nav.transparency">Transparency</h3><p class="small muted" data-i18n="home.pillar4Body">Approved initiatives and verified progress reports are open for everyone to inspect.</p><p class="small"><a href="transparency.html" data-i18n="common.viewDetails">View details</a> →</p></div>
        </div>
      </div>
    </section>

    <section class="section section-white">
      <div class="container">
        <div class="center" style="margin-bottom:2.5rem">
          <p class="eyebrow" data-i18n="home.eyebrowProcess">Process</p>
          <h2 data-i18n="how.title">How INAI works</h2>
          <p class="muted" data-i18n="how.subtitle">A clear, safe path from need to impact.</p>
        </div>
        <div class="grid grid-4">
          <div><span class="icon-box icon-navy">01</span><h3 data-i18n="how.step1Title">Share a need or offer help</h3><p class="small muted" data-i18n="how.step1Body">Residents submit support requests; volunteers and organizations register their willingness to help.</p></div>
          <div><span class="icon-box icon-navy">02</span><h3 data-i18n="how.step2Title">Review and verification</h3><p class="small muted" data-i18n="how.step2Body">INAI administrators review requests, verify organizations, and check initiative proposals.</p></div>
          <div><span class="icon-box icon-navy">03</span><h3 data-i18n="how.step3Title">Connect and coordinate</h3><p class="small muted" data-i18n="how.step3Body">Approved initiatives go public and suitable volunteers or organizations are connected to requests.</p></div>
          <div><span class="icon-box icon-navy">04</span><h3 data-i18n="how.step4Title">Report with transparency</h3><p class="small muted" data-i18n="how.step4Body">Verified progress reports and impact summaries are published for everyone to see.</p></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="between" style="margin-bottom:2rem">
          <div><p class="eyebrow" data-i18n="home.eyebrowCommunity">Community</p><h2 data-i18n="home.featuredTitle">Community initiatives</h2><p class="muted" data-i18n="home.featuredSubtitle">Admin-reviewed initiatives from verified local organizations.</p></div>
          <a href="initiatives.html" data-i18n="home.viewAll">View all initiatives</a>
        </div>
        <div class="grid grid-3" id="featuredInitiatives"></div>
      </div>
    </section>

    <section class="section section-white">
      <div class="container grid" style="grid-template-columns:1fr 2fr;gap:2.5rem">
        <div><p class="eyebrow" data-i18n="home.eyebrowSupport">Support</p><h2 data-i18n="requests.openPublic">Open community needs</h2><p class="small muted" data-i18n="home.openNeedsBody">Publicly shared needs are shown without contact or exact location details. Verified reviewers coordinate safe connections.</p><a href="request-new.html" class="btn btn-primary" data-i18n="home.ctaPrimary">Request support</a></div>
        <div class="grid grid-2" id="openRequests"></div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="banner banner-dark center">
          <h2 data-i18n="home.joinTitle">Be part of INAI</h2>
          <p data-i18n="home.joinBody">Whether you need support or want to offer it, there is a place for you here.</p>
          <div class="row" style="justify-content:center;margin-top:1.25rem">
            <a href="register.html" class="btn btn-emerald btn-lg" data-i18n="nav.register">Join INAI</a>
            <a href="volunteer.html" class="btn btn-outline btn-lg" style="border-color:rgba(255,255,255,.25);background:rgba(255,255,255,.05);color:#fff" data-i18n="nav.volunteer">Volunteer</a>
          </div>
        </div>
      </div>
    </section>
  </main>
  <div id="footer"></div>${scripts}
</body>
</html>
`;
writeFileSync("index.html", index);
writeFileSync("404.html", shell("notFound", "common.noResults", "Page Not Found | INAI"));
writeFileSync(".nojekyll", "");
console.log(`Generated ${pages.length + 2} HTML pages and .nojekyll`);
