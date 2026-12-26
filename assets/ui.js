/* Shared layout, helpers, and form bindings for the INAI static frontend. */
(function () {
  const I = window.INAI_I18N;
  const DB = window.INAI_DB;
  const t = (key, vars) => I.t(key, vars);
  const pick = (en, ta) => I.pick(I.getLocale(), en, ta);
  const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (value) => "₹" + Number(value || 0).toLocaleString("en-IN");
  const formatDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    return isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat(I.getLocale() === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" }).format(d);
  };
  const statusBadge = (status) => {
    const styles = {
      published: ["badge-teal", t("status.published")], verified: ["badge-teal", t("status.verified")],
      pending: ["badge-orange", t("status.pending")], submitted: ["badge-orange", t("status.submitted")],
      under_review: ["badge-orange", t("status.under_review")], approved: ["badge-green", t("status.approved")],
      fulfilled: ["badge-green", t("status.fulfilled")], completed: ["badge-green", t("status.completed")],
      rejected: ["badge-red", t("status.rejected")], suspended: ["badge-red", t("status.suspended")],
      closed: ["", t("status.closed")], archived: ["", t("status.archived")],
      pledged: ["badge-orange", t("donate.pledge.title")], draft: ["", t("status.draft")],
    };
    const entry = styles[status] || ["", status];
    return `<span class="badge ${entry[0]}">${esc(entry[1])}</span>`;
  };
  const demoTag = (isDemo) => isDemo ? `<span class="demo-tag">${esc(t("common.demo"))}</span>` : "";
  const notice = (msg, kind) => {
    const key = t(msg);
    return msg ? `<div class="notice notice-${kind || "info"}">${esc(key)}</div>` : "";
  };
  const currentPage = () => (document.body.dataset.page || "").trim();
  const q = (key) => new URLSearchParams(location.search).get(key) || "";

  const publicNav = [
    ["index.html", "nav.home"], ["about.html", "nav.about"], ["initiatives.html", "nav.initiatives"],
    ["transparency.html", "nav.transparency"], ["donate.html", "nav.donate"], ["contact.html", "nav.contact"],
  ];
  function userNavItems(user) {
    const items = [
      ["dashboard.html", "dashboard.nav.overview"],
      ["dashboard-requests.html", "dashboard.nav.requests"],
      ["dashboard-donations.html", "dashboard.nav.donations"],
      ["dashboard-saved.html", "dashboard.nav.saved"],
      ["dashboard-notifications.html", "dashboard.nav.notifications"],
      ["dashboard-profile.html", "dashboard.nav.profile"],
    ];
    if (user && (user.role === "organization" || user.role === "admin")) {
      items.push(["dashboard-organization.html", "dashboard.nav.organization"],
        ["dashboard-organization-initiatives.html", "dashboard.nav.orgInitiatives"]);
    }
    if (user && user.role === "admin") {
      items.push(["dashboard-admin.html", "dashboard.nav.admin"],
        ["dashboard-admin-requests.html", "dashboard.nav.adminRequests"],
        ["dashboard-admin-organizations.html", "dashboard.nav.adminOrganizations"],
        ["dashboard-admin-initiatives.html", "dashboard.nav.adminInitiatives"],
        ["dashboard-admin-reports.html", "dashboard.nav.adminReports"],
        ["dashboard-admin-donations.html", "dashboard.nav.adminDonations"],
        ["dashboard-admin-users.html", "dashboard.nav.adminUsers"],
        ["dashboard-admin-audit.html", "dashboard.nav.adminAudit"],
        ["dashboard-admin-messages.html", "dashboard.nav.adminMessages"]);
    }
    return items;
  }

  async function renderHeader() {
    const host = document.getElementById("header");
    if (!host) return;
    const user = await DB.actor();
    const page = currentPage();
    const isDash = page.startsWith("dashboard");
    const links = isDash
      ? userNavItems(user).map(([href, key]) => `<a href="${href}" class="${page === href.replace(".html", "") ? "active" : ""}">${esc(t(key))}</a>`).join("")
      : publicNav.map(([href, key]) => `<a href="${href}" class="${page === href.replace(".html", "") ? "active" : ""}">${esc(t(key))}</a>`).join("");
    const auth = user
      ? `<a href="dashboard.html" class="btn btn-primary btn-sm">${esc(user.full_name || user.email.split("@")[0])}</a>
         <button type="button" class="btn btn-outline btn-sm" id="logoutBtn">${esc(t("nav.signOut"))}</button>`
      : `<a href="login.html" class="btn btn-ghost btn-sm">${esc(t("nav.signIn"))}</a>
         <a href="sign-up.html" class="btn btn-primary btn-sm">${esc(t("nav.signUp"))}</a>`;
    host.innerHTML = `<header class="site-header"><div class="container header-inner">
      <a class="brand" href="index.html" aria-label="INAI home">INAI<span class="brand-dot" aria-hidden="true"></span></a>
      <nav class="nav" id="navLinks" aria-label="Main navigation">
        ${links}
        ${!isDash ? `<a href="request-support.html">${esc(t("nav.requestSupport"))}</a>` : ""}
      </nav>
      <div class="header-actions">
        <div class="lang-switch">
          <button type="button" data-lang="en" class="${I.getLocale() === "en" ? "active" : ""}">EN</button>
          <button type="button" data-lang="ta" class="${I.getLocale() === "ta" ? "active" : ""}">TA</button>
        </div>
        ${auth}
        <button type="button" class="menu-toggle" id="menuToggle" aria-label="${esc(t("nav.openMenu"))}">☰</button>
      </div>
    </div></header>`;
    host.querySelectorAll("[data-lang]").forEach((btn) => btn.addEventListener("click", () => I.setLocale(btn.dataset.lang)));
    const toggle = document.getElementById("menuToggle");
    if (toggle) toggle.addEventListener("click", () => document.getElementById("navLinks").classList.toggle("open"));
    const logout = document.getElementById("logoutBtn");
    if (logout) logout.addEventListener("click", async () => { await DB.logout(); location.href = "index.html"; });
  }

  function renderFooter() {
    const host = document.getElementById("footer");
    if (!host) return;
    host.innerHTML = `<footer class="site-footer"><div class="container">
      <div class="footer-grid">
        <div><a class="brand" href="index.html">INAI<span class="brand-dot" aria-hidden="true"></span></a>
          <p style="margin-top:.75rem;max-width:360px">${esc(t("app.tagline"))}</p>
          <p class="small">${esc(window.INAI_CONFIG.contactAddress)}</p>
          <p class="small"><a href="mailto:${esc(window.INAI_CONFIG.contactEmail)}">${esc(window.INAI_CONFIG.contactEmail)}</a></p>
        </div>
        <div><h4>${esc(t("nav.home"))}</h4>
          <p><a href="about.html">${esc(t("nav.about"))}</a></p>
          <p><a href="initiatives.html">${esc(t("nav.initiatives"))}</a></p>
          <p><a href="transparency.html">${esc(t("nav.transparency"))}</a></p>
          <p><a href="donate.html">${esc(t("nav.donate"))}</a></p>
        </div>
        <div><h4>INAI</h4>
          <p><a href="request-support.html">${esc(t("nav.requestSupport"))}</a></p>
          <p><a href="contact.html">${esc(t("nav.contact"))}</a></p>
          <p><a href="sign-up.html">${esc(t("nav.signUp"))}</a></p>
        </div>
      </div>
      <div class="footer-bottom"><span>© ${new Date().getFullYear()} INAI · Tiruvannamalai, Tamil Nadu</span><span>${esc(t("donate.notice.title"))}</span></div>
    </div></footer>`;
  }

  function pageHead(eyebrow, title, lede, action) {
    return `<div class="between" style="margin-bottom:2rem"><div style="max-width:760px">
      ${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ""}<h1>${esc(title)}</h1>${lede ? `<p class="muted">${esc(lede)}</p>` : ""}
    </div>${action ? `<div>${action}</div>` : ""}</div>`;
  }
  function statGrid(items) {
    return `<div class="grid grid-4">${items.map((s) => `<div class="card"><div class="stat-value">${Number(s.value).toLocaleString("en-IN")}</div><div class="stat-label">${esc(s.label)}</div></div>`).join("")}</div>`;
  }
  function emptyState(text) { return `<div class="empty">${esc(text || t("common.empty"))}</div>`; }
  function dashShell(user, content, active) {
    const links = userNavItems(user).map(([href, key]) => `<a href="${href}" class="${active === href.replace(".html", "") ? "active" : ""}">${esc(t(key))}</a>`).join("");
    return `<div class="container dash-layout">
      <aside class="sidebar"><div class="sidebar-user"><div class="eyebrow">${esc(t("status." + (user.role || "user")))}</div>
        <strong>${esc(user.full_name || user.email)}</strong><div class="small muted">${esc(user.city || "Tiruvannamalai")}</div></div>
        <nav class="sidebar-nav">${links}</nav></aside>
      <div>${content}</div></div>`;
  }
  function requireLogin(next) {
    return `<div class="container section">${notice(t("common.notAuthorized"), "warn")}<a class="btn btn-primary" href="login.html?next=${encodeURIComponent(next || "dashboard.html")}">${esc(t("nav.signIn"))}</a></div>`;
  }
  function requireAdmin(user, next) {
    return `<div class="container section">${notice(t("common.notAuthorized"), "error")}<a class="btn btn-outline" href="${user ? "dashboard.html" : "login.html?next=" + encodeURIComponent(next || "dashboard-admin.html")}">${esc(user ? t("nav.dashboard") : t("nav.signIn"))}</a></div>`;
  }
  function bindForm(formId, handler) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const box = form.querySelector("[data-form-msg]");
      const btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      if (box) box.innerHTML = "";
      try {
        const result = await handler(new FormData(form), form);
        if (result && result.redirect) { location.href = result.redirect; return; }
        if (box) box.innerHTML = notice(result && result.message ? result.message : t("common.saved"), "success");
        if (result && result.reset) form.reset();
      } catch (err) {
        if (box) box.innerHTML = notice(err.message || t("common.error"), "error");
      } finally { if (btn) btn.disabled = false; }
    });
  }
  function field(label, name, o) {
    o = o || {};
    const attrs = `name="${esc(name)}" id="f_${esc(name)}" ${o.required ? "required" : ""} ${o.minLength ? `minlength="${o.minLength}"` : ""} ${o.maxLength ? `maxlength="${o.maxLength}"` : ""} ${o.type ? `type="${esc(o.type)}"` : ""} ${o.value ? `value="${esc(o.value)}"` : ""} ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ""} ${o.min != null ? `min="${o.min}"` : ""} ${o.max != null ? `max="${o.max}"` : ""}`;
    const control = o.textarea
      ? `<textarea ${attrs} rows="${o.rows || 5}">${esc(o.value || "")}</textarea>`
      : o.select
        ? `<select ${attrs}>${o.select.map(([v, l]) => `<option value="${esc(v)}" ${String(o.value) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`
        : `<input ${attrs} />`;
    return `<div class="field"><label for="f_${esc(name)}">${esc(label)}</label>${control}${o.hint ? `<div class="hint">${esc(o.hint)}</div>` : ""}</div>`;
  }

  window.INAI_UI = {
    t, pick, esc, money, formatDate, statusBadge, demoTag, notice, currentPage, q,
    renderHeader, renderFooter, pageHead, statGrid, emptyState, dashShell,
    requireLogin, requireAdmin, bindForm, field,
  };
})();
