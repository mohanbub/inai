/* Public site & authentication pages — copy from the original INAI MVP. */
(function () {
  const U = window.INAI_UI;
  const I = window.INAI_I18N;
  const DB = window.INAI_DB;
  const t = U.t, pick = U.pick, esc = U.esc, money = U.money, date = U.formatDate;

  async function home() {
    const [cats, initiatives, stats] = await Promise.all([DB.getCategories(), DB.getPublishedInitiatives(), DB.getStats()]);
    document.querySelectorAll("[data-stat]").forEach((el) => {
      const key = el.getAttribute("data-stat");
      if (key in stats) el.textContent = Number(stats[key]).toLocaleString("en-IN");
    });
    const ledger = document.getElementById("ledgerList");
    if (ledger) ledger.innerHTML = initiatives.slice(0, 4).map((i) => `<li><a href="initiative.html?slug=${encodeURIComponent(i.slug)}">
      <span class="ledger-cat">${esc(pick(i.category_name_en, i.category_name_ta))}${i.is_demo ? " · " + esc(t("common.demo")) : ""}</span>
      <span class="ledger-title"><span>${esc(pick(i.title_en, i.title_ta))}</span><span>→</span></span>
      <span class="ledger-loc">${esc(i.location_city)}, ${esc(i.location_district)}</span>
    </a></li>`).join("") || `<li style="padding:1rem">${esc(t("home.hero.ledgerEmpty"))}</li>`;
    const catGrid = document.getElementById("categoryGrid");
    if (catGrid) catGrid.innerHTML = cats.map((c) => `<li class="card" style="display:flex;gap:1rem">
      <span class="icon-box" style="margin:0;flex-shrink:0">◆</span>
      <div><h3>${esc(pick(c.name_en, c.name_ta))}</h3><p class="small muted" style="margin:0">${esc(pick(c.description_en, c.description_ta))}</p></div>
    </li>`).join("");
    const featured = document.getElementById("featuredInitiatives");
    if (featured) featured.innerHTML = initiatives.slice(0, 3).map((i) => initiativeCard(i)).join("") || U.emptyState(t("home.featured.empty"));
  }

  function initiativeCard(i) {
    const verified = (i.donations || []).reduce((s, d) => s + Number(d.amount || 0), 0);
    const pct = i.goal_amount > 0 ? Math.min(100, Math.round((verified / i.goal_amount) * 100)) : 0;
    return `<div class="card card-hover">
      <div class="row" style="margin-bottom:.75rem">${U.statusBadge(i.status)}${U.demoTag(i.is_demo)}</div>
      <h3><a href="initiative.html?slug=${encodeURIComponent(i.slug)}">${esc(pick(i.title_en, i.title_ta))}</a></h3>
      <p class="small muted">${esc(pick(i.summary_en, i.summary_ta))}</p>
      <p class="small">📍 ${esc(i.location_city)}, ${esc(i.location_district)}</p>
      <div class="progress"><span style="width:${pct}%"></span></div>
      <div class="between small muted" style="margin-top:.5rem">
        <span>${esc(t("initiatives.received"))}: <strong style="color:var(--primary)">${esc(money(verified))}</strong></span>
        <span>${esc(t("initiatives.goal"))}: ${esc(money(i.goal_amount))}</span>
      </div>
    </div>`;
  }

  async function initiatives() {
    const [items, cats, orgs] = await Promise.all([DB.getPublishedInitiatives(), DB.getCategories(), DB.getVerifiedOrganizations()]);
    const f = { category: U.q("category"), district: U.q("district"), q: U.q("q") };
    if (f.category || f.district || f.q) {
      const filtered = items.filter((i) => (!f.category || i.category_slug === f.category)
        && (!f.district || i.location_district === f.district)
        && (!f.q || (i.title_en + " " + i.summary_en).toLowerCase().includes(f.q.toLowerCase())));
      items.length = 0; items.push(...filtered);
    }
    const donations = DB.mode === "demo" ? (await DB.getPublishedInitiatives()).length ? [] : [] : [];
    const enriched = await Promise.all(items.map(async (i) => ({ ...i, donations: await DB.getVerifiedDonations(i.id) })));
    const districts = [...new Set(orgs.map((o) => o.district))];
    return `<div class="container section">
      ${U.pageHead("", t("initiatives.title"), t("initiatives.lede"))}
      <form method="get" class="card filter-bar" style="margin-bottom:2rem">
        <div class="field" style="margin:0"><label>${esc(t("common.search"))}</label><input name="q" value="${esc(f.q)}" data-i18n-placeholder="initiatives.searchPlaceholder" placeholder="${esc(t("initiatives.searchPlaceholder"))}" /></div>
        <div class="field" style="margin:0"><label>${esc(t("initiatives.category"))}</label><select name="category"><option value="">${esc(t("common.all"))}</option>${cats.map((c) => `<option value="${esc(c.slug)}" ${f.category === c.slug ? "selected" : ""}>${esc(pick(c.name_en, c.name_ta))}</option>`).join("")}</select></div>
        <div class="field" style="margin:0"><label>${esc(t("initiatives.district"))}</label><select name="district"><option value="">${esc(t("common.allDistricts"))}</option>${districts.map((d) => `<option value="${esc(d)}" ${f.district === d ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></div>
        <button class="btn btn-primary" type="submit">${esc(t("initiatives.apply"))}</button>
      </form>
      <p class="small muted" style="margin-bottom:1rem">${esc(t("initiatives.results", { count: enriched.length }))}</p>
      <div class="grid grid-3">${enriched.map(initiativeCard).join("") || U.emptyState(t("initiatives.empty"))}</div>
    </div>`;
  }

  async function initiativeDetail() {
    const slug = U.q("slug");
    const i = await DB.getInitiativeBySlug(slug);
    if (!i || !["published", "completed"].includes(i.status)) return `<div class="container section">${U.emptyState(t("initiatives.empty"))}</div>`;
    const donations = await DB.getVerifiedDonations(i.id);
    const verified = donations.reduce((s, d) => s + Number(d.amount || 0), 0);
    const pct = i.goal_amount > 0 ? Math.min(100, Math.round((verified / i.goal_amount) * 100)) : 0;
    const reports = await DB.getPublishedReports();
    const related = reports.filter((r) => r.initiative_id === i.id);
    return `<div class="container section">
      <p><a href="initiatives.html">← ${esc(t("initiative.back"))}</a></p>
      <div class="row" style="margin:1rem 0">${U.statusBadge(i.status)}${U.demoTag(i.is_demo)}
        ${i.donations_enabled ? `<span class="badge badge-teal">${esc(t("initiatives.open"))}</span>` : `<span class="badge">${esc(t("initiatives.infoOnly"))}</span>`}</div>
      <h1>${esc(pick(i.title_en, i.title_ta))}</h1>
      <p style="font-size:1.08rem" class="muted">${esc(pick(i.summary_en, i.summary_ta))}</p>
      <div class="grid" style="grid-template-columns:2fr 1fr;gap:2rem;margin-top:2rem">
        <div class="card"><h2>${esc(t("initiative.about"))}</h2><p>${esc(pick(i.description_en, i.description_ta)).replace(/\n/g, "<br>")}</p>
          ${related.length ? `<hr><h3>${esc(t("transparency.reports.title"))}</h3>${related.map((r) => `<p><a href="transparency.html">${esc(pick(r.title_en, r.title_ta))}</a></p>`).join("")}` : ""}
        </div>
        <aside class="stack">
          <div class="card"><dl class="kv">
            <dt>${esc(t("initiative.organisation"))}</dt><dd>${esc(i.organization_name || "INAI")}</dd>
            <dt>${esc(t("initiative.location"))}</dt><dd>${esc(i.location_city)}, ${esc(i.location_district)}</dd>
            <dt>${esc(t("initiative.goal"))}</dt><dd>${esc(money(i.goal_amount))}</dd>
            <dt>${esc(t("initiative.received"))}</dt><dd>${esc(money(verified))}</dd>
            <dt>${esc(t("initiative.beneficiaries"))}</dt><dd>${Number(i.beneficiaries_target || 0).toLocaleString("en-IN")}</dd>
            <dt>${esc(t("initiative.status"))}</dt><dd>${esc(i.status)}</dd>
          </dl>
          ${i.goal_amount > 0 ? `<div class="progress" style="margin-top:1rem"><span style="width:${pct}%"></span></div>
            <p class="small muted" style="margin-top:.5rem">${esc(t("initiative.progress", { percent: pct }))}</p>` : ""}
          ${i.donations_enabled ? `<a href="donate.html?initiative=${encodeURIComponent(i.slug)}" class="btn btn-secondary btn-block" style="margin-top:1rem">${esc(t("nav.donate"))}</a>` : `<p class="small muted" style="margin-top:1rem">${esc(t("initiative.donationsClosed"))}</p>`}
          <button type="button" class="btn btn-outline btn-block" id="saveBtn" style="margin-top:.5rem">${esc(t("initiative.save"))}</button>
          <div id="saveMsg"></div>
          </div>
          ${i.is_demo ? U.notice(t("initiative.demoNotice"), "warn") : ""}
        </aside>
      </div>
    </div>`;
  }

  async function requestSupport() {
    const cats = await DB.getCategories();
    const html = `<div class="container section">
      ${U.pageHead("", t("request.title"), t("request.lede"))}
      <div class="card" style="max-width:820px"><form id="supportForm"><div data-form-msg></div>
        <h3>${esc(t("request.section.person"))}</h3>
        <div class="grid grid-2">${U.field(t("request.name"), "requester_name", { required: true })}${U.field(t("request.phone"), "contact_phone", { required: true, type: "tel" })}</div>
        <div class="grid grid-2">${U.field(t("request.email"), "contact_email", { required: true, type: "email" })}${U.field(t("request.city"), "location_city", { value: "Tiruvannamalai", required: true })}</div>
        ${U.field(t("request.district"), "location_district", { value: "Tiruvannamalai", required: true })}
        <hr><h3>${esc(t("request.section.need"))}</h3>
        <div class="grid grid-2">${U.field(t("request.category"), "category_id", { select: [["", t("request.selectCategory")], ...cats.map((c) => [c.id, pick(c.name_en, c.name_ta)])], required: true })}${U.field(t("request.amount"), "amount_requested", { type: "number", min: 1, hint: t("request.amountHint") })}</div>
        ${U.field(t("request.title.field"), "title", { required: true, minLength: 4 })}
        ${U.field(t("request.description"), "description", { required: true, textarea: true, rows: 6, minLength: 20, hint: t("request.descriptionHint") })}
        <hr><h3>${esc(t("request.section.consent"))}</h3>
        <div class="field"><label class="check-row"><input type="checkbox" name="consent" required /> ${esc(t("request.consentLabel"))}</label></div>
        <button class="btn btn-primary btn-lg" type="submit">${esc(t("request.submit"))}</button>
      </form></div>
    </div>`;
    setTimeout(() => U.bindForm("supportForm", async (fd) => {
      const r = await DB.createSupportRequest({
        requester_name: fd.get("requester_name"), contact_phone: fd.get("contact_phone"),
        contact_email: fd.get("contact_email"), location_city: fd.get("location_city"),
        location_district: fd.get("location_district"), category_id: fd.get("category_id"),
        title: fd.get("title"), description: fd.get("description"),
        amount_requested: fd.get("amount_requested") ? Number(fd.get("amount_requested")) : null,
        consent: true,
      });
      return { message: t("request.success.body", { code: r.reference_code }) + ' — <a href="dashboard-requests.html">' + esc(t("request.success.cta")) + "</a>" };
    }), 0);
    return html;
  }

  async function donate() {
    const initiatives = (await DB.getPublishedInitiatives()).filter((i) => i.donations_enabled);
    const preselect = U.q("initiative");
    const html = `<div class="container section">
      ${U.pageHead("", t("donate.title"), t("donate.lede"))}
      ${U.notice(t("donate.notice.body"), "warn")}
      <h2 style="margin:2rem 0 1rem">${esc(t("donate.how.title"))}</h2>
      <div class="grid grid-4">${[1, 2, 3, 4].map((n) => `<div class="card"><span class="icon-box">0${n}</span><p class="small">${esc(t("donate.how.step" + n))}</p></div>`).join("")}</div>
      <h2 style="margin:2.5rem 0 1rem">${esc(t("donate.eligible.title"))}</h2>
      <div class="grid grid-3">${initiatives.map((i) => `<div class="card"><h3>${esc(pick(i.title_en, i.title_ta))}</h3>
        <p class="small muted">${esc(pick(i.summary_en, i.summary_ta))}</p>
        <p class="small">${esc(t("initiatives.goal"))}: ${esc(money(i.goal_amount))}</p>
        <a href="donate.html?initiative=${encodeURIComponent(i.slug)}#pledge" class="btn btn-outline btn-sm">${esc(t("donate.pledge.open"))}</a></div>`).join("") || U.emptyState(t("donate.eligible.empty"))}</div>
      <div class="card" id="pledge" style="margin-top:2.5rem;max-width:640px"><h2>${esc(t("donate.pledge.title"))}</h2>
        <p class="small muted">${esc(t("donate.pledge.body"))}</p>
        <form id="pledgeForm"><div data-form-msg></div>
          ${U.field(t("donate.pledge.amount"), "amount", { type: "number", min: 100, max: 1000000, required: true, hint: t("donate.min") })}
          ${U.field(t("nav.initiatives"), "initiative_id", { select: initiatives.map((i) => [i.id, pick(i.title_en, i.title_ta)]), value: (initiatives.find((i) => i.slug === preselect) || {}).id || (initiatives[0] || {}).id || "" })}
          ${U.field(t("donate.pledge.name"), "donor_name", { required: true })}
          ${U.field(t("donate.pledge.email"), "donor_email", { required: true, type: "email" })}
          ${U.field(t("donate.pledge.type"), "donor_type", { select: [["individual", t("donate.pledge.type.individual")], ["organization", t("donate.pledge.type.organization")], ["anonymous", t("donate.pledge.anonymous")]] })}
          <button class="btn btn-secondary btn-lg" type="submit">${esc(t("donate.pledge.submit"))}</button>
        </form></div>
    </div>`;
    setTimeout(() => U.bindForm("pledgeForm", async (fd) => {
      const d = await DB.recordPledge({
        amount: fd.get("amount"), initiative_id: fd.get("initiative_id"),
        donor_name: fd.get("donor_name"), donor_email: fd.get("donor_email"), donor_type: fd.get("donor_type"),
      });
      return { message: t("donate.pledge.success", { ref: d.reference_code }) };
    }), 0);
    return html;
  }

  async function transparency() {
    const [reports, initiatives, stats] = await Promise.all([DB.getPublishedReports(), DB.getPublishedInitiatives(), DB.getStats()]);
    const ledger = DB.mode === "demo" ? (await window.INAI_STORE.read()).donations.filter((d) => d.status === "verified") : [];
    return `<div class="container section">
      ${U.pageHead("", t("transparency.title"), t("transparency.lede"))}
      ${U.notice(t("transparency.note"), "info")}
      ${U.statGrid([
        { label: t("home.transparency.statInitiatives"), value: stats.initiatives },
        { label: t("home.transparency.statOrganisations"), value: stats.organizations },
        { label: t("home.transparency.statDistricts"), value: stats.districts },
        { label: t("home.transparency.statReports"), value: stats.reports },
      ])}
      <h2 style="margin:3rem 0 1rem">${esc(t("transparency.reports.title"))}</h2>
      <div class="grid grid-2">${reports.map((r) => `<div class="card">
        <div class="row">${U.statusBadge(r.status)}${U.demoTag(r.is_demo)}<span class="small muted">${esc(t("transparency.reports.type." + r.report_type))}</span></div>
        <h3 style="margin-top:.75rem">${esc(pick(r.title_en, r.title_ta))}</h3>
        <p class="small muted">${esc(pick(r.summary_en, r.summary_ta))}</p>
        <p class="small">${esc(t("transparency.reports.period"))}: ${esc(date(r.period_start))} – ${esc(date(r.period_end))}</p>
        <div class="between small"><span>${esc(t("transparency.reports.received"))}: <strong>${esc(money(r.total_received))}</strong></span>
          <span>${esc(t("transparency.reports.utilized"))}: <strong>${esc(money(r.total_utilized))}</strong></span></div>
      </div>`).join("") || U.emptyState(t("transparency.reports.empty"))}</div>
      <h2 style="margin:3rem 0 1rem">${esc(t("transparency.progress.title"))}</h2>
      <div class="grid grid-3">${initiatives.map((i) => `<div class="card"><h3>${esc(pick(i.title_en, i.title_ta))}</h3>
        <p class="small muted">${esc(pick(i.summary_en, i.summary_ta))}</p><p class="small">${esc(t("initiative.received"))}: ${esc(money(i.donations || 0))}</p></div>`).join("") || U.emptyState(t("transparency.progress.empty"))}</div>
      ${ledger.length ? `<h2 style="margin:3rem 0 1rem">${esc(t("transparency.records.title"))}</h2><div class="card">
        ${ledger.map((d) => `<div class="list-row between"><div><strong>${esc(d.donor_name)}</strong><div class="small muted">${esc(d.initiative_slug)} · ${esc(date(d.created_at))}</div></div>
          <div class="row">${esc(money(d.amount))}${U.demoTag(d.is_demo)}</div></div>`).join("")}</div>` : ""}
    </div>`;
  }

  async function contact() {
    const html = `<div class="container section">
      ${U.pageHead("", t("contact.title"), t("contact.lede"))}
      <div class="grid" style="grid-template-columns:1.5fr 1fr;gap:2rem">
        <div class="card"><form id="contactForm"><div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("contact.form.name"), "name", { required: true })}${U.field(t("contact.form.email"), "email", { required: true, type: "email" })}</div>
          ${U.field(t("contact.form.subject"), "subject", { required: true })}
          ${U.field(t("contact.form.message"), "message", { required: true, textarea: true, rows: 6 })}
          <button class="btn btn-primary btn-lg" type="submit">${esc(t("contact.form.submit"))}</button>
        </form></div>
        <aside class="card"><h3>${esc(t("contact.info.title"))}</h3>
          <dl class="kv"><dt>${esc(t("contact.info.email"))}</dt><dd>${esc(window.INAI_CONFIG.contactEmail)}</dd>
          <dt>${esc(t("contact.info.address"))}</dt><dd>${esc(window.INAI_CONFIG.contactAddress)}</dd></dl>
          <hr><h3>${esc(t("contact.faq.title"))}</h3>
          ${[1, 2, 3, 4].map((n) => `<p class="small"><strong>${esc(t("contact.faq.q" + n))}</strong><br>${esc(t("contact.faq.a" + n))}</p>`).join("")}
        </aside>
      </div>
    </div>`;
    setTimeout(() => U.bindForm("contactForm", async (fd) => {
      await DB.submitContactMessage({ name: fd.get("name"), email: fd.get("email"), subject: fd.get("subject"), message: fd.get("message") });
      return { message: t("contact.form.success"), reset: true };
    }), 0);
    return html;
  }

  async function login() {
    const next = U.q("next");
    const html = `<div class="container section"><div class="card auth-card">
      <p class="eyebrow">INAI</p><h1>${esc(t("auth.login.title"))}</h1><p class="muted">${esc(t("auth.login.lede"))}</p>
      ${DB.mode === "demo" ? U.notice("Demo mode — seeded accounts: admin@inai-demo.org, org1@inai-demo.org, user@inai-demo.org · password: " + window.INAI_CONFIG.demoPassword, "info") : ""}
      <form id="loginForm"><div data-form-msg></div>
        ${U.field(t("auth.email"), "email", { required: true, type: "email" })}
        ${U.field(t("auth.password"), "password", { required: true, type: "password" })}
        <input type="hidden" name="next" value="${esc(next)}" />
        <button class="btn btn-primary btn-block btn-lg" type="submit">${esc(t("auth.login.submit"))}</button>
      </form>
      <p class="small muted" style="margin-top:1rem">${esc(t("auth.login.noAccount"))} <a href="sign-up.html">${esc(t("nav.signUp"))}</a></p>
    </div></div>`;
    setTimeout(() => U.bindForm("loginForm", async (fd) => {
      const p = await DB.login(fd.get("email"), fd.get("password"));
      const nxt = String(fd.get("next") || "");
      return { redirect: nxt && nxt.endsWith(".html") ? nxt : p.role === "admin" ? "dashboard-admin.html" : p.role === "organization" ? "dashboard-organization.html" : "dashboard.html" };
    }), 0);
    return html;
  }

  async function signUp() {
    const html = `<div class="container section"><div class="card auth-card">
      <p class="eyebrow">INAI</p><h1>${esc(t("auth.signup.title"))}</h1><p class="muted">${esc(t("auth.signup.lede"))}</p>
      <form id="signupForm"><div data-form-msg></div>
        ${U.field(t("auth.signup.name"), "full_name", { required: true })}
        ${U.field(t("auth.email"), "email", { required: true, type: "email" })}
        <div class="grid grid-2">${U.field(t("auth.password"), "password", { required: true, type: "password", minLength: 8, hint: t("auth.signup.passwordHint") })}${U.field("Confirm password", "confirm_password", { required: true, type: "password", minLength: 8 })}</div>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${esc(t("auth.signup.submit"))}</button>
      </form>
      <p class="small muted" style="margin-top:1rem">${esc(t("auth.signup.hasAccount"))} <a href="login.html">${esc(t("nav.signIn"))}</a></p>
    </div></div>`;
    setTimeout(() => U.bindForm("signupForm", async (fd) => {
      if (fd.get("password") !== fd.get("confirm_password")) throw new Error("Passwords do not match.");
      const r = await DB.register({ full_name: fd.get("full_name"), email: fd.get("email"), password: fd.get("password"), locale: I.getLocale() });
      if (r.needsConfirmation) return { redirect: "sign-up-success.html" };
      return { redirect: "dashboard.html" };
    }), 0);
    return html;
  }

  async function signUpSuccess() {
    return `<div class="container section"><div class="card auth-card center">
      <h1>${esc(t("auth.signup.success.title"))}</h1><p>${esc(t("auth.signup.success.body"))}</p>
      <a class="btn btn-primary" href="login.html">${esc(t("nav.signIn"))}</a>
    </div></div>`;
  }

  window.INAI_PAGES_PUBLIC = {
    home, initiatives, initiativeDetail, requestSupport, donate, transparency, contact,
    login, signUp, signUpSuccess, initiativeCard,
  };
})();
