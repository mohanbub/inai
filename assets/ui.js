/* Shared layout, escaping, i18n rendering, guards and form helpers. */
(function () {
  const I = window.INAI_I18N;
  const DB = window.INAI_DB;
  const t = (key) => I.t(key);

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function formatDate(value, short) {
    if (!value) return "—";
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return new Intl.DateTimeFormat(I.getLocale() === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", ...(short ? {} : {}) }).format(d);
  }
  function categoryLabel(value) {
    return t("categories." + String(value || "")) || value;
  }
  function statusBadge(value) {
    const map = {
      open: ["requests.statusOpen", "teal"], in_review: ["requests.statusInReview", "amber"],
      matched: ["requests.statusMatched", "teal"], fulfilled: ["requests.statusFulfilled", "emerald"],
      closed: ["requests.statusClosed", ""], draft: ["initiatives.statusDraft", ""],
      pending_review: ["initiatives.statusPending", "amber"], pending: ["organizations.pending", "amber"],
      approved: ["initiatives.statusApproved", "emerald"], verified: ["organizations.verified", "emerald"],
      rejected: ["initiatives.statusRejected", "rose"], completed: ["initiatives.statusCompleted", "emerald"],
      critical: ["urgencies.critical", "rose"], high: ["urgencies.high", "amber"],
      medium: ["urgencies.medium", "teal"], low: ["urgencies.low", ""],
      declined: ["volunteer.statusDeclined", "rose"],
    };
    const entry = map[value] || [value, ""];
    return `<span class="badge ${entry[1] ? "badge-" + entry[1] : ""}">${esc(t(entry[0]))}</span>`;
  }
  function notice(message, kind) {
    return message ? `<div class="notice notice-${kind || "info"}">${esc(message)}</div>` : "";
  }
  function currentPage() {
    return (document.body.dataset.page || "").trim();
  }
  function q(key) {
    return new URLSearchParams(location.search).get(key) || "";
  }

  const publicNav = [
    ["about.html", "nav.about"], ["initiatives.html", "nav.initiatives"],
    ["how-it-works.html", "nav.howItWorks"], ["volunteer.html", "nav.volunteer"],
    ["organizations.html", "nav.organizations"], ["transparency.html", "nav.transparency"],
    ["contact.html", "nav.contact"],
  ];

  function userNavItems(user) {
    const items = [
      ["dashboard.html", "nav.dashboard"],
      ["requests.html", "requests.myTitle"],
      ["request-new.html", "requests.newTitle"],
      ["volunteer-apply.html", "volunteer.applyTitle"],
      ["profile.html", "dashboard.profile"],
    ];
    if (user && (user.role === "organization" || user.role === "admin")) {
      items.push(["organization-portal.html", "organizations.portalTitle"], ["org-initiatives.html", "organizations.manageInitiatives"]);
    }
    if (user && user.role === "admin") {
      items.push(["admin.html", "admin.overview"], ["admin-requests.html", "admin.requests"],
        ["admin-organizations.html", "admin.organizations"], ["admin-initiatives.html", "admin.initiatives"],
        ["admin-volunteers.html", "admin.volunteers"], ["admin-users.html", "admin.users"],
        ["admin-reports.html", "admin.reports"]);
    }
    return items;
  }

  async function renderHeader() {
    const host = document.getElementById("header");
    if (!host) return;
    const user = await DB.actor();
    const page = currentPage();
    const isDash = ["dashboard", "requests", "request-new", "request-detail", "profile", "volunteer-apply",
      "organization-portal", "org-initiatives", "org-initiative-detail", "initiative-new", "admin",
      "admin-requests", "admin-organizations", "admin-initiatives", "admin-volunteers", "admin-users", "admin-reports"].includes(page);
    const nav = isDash
      ? userNavItems(user).map(([href, key]) => `<a href="${href}" class="${page === href.replace(".html", "") ? "active" : ""}">${esc(t(key))}</a>`).join("")
      : publicNav.map(([href, key]) => `<a href="${href}" class="${page === href.replace(".html", "") ? "active" : ""}">${esc(t(key))}</a>`).join("");

    const authActions = user
      ? `<a href="${user.role === "admin" ? "admin.html" : user.role === "organization" ? "organization-portal.html" : "dashboard.html"}" class="btn btn-navy btn-sm">${esc(user.full_name.split(" ")[0])} · ${esc(user.role)}</a>
         <button type="button" class="btn btn-outline btn-sm" id="logoutBtn">${esc(t("nav.logout"))}</button>`
      : `<a href="login.html" class="btn btn-ghost btn-sm">${esc(t("nav.login"))}</a>
         <a href="register.html" class="btn btn-primary btn-sm">${esc(t("nav.register"))}</a>`;

    host.innerHTML = `<header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="index.html">
          <img src="logo.svg" alt="INAI" />
          <span><span class="brand-name">INAI</span><br><span class="brand-tag">${esc(t("brand.tagline"))}</span></span>
        </a>
        <nav class="nav-links" id="navLinks">${nav}</nav>
        <div class="header-actions">
          <div class="lang-switch">
            <button type="button" data-lang="en" class="${I.getLocale() === "en" ? "active" : ""}">EN</button>
            <button type="button" data-lang="ta" class="${I.getLocale() === "ta" ? "active" : ""}">TA</button>
          </div>
          ${authActions}
          <button type="button" class="menu-toggle" id="menuToggle" aria-label="Menu">☰</button>
        </div>
      </div>
    </header>`;

    host.querySelectorAll("[data-lang]").forEach((btn) => btn.addEventListener("click", () => I.setLocale(btn.dataset.lang)));
    const toggle = document.getElementById("menuToggle");
    if (toggle) toggle.addEventListener("click", () => document.getElementById("navLinks").classList.toggle("open"));
    const logout = document.getElementById("logoutBtn");
    if (logout) logout.addEventListener("click", async () => { await DB.logout(); location.href = "index.html"; });
  }

  function renderFooter() {
    const host = document.getElementById("footer");
    if (!host) return;
    host.innerHTML = `<footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a class="brand" href="index.html">
              <img src="logo.svg" alt="INAI" />
              <span><span class="brand-name" style="color:#fff">INAI</span><br><span class="brand-tag" style="color:#99f6e4">${esc(t("brand.tagline"))}</span></span>
            </a>
            <p style="margin-top:1rem;max-width:420px">${esc(t("footer.mission"))}</p>
            <span class="badge badge-teal">${esc(t("brand.pilot"))}</span>
          </div>
          <div><h4>${esc(t("footer.platform"))}</h4>
            <p><a href="about.html">${esc(t("nav.about"))}</a></p>
            <p><a href="initiatives.html">${esc(t("nav.initiatives"))}</a></p>
            <p><a href="how-it-works.html">${esc(t("nav.howItWorks"))}</a></p>
            <p><a href="organizations.html">${esc(t("nav.organizations"))}</a></p>
            <p><a href="transparency.html">${esc(t("nav.transparency"))}</a></p>
          </div>
          <div><h4>${esc(t("footer.getInvolved"))}</h4>
            <p><a href="volunteer.html">${esc(t("nav.volunteer"))}</a></p>
            <p><a href="request-new.html">${esc(t("home.ctaPrimary"))}</a></p>
            <p><a href="register.html">${esc(t("nav.register"))}</a></p>
            <p><a href="contact.html">${esc(t("nav.contact"))}</a></p>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${new Date().getFullYear()} INAI · ${esc(t("footer.rights"))}</span>
          <span>⚠ ${esc(t("footer.donationsDisabled"))}</span>
        </div>
      </div>
    </footer>`;
  }

  function pageHead(eyebrow, title, subtitle, action) {
    return `<div class="page-head between">
      <div>${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ""}<h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>
      ${action ? `<div>${action}</div>` : ""}
    </div>`;
  }
  function statGrid(items) {
    return `<div class="grid grid-4">${items.map((s) => `<div class="card"><div class="stat-value">${Number(s.value).toLocaleString("en-IN")}</div><div class="stat-label">${esc(s.label)}</div></div>`).join("")}</div>`;
  }
  function emptyState(text) {
    return `<div class="empty">${esc(text || t("common.noResults"))}</div>`;
  }
  function dashShell(user, content, active) {
    const items = userNavItems(user);
    const links = items.map(([href, key]) => `<a href="${href}" class="${active === href.replace(".html", "") ? "active" : ""}">${esc(t(key))}</a>`).join("");
    return `<div class="container dash-layout">
      <aside class="sidebar">
        <div class="sidebar-user"><div class="eyebrow" style="margin:0">${esc(user.role)}</div><strong>${esc(user.full_name)}</strong><div class="small muted">${esc(user.district)}</div></div>
        <nav class="sidebar-nav">${links}</nav>
      </aside>
      <div>${content}</div>
    </div>`;
  }
  function requireLogin(next) {
    return `<div class="container">${notice(t("common.signInRequired"), "warn")}<a class="btn btn-primary" href="login.html?next=${encodeURIComponent(next || "dashboard.html")}">${esc(t("nav.login"))}</a></div>`;
  }
  function requireAdmin(user, next) {
    return `<div class="container">${notice(t("common.noPermission"), "error")}<a class="btn btn-outline" href="${user ? "dashboard.html" : "login.html?next=" + encodeURIComponent(next || "admin.html")}">${esc(user ? t("nav.dashboard") : t("nav.login"))}</a></div>`;
  }
  function bindForm(formId, handler) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const box = form.querySelector("[data-form-msg]");
      const submit = form.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      if (box) box.innerHTML = "";
      try {
        const result = await handler(new FormData(form), form);
        if (result && result.redirect) { location.href = result.redirect; return; }
        if (box) box.innerHTML = notice(result && result.message ? result.message : t("common.success"), "success");
        if (result && result.reset) form.reset();
      } catch (err) {
        if (box) box.innerHTML = notice(err.message || t("common.error"), "error");
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  }
  function field(label, name, opts) {
    const o = opts || {};
    const attrs = `name="${esc(name)}" id="f_${esc(name)}" ${o.required ? "required" : ""} ${o.minLength ? `minlength="${o.minLength}"` : ""} ${o.maxLength ? `maxlength="${o.maxLength}"` : ""} ${o.type ? `type="${esc(o.type)}"` : ""} ${o.value ? `value="${esc(o.value)}"` : ""} ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ""}`;
    const control = o.textarea
      ? `<textarea ${attrs} rows="${o.rows || 5}">${esc(o.value || "")}</textarea>`
      : o.select
        ? `<select ${attrs}>${o.select.map(([v, l]) => `<option value="${esc(v)}" ${String(o.value) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`
        : `<input ${attrs} />`;
    return `<div class="field"><label for="f_${esc(name)}">${esc(label)}</label>${control}${o.hint ? `<div class="hint">${esc(o.hint)}</div>` : ""}</div>`;
  }

  window.INAI_UI = {
    esc, formatDate, categoryLabel, statusBadge, notice, currentPage, q,
    renderHeader, renderFooter, pageHead, statGrid, emptyState, dashShell,
    requireLogin, requireAdmin, bindForm, field, t,
  };
})();
