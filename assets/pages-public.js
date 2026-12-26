/* Public website & authentication pages. */
(function () {
  const U = window.INAI_UI;
  const DB = window.INAI_DB;
  const I = window.INAI_I18N;
  const t = U.t;
  const esc = U.esc;
  const cat = U.categoryLabel;
  const badge = U.statusBadge;
  const date = U.formatDate;

  const REQUEST_CATS = ["education", "community", "emergency", "accessibility", "basic_needs"];
  const INIT_CATS = ["education", "health", "environment", "livelihood", "community", "emergency", "accessibility"];
  const URGENCIES = ["low", "medium", "high", "critical"];
  const PRIVACY = ["public", "limited", "private"];
  const AVAILABILITY = ["weekdays", "weekends", "flexible", "emergency"];

  async function home() {
    const [stats, initiatives, requests] = await Promise.all([DB.getStats(), DB.listPublicInitiatives(), DB.listPublicRequests()]);
    const statEls = document.querySelectorAll("[data-stat]");
    statEls.forEach((el) => {
      const key = el.getAttribute("data-stat");
      const val = { orgs: stats.verifiedOrganizations, initiatives: stats.approvedInitiatives, requests: stats.openRequests, reports: stats.verifiedReports }[key];
      if (val != null) el.textContent = Number(val).toLocaleString("en-IN");
    });
    const feat = document.getElementById("featuredInitiatives");
    if (feat) feat.innerHTML = initiatives.slice(0, 3).map((i) => `<div class="card"><div class="card-top"></div>
      <div class="row" style="margin-bottom:.85rem"><span class="badge badge-teal">${esc(cat(i.category))}</span>${badge(i.status)}</div>
      <h3><a href="initiative.html?id=${encodeURIComponent(i.id)}">${esc(i.title)}</a></h3>
      <p class="muted small">${esc(i.summary)}</p>
      <hr class="divider" /><div class="small muted between"><strong class="muted" style="color:var(--navy-900)">${esc(t("initiatives.by"))} ${esc(i.organization ? i.organization.name : "INAI")}</strong><span>${esc(i.district)} · ${esc(date(i.created_at))}</span></div>
    </div>`).join("") || U.emptyState();
    const needs = document.getElementById("openRequests");
    if (needs) needs.innerHTML = requests.slice(0, 4).map((r) => `<div class="card">
      <div class="row" style="margin-bottom:.75rem"><span class="badge badge-teal">${esc(cat(r.category))}</span>${badge(r.urgency)}</div>
      <h3>${esc(r.title)}</h3><p class="small muted">${esc(r.description)}</p>
      <div class="small muted">${esc(r.district)} · ${esc(date(r.created_at))}</div>
    </div>`).join("") || U.emptyState();
  }

  async function about() {
    return `<div class="container section">
      ${U.pageHead("INAI", t("about.title"), t("about.subtitle"))}
      <div class="grid grid-2">
        <div class="card"><h3>${esc(t("about.missionTitle"))}</h3><p>${esc(t("about.missionBody"))}</p></div>
        <div class="card"><h3>${esc(t("about.visionTitle"))}</h3><p>${esc(t("about.visionBody"))}</p></div>
      </div>
      <h2 style="margin:3rem 0 1.5rem">${esc(t("about.valuesTitle"))}</h2>
      <div class="grid grid-4">
        ${[1, 2, 3, 4].map((n) => `<div class="card"><span class="icon-box icon-teal">✦</span><h3>${esc(t("about.value" + n + "Title"))}</h3><p class="small muted">${esc(t("about.value" + n + "Body"))}</p></div>`).join("")}
      </div>
      <div class="banner banner-teal" style="margin-top:3rem"><h2>${esc(t("about.pilotTitle"))}</h2><p>${esc(t("about.pilotBody"))}</p></div>
    </div>`;
  }

  async function how() {
    return `<div class="container section">
      ${U.pageHead("Process", t("how.title"), t("how.subtitle"))}
      <div class="grid grid-2">
        ${[1, 2, 3, 4].map((n) => `<div class="card"><div class="between" style="margin-bottom:1rem"><span class="icon-box icon-teal" style="margin:0">0${n}</span><span style="font-size:2.4rem;font-weight:800;color:var(--slate-200)">0${n}</span></div>
        <h3>${esc(t("how.step" + n + "Title"))}</h3><p class="muted small">${esc(t("how.step" + n + "Body"))}</p></div>`).join("")}
      </div>
      <div class="banner banner-dark" style="margin-top:3rem"><h2>${esc(t("home.joinTitle"))}</h2><p>${esc(t("home.joinBody"))}</p>
        <div class="row"><a href="register.html" class="btn btn-emerald">${esc(t("nav.register"))}</a><a href="request-new.html" class="btn btn-outline">${esc(t("home.ctaPrimary"))}</a></div>
      </div>
    </div>`;
  }

  async function initiatives() {
    const f = { category: U.q("category"), district: U.q("district"), q: U.q("q") };
    const [items, orgs] = await Promise.all([DB.listPublicInitiatives(f), DB.listVerifiedOrgs()]);
    const districts = [...new Set(orgs.map((o) => o.district))];
    const options = INIT_CATS.map((c) => `<option value="${c}" ${f.category === c ? "selected" : ""}>${esc(cat(c))}</option>`).join("");
    const dOptions = districts.map((d) => `<option value="${esc(d)}" ${f.district === d ? "selected" : ""}>${esc(d)}</option>`).join("");
    return `<div class="container section">
      ${U.pageHead("Community", t("initiatives.title"), t("initiatives.subtitle"))}
      <form method="get" class="card filter-bar" style="margin-bottom:2rem">
        <div class="field" style="margin:0"><label>${esc(t("common.search"))}</label><input name="q" value="${esc(f.q)}" placeholder="Search initiatives…" /></div>
        <div class="field" style="margin:0"><label>${esc(t("common.category"))}</label><select name="category"><option value="">${esc(t("common.all"))}</option>${options}</select></div>
        <div class="field" style="margin:0"><label>${esc(t("common.district"))}</label><select name="district"><option value="">${esc(t("common.all"))}</option>${dOptions}</select></div>
        <button class="btn btn-primary" type="submit">${esc(t("common.filter"))}</button>
      </form>
      <div class="grid grid-3">${items.map((i) => `<div class="card"><div class="card-top"></div>
        <div class="row" style="margin-bottom:.85rem"><span class="badge badge-teal">${esc(cat(i.category))}</span>${badge(i.status)}</div>
        <h3><a href="initiative.html?id=${encodeURIComponent(i.id)}">${esc(i.title)}</a></h3>
        <p class="small muted">${esc(i.summary)}</p>
        <hr class="divider" /><div class="small muted between"><strong style="color:var(--navy-900)">${esc(i.organization ? i.organization.name : "INAI")}</strong><span>${esc(i.district)} · ${esc(date(i.created_at))}</span></div>
      </div>`).join("") || U.emptyState()}</div>
    </div>`;
  }

  async function initiativeDetail() {
    const id = U.q("id");
    const item = await DB.getInitiative(id);
    if (!item) return `<div class="container section">${U.emptyState("Initiative not found or not publicly available.")}</div>`;
    const updates = await DB.listUpdates(id, true);
    return `<div class="container section">
      <p><a href="initiatives.html">← ${esc(t("initiatives.title"))}</a></p>
      <div class="grid" style="grid-template-columns:2fr 1fr;gap:2rem">
        <div>
          <div class="row" style="margin-bottom:1rem"><span class="badge badge-teal">${esc(cat(item.category))}</span>${badge(item.status)}</div>
          <h1>${esc(item.title)}</h1><p style="font-size:1.1rem">${esc(item.summary)}</p>
          <div class="card" style="margin-top:1.5rem"><h3>${esc(t("initiatives.description"))}</h3><p>${esc(item.description).replace(/\n/g, "<br>")}</p></div>
          <h2 style="margin:2.5rem 0 1rem">${esc(t("initiatives.progressReports"))}</h2>
          ${updates.length ? updates.map((u) => `<div class="card" style="margin-bottom:1rem"><div class="between"><h3>${esc(u.title)}</h3><span class="badge badge-emerald">${esc(u.progress_percent)}%</span></div>
            <p class="small muted">${esc(date(u.created_at))}</p><p>${esc(u.body)}</p></div>`).join("") : U.emptyState(t("initiatives.noReports"))}
        </div>
        <aside><div class="card"><p class="eyebrow">${esc(t("initiatives.by"))}</p>
          ${item.organization ? `<h3><a href="organization-detail.html?slug=${encodeURIComponent(item.organization.slug)}">${esc(item.organization.name)}</a></h3>` : ""}
          <dl class="kv" style="margin-top:1rem">
            <dt>${esc(t("common.district"))}</dt><dd>${esc(item.district)}</dd>
            <dt>${esc(t("initiatives.targetBeneficiaries"))}</dt><dd>${Number(item.target_beneficiaries || 0).toLocaleString("en-IN")}</dd>
            <dt>${esc(t("initiatives.startDate"))}</dt><dd>${esc(date(item.start_date))}</dd>
            <dt>${esc(t("initiatives.endDate"))}</dt><dd>${esc(date(item.end_date))}</dd>
          </dl>
        </div></aside>
      </div>
    </div>`;
  }

  async function volunteer() {
    return `<div class="container section">
      ${U.pageHead("Get involved", t("volunteer.title"), t("volunteer.subtitle"))}
      <div class="grid grid-4">${[1, 2, 3, 4].map((n) => `<div class="card"><span class="icon-box icon-emerald">♥</span><h3>${esc(t("volunteer.benefit" + n + "Title"))}</h3><p class="small muted">${esc(t("volunteer.benefit" + n + "Body"))}</p></div>`).join("")}</div>
      <div class="banner banner-dark" style="margin-top:3rem"><h2>${esc(t("volunteer.applyTitle"))}</h2><p>${esc(t("volunteer.applyBody"))}</p>
        <a href="volunteer-apply.html" class="btn btn-emerald">${esc(t("volunteer.submit"))}</a></div>
    </div>`;
  }

  async function organizations() {
    const orgs = await DB.listVerifiedOrgs();
    return `<div class="container section">
      ${U.pageHead("Community partners", t("organizations.title"), t("organizations.subtitle"), `<a href="register.html?role=organization" class="btn btn-primary">${esc(t("organizations.portalTitle"))}</a>`)}
      <div class="grid grid-3">${orgs.map((o) => `<div class="card">
        <span class="badge badge-emerald">✓ ${esc(t("organizations.verified"))}</span>
        <h3 style="margin-top:1rem"><a href="organization-detail.html?slug=${encodeURIComponent(o.slug)}">${esc(o.name)}</a></h3>
        <p class="small muted">${esc(o.description)}</p>
        <hr class="divider" /><div class="row">${(o.focus_areas || []).map((a) => `<span class="badge">${esc(a.replace("_", " "))}</span>`).join("")}<span class="small muted">${esc(o.district)}</span></div>
      </div>`).join("") || U.emptyState()}</div>
    </div>`;
  }

  async function organizationDetail() {
    const slug = U.q("slug");
    const org = await DB.getOrgBySlug(slug);
    if (!org || org.verification_status !== "verified") return `<div class="container section">${U.emptyState("Organization not found.")}</div>`;
    const initiatives = (await DB.listPublicInitiatives()).filter((i) => i.organization_id === org.id);
    return `<div class="container section">
      <p><a href="organizations.html">← ${esc(t("organizations.title"))}</a></p>
      <span class="badge badge-emerald">✓ ${esc(t("organizations.verified"))}</span>
      <h1 style="margin-top:1rem">${esc(org.name)}</h1><p>${esc(org.description)}</p>
      <div class="grid" style="grid-template-columns:2fr 1fr;gap:2rem;margin-top:2rem">
        <div><h2>${esc(t("initiatives.title"))}</h2><div class="grid grid-2">
          ${initiatives.map((i) => `<div class="card"><div class="row" style="margin-bottom:.5rem"><span class="badge badge-teal">${esc(cat(i.category))}</span>${badge(i.status)}</div>
            <h3><a href="initiative.html?id=${encodeURIComponent(i.id)}">${esc(i.title)}</a></h3><p class="small muted">${esc(i.summary)}</p></div>`).join("") || U.emptyState()}
        </div></div>
        <aside class="card"><p class="eyebrow">Contact</p><p>${esc(org.address || org.district)}</p><p>${esc(org.contact_email)}</p>
          ${org.contact_phone ? `<p>${esc(org.contact_phone)}</p>` : ""}<hr class="divider" /><p class="small muted">${esc(t("organizations.verified"))} · ${esc(date(org.verified_at))}</p></aside>
      </div>
    </div>`;
  }

  async function transparency() {
    const [reports, updates, stats] = await Promise.all([DB.listPublishedReports(), DB.listVerifiedUpdates(), DB.getStats()]);
    return `<div class="container section">
      ${U.pageHead("Open records", t("transparency.title"), t("transparency.subtitle"))}
      <h2 style="margin-bottom:1rem">${esc(t("transparency.metrics"))}</h2>
      ${U.statGrid([
        { label: t("home.statOrgs"), value: stats.verifiedOrganizations },
        { label: t("home.statInitiatives"), value: stats.approvedInitiatives },
        { label: t("home.statReports"), value: stats.verifiedReports },
        { label: t("initiatives.targetBeneficiaries"), value: stats.beneficiariesReached },
      ])}
      <h2 style="margin:3rem 0 1rem">${esc(t("transparency.reportsTitle"))}</h2>
      <div class="grid grid-2">${reports.map((r) => `<div class="card">
        <div class="between"><span class="badge badge-teal">${esc(r.period_label)}</span><span class="small muted">${esc(date(r.created_at))}</span></div>
        <h3 style="margin-top:1rem">${esc(r.title)}</h3><p class="small muted">${esc(r.summary)}</p>
        <div class="grid grid-2" style="margin-top:1rem">${Object.entries(r.metrics || {}).map(([k, v]) => `<div style="background:var(--slate-50);padding:.75rem;border-radius:10px"><div class="small muted">${esc(k)}</div><strong>${esc(String(v))}</strong></div>`).join("")}</div>
      </div>`).join("") || U.emptyState(t("transparency.noReports"))}</div>
      <h2 style="margin:3rem 0 1rem">${esc(t("transparency.updatesTitle"))}</h2>
      <div class="stack">${updates.map((u) => `<div class="card">
        <div class="between"><div><div class="eyebrow" style="margin:0">${esc(u.organization_name)} · ${esc(u.initiative_title)}</div><h3>${esc(u.title)}</h3></div><span class="badge badge-emerald">${esc(u.progress_percent)}%</span></div>
        <p class="small">${esc(u.body)}</p><div class="small muted">${esc(date(u.verified_at || u.created_at))}</div>
      </div>`).join("") || U.emptyState(t("transparency.noUpdates"))}</div>
      <div class="banner banner-amber" style="margin-top:3rem"><h2>${esc(t("transparency.financialTitle"))}</h2><p>${esc(t("transparency.financialBody"))}</p></div>
    </div>`;
  }

  async function contact() {
    const html = `<div class="container section">
      ${U.pageHead("Say hello", t("contact.title"), t("contact.subtitle"))}
      <div class="grid" style="grid-template-columns:2fr 1fr;gap:2rem">
        <div class="card"><form id="contactForm">
          <div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("contact.name"), "name", { required: true })}${U.field(t("contact.email"), "email", { required: true, type: "email" })}</div>
          ${U.field(t("contact.subject"), "subject", { required: true })}
          ${U.field(t("contact.message"), "message", { required: true, textarea: true, rows: 6 })}
          <button class="btn btn-primary btn-lg" type="submit">${esc(t("contact.send"))}</button>
        </form></div>
        <aside class="card"><p class="eyebrow">INAI</p><p>📍 ${esc(t("contact.pilotOffice"))}</p><p>✉ ${esc(window.INAI_CONFIG.supportEmail)}</p><hr class="divider" /><p><strong>${esc(t("brand.tagline"))}</strong></p><p class="small muted">${esc(t("footer.mission"))}</p></aside>
      </div>
    </div>`;
    setTimeout(() => U.bindForm("contactForm", async (fd) => {
      await DB.createContactMessage({ name: fd.get("name"), email: fd.get("email"), subject: fd.get("subject"), message: fd.get("message") });
      return { message: t("contact.sent"), reset: true };
    }), 0);
    return html;
  }

  async function login() {
    const next = U.q("next");
    const html = `<div class="container"><div class="auth-layout">
      <div class="banner banner-dark" style="min-height:380px;display:flex;flex-direction:column;justify-content:space-between">
        <img src="logo.svg" alt="INAI" style="width:48px;border-radius:14px" />
        <div><h2>${esc(t("brand.tagline"))}</h2><p>${esc(t("footer.mission"))}</p></div>
        <p class="small" style="color:#99f6e4">${esc(t("brand.pilot"))}</p>
      </div>
      <div class="card auth-card" style="margin:0;width:100%">
        <h1>${esc(t("auth.loginTitle"))}</h1><p class="muted">${esc(t("auth.loginSubtitle"))}</p>
        ${DB.mode === "demo" ? U.notice(t("auth.demoNote"), "info") : ""}
        <form id="loginForm"><div data-form-msg></div>
          ${U.field(t("auth.email"), "email", { required: true, type: "email" })}
          ${U.field(t("auth.password"), "password", { required: true, type: "password" })}
          <p><a href="forgot-password.html" class="small">${esc(t("auth.forgotPassword"))}</a></p>
          <input type="hidden" name="next" value="${esc(next)}" />
          <button class="btn btn-primary btn-block btn-lg" type="submit">${esc(t("auth.loginButton"))}</button>
        </form>
        <p class="small muted" style="margin-top:1rem">${esc(t("auth.noAccount"))} <a href="register.html">${esc(t("nav.register"))}</a></p>
      </div>
    </div></div>`;
    setTimeout(() => U.bindForm("loginForm", async (fd) => {
      const p = await DB.login(fd.get("email"), fd.get("password"));
      const nxt = String(fd.get("next") || "");
      return { redirect: nxt && nxt.startsWith("/") === false && nxt.endsWith(".html") ? nxt : p.role === "admin" ? "admin.html" : p.role === "organization" ? "organization-portal.html" : "dashboard.html" };
    }), 0);
    return html;
  }

  async function register() {
    const role = U.q("role");
    const html = `<div class="container section"><div class="card auth-card">
      <h1>${esc(t("auth.registerTitle"))}</h1><p class="muted">${esc(t("auth.registerSubtitle"))}</p>
      ${DB.mode === "demo" ? U.notice(t("auth.demoNote"), "info") : ""}
      <form id="registerForm"><div data-form-msg></div>
        ${U.field(t("auth.fullName"), "full_name", { required: true })}
        <div class="grid grid-2">${U.field(t("auth.email"), "email", { required: true, type: "email" })}${U.field(t("auth.phone"), "phone", { type: "tel" })}</div>
        <div class="grid grid-2">
          ${U.field(t("auth.role"), "role", { select: [["user", t("auth.roleUser")], ["volunteer", t("auth.roleVolunteer")], ["organization", t("auth.roleOrganization")]], value: role || "user" })}
          ${U.field(t("common.district"), "district", { value: window.INAI_CONFIG.pilotDistrict, required: true })}
        </div>
        <div class="grid grid-2">${U.field(t("auth.password"), "password", { required: true, type: "password", hint: t("auth.passwordHint") })}${U.field(t("auth.confirmPassword"), "confirm_password", { required: true, type: "password" })}</div>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${esc(t("auth.registerButton"))}</button>
      </form>
      <p class="small muted" style="margin-top:1rem">${esc(t("auth.hasAccount"))} <a href="login.html">${esc(t("auth.loginButton"))}</a></p>
    </div></div>`;
    setTimeout(() => U.bindForm("registerForm", async (fd) => {
      const pwd = fd.get("password"), conf = fd.get("confirm_password");
      if (pwd !== conf) throw new Error("Passwords do not match.");
      if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd) || pwd.length < 8) throw new Error(t("auth.passwordHint"));
      const r = await DB.register({ full_name: fd.get("full_name"), email: fd.get("email"), phone: fd.get("phone") || "", district: fd.get("district"), role: fd.get("role"), language: I.getLocale(), password: pwd });
      if (r.needsConfirmation) return { message: "Account created. Check your email to confirm before signing in." };
      return { redirect: fd.get("role") === "organization" ? "organization-portal.html" : "dashboard.html" };
    }), 0);
    return html;
  }

  async function forgotPassword() {
    const html = `<div class="container section"><div class="card auth-card">
      <h1>${esc(t("auth.resetTitle"))}</h1><p class="muted">${esc(t("auth.resetBody"))}</p>
      <form id="resetForm"><div data-form-msg></div>${U.field(t("auth.email"), "email", { required: true, type: "email" })}
        <button class="btn btn-primary btn-block btn-lg" type="submit">${esc(t("auth.sendReset"))}</button></form>
      <p class="small" style="margin-top:1rem"><a href="login.html">${esc(t("auth.loginButton"))}</a></p>
    </div></div>`;
    setTimeout(() => U.bindForm("resetForm", async (fd) => {
      await DB.resetPassword(fd.get("email"));
      return { message: t("auth.resetSent") };
    }), 0);
    return html;
  }

  window.INAI_PAGES_PUBLIC = {
    home, about, how, initiatives, initiativeDetail, volunteer, organizations, organizationDetail,
    transparency, contact, login, register, forgotPassword,
    REQUEST_CATS, INIT_CATS, URGENCIES, PRIVACY, AVAILABILITY,
  };
})();
