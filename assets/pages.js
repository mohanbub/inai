/* Page dispatcher: boots the shared layout, data API, translations, and the active page. */
(function () {
  const I = window.INAI_I18N;
  const DB = window.INAI_DB;
  const U = window.INAI_UI;
  const PUB = window.INAI_PAGES_PUBLIC;
  const APP = window.INAI_PAGES_APP;

  const pages = {
    home: PUB.home, about: PUB.about, "how-it-works": PUB.how,
    initiatives: PUB.initiatives, initiative: PUB.initiativeDetail,
    volunteer: PUB.volunteer, "volunteer-apply": APP.volunteerApply,
    organizations: PUB.organizations, "organization-detail": PUB.organizationDetail,
    transparency: PUB.transparency, contact: PUB.contact,
    login: PUB.login, register: PUB.register, "forgot-password": PUB.forgotPassword,
    dashboard: APP.dashboard, requests: APP.requests, "request-new": APP.requestNew,
    "request-detail": APP.requestDetail, profile: APP.profile,
    "organization-portal": APP.organizationPortal, "org-initiatives": APP.orgInitiatives,
    "org-initiative-detail": APP.orgInitiativeDetail, "initiative-new": APP.initiativeNew,
    admin: APP.admin, "admin-requests": APP.adminRequests,
    "admin-organizations": APP.adminOrganizations, "admin-initiatives": APP.adminInitiatives,
    "admin-volunteers": APP.adminVolunteers, "admin-users": APP.adminUsers,
    "admin-reports": APP.adminReports,
  };

  async function render() {
    const main = document.getElementById("main");
    const page = U.currentPage();
    const fn = pages[page];
    try {
      const html = fn ? await fn() : `<div class="container section">${U.emptyState("Page not found.")}<p><a href="index.html">← Home</a></p></div>`;
      if (page !== "home" && main) main.innerHTML = html;
      I.applyTranslations();
    } catch (err) {
      console.error(err);
      if (main) main.innerHTML = `<div class="container section">${U.notice(err.message || U.t("common.error"), "error")}</div>`;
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
