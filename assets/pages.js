/* Boots layout, data API, translations and renders the current static HTML page. */
(function () {
  const I = window.INAI_I18N;
  const DB = window.INAI_DB;
  const U = window.INAI_UI;
  const PUB = window.INAI_PAGES_PUBLIC;
  const APP = window.INAI_PAGES_APP;

  const pages = {
    home: PUB.home,
    about: async () => `<div class="container section">${U.pageHead("", t("about.title"), t("about.lede"))}
      <div class="grid grid-2"><div class="card"><h2>${esc(t("about.vision.title"))}</h2><p>${esc(t("about.vision.body"))}</p></div>
      <div class="card"><h2>${esc(t("about.mission.title"))}</h2><p>${esc(t("about.mission.body"))}</p></div></div>
      <div class="card" style="margin-top:1.5rem"><h2>${esc(t("about.objectives.title"))}</h2>
        <ol>${[1, 2, 3, 4].map((n) => `<li>${esc(t("about.objectives." + n))}</li>`).join("")}</ol></div>
      <div class="card" style="margin-top:1.5rem"><h2>${esc(t("about.model.title"))}</h2><p>${esc(t("about.model.body"))}</p>
        <ul>${[1, 2, 3].map((n) => `<li>${esc(t("about.model.point" + n))}</li>`).join("")}</ul>
        <p class="small muted">${esc(t("about.funding.body"))}</p></div>`,
    initiatives: PUB.initiatives,
    initiative: PUB.initiativeDetail,
    "request-support": PUB.requestSupport,
    donate: PUB.donate,
    transparency: PUB.transparency,
    contact: PUB.contact,
    login: PUB.login,
    "sign-up": PUB.signUp,
    "sign-up-success": PUB.signUpSuccess,
    dashboard: APP.dashboard,
    "dashboard-requests": APP.requests,
    "dashboard-donations": APP.donations,
    "dashboard-saved": APP.saved,
    "dashboard-notifications": APP.notifications,
    "dashboard-profile": APP.profile,
    "dashboard-organization": APP.organization,
    "dashboard-organization-initiatives": APP.orgInitiatives,
    "dashboard-admin": APP.admin,
    "dashboard-admin-requests": APP.adminRequests,
    "dashboard-admin-organizations": APP.adminOrganizations,
    "dashboard-admin-initiatives": APP.adminInitiatives,
    "dashboard-admin-reports": APP.adminReports,
    "dashboard-admin-donations": APP.adminDonations,
    "dashboard-admin-users": APP.adminUsers,
    "dashboard-admin-audit": APP.adminAudit,
    "dashboard-admin-messages": APP.adminMessages,
  };

  const t = (k, v) => I.t(k, v);
  const esc = U.esc;

  async function render() {
    const main = document.getElementById("main");
    const page = U.currentPage();
    const fn = pages[page];
    try {
      const html = fn ? await fn() : `<div class="container section">${U.emptyState()}<p><a href="index.html">← ${esc(t("nav.home"))}</a></p></div>`;
      if (page !== "home" && main) main.innerHTML = html;
      I.applyTranslations();
      const save = document.getElementById("saveBtn");
      if (save && page === "initiative") {
        save.addEventListener("click", async () => {
          try {
            const added = await DB.toggleSaved(U.q("slug") ? (await DB.getInitiativeBySlug(U.q("slug"))).id : "");
            document.getElementById("saveMsg").innerHTML = U.notice(added ? t("initiative.savedConfirm") : t("common.saved"), "success");
          } catch (err) { document.getElementById("saveMsg").innerHTML = U.notice(err.message, "error"); }
        });
      }
    } catch (err) {
      console.error(err);
      if (main) main.innerHTML = `<div class="container section">${U.notice(err.message || t("common.error"), "error")}</div>`;
    }
  }

  async function boot() {
    document.documentElement.lang = I.getLocale();
    await DB.init();
    await U.renderHeader();
    U.renderFooter();
    await render();
    document.addEventListener("inai:locale", async () => {
      await U.renderHeader();
      U.renderFooter();
      await render();
    });
  }
  boot();
})();
