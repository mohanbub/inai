/* Dashboard, organization portal, and admin pages for the original INAI data model. */
(function () {
  const U = window.INAI_UI;
  const DB = window.INAI_DB;
  const P = window.INAI_PAGES_PUBLIC;
  const t = U.t, pick = U.pick, esc = U.esc, money = U.money, date = U.formatDate;

  async function dashboard() {
    const user = await DB.requireActor();
    const [requests, notifications, saved, org, stats] = await Promise.all([
      DB.listMyRequests(), DB.listNotifications(), DB.listSaved(), DB.getMyOrganization(), DB.getStats(),
    ]);
    const content = `${U.pageHead("", t("dashboard.welcome"), "", `<a href="request-support.html" class="btn btn-primary">${esc(t("nav.requestSupport"))}</a>`)}
      ${U.statGrid([
        { label: t("home.transparency.statInitiatives"), value: stats.initiatives },
        { label: t("home.transparency.statOrganisations"), value: stats.organizations },
        { label: t("home.transparency.statReports"), value: stats.reports },
        { label: t("transparency.records.verified"), value: money(stats.verifiedSupport) },
      ])}
      <div class="grid grid-2" style="margin-top:1.5rem">
        <div class="card"><h3>${esc(t("dashboard.nav.requests"))}</h3>
          ${requests.length ? requests.slice(0, 5).map((r) => `<div class="list-row between"><div><a href="dashboard-requests.html"><strong>${esc(r.title)}</strong></a>
            <div class="small muted">${esc(r.reference_code)} · ${esc(date(r.created_at))}</div></div>${U.statusBadge(r.status)}</div>`).join("") : U.emptyState()}
        </div>
        <div class="card"><h3>${esc(t("dashboard.nav.notifications"))}</h3>
          ${notifications.length ? notifications.slice(0, 5).map((n) => `<div class="list-row"><strong>${esc(pick(n.title_en, n.title_ta))}</strong>
            <div class="small muted">${esc(pick(n.body_en, n.body_ta))}</div></div>`).join("") : U.emptyState()}
        </div>
      </div>
      <div class="card" style="margin-top:1.5rem"><h3>${esc(t("dashboard.section.organisation"))}</h3>
        <p class="small muted">${org ? esc(org.name) + " · " + esc(org.status) : t("dashboard.nav.orgNew")}</p>
        <a class="btn btn-outline btn-sm" href="dashboard-organization.html">${esc(t("dashboard.section.organisation"))}</a>
      </div>`;
    return U.dashShell(user, content, "dashboard");
  }

  async function requests() {
    const user = await DB.requireActor();
    const items = await DB.listMyRequests();
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.requests"), "", `<a href="request-support.html" class="btn btn-primary">${esc(t("nav.requestSupport"))}</a>`)}
      ${items.length ? items.map((r) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3>${esc(r.title)}${U.demoTag(r.is_demo)}</h3>
          <div class="small muted">${esc(r.reference_code)} · ${esc(r.location_city)} · ${esc(date(r.created_at))}</div></div>${U.statusBadge(r.status)}</div>
        <p class="small">${esc(r.description)}</p>
        ${r.review_notes ? `<div class="notice notice-info">${esc(r.review_notes)}</div>` : ""}
      </div>`).join("") : U.emptyState()}`, "dashboard-requests");
  }

  async function donations() {
    const user = await DB.requireActor();
    const store = DB.mode === "demo" ? await window.INAI_STORE.read() : { donations: [] };
    const mine = store.donations.filter((d) => d.donor_email === user.email);
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.donations"), "", `<a href="donate.html" class="btn btn-primary">${esc(t("nav.donate"))}</a>`)}
      ${U.notice(t("donate.notice.body"), "warn")}
      ${mine.length ? mine.map((d) => `<div class="card list-row between"><div><strong>${esc(d.donor_name)}</strong>
        <div class="small muted">${esc(d.reference_code)} · ${esc(d.initiative_slug || "")} · ${esc(date(d.created_at))}</div></div>
        <div class="row">${esc(money(d.amount))}${U.statusBadge(d.status)}</div></div>`).join("") : U.emptyState()}`, "dashboard-donations");
  }

  async function saved() {
    const user = await DB.requireActor();
    const ids = await DB.listSaved();
    const all = await DB.getPublishedInitiatives();
    const items = all.filter((i) => ids.includes(i.id));
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.saved"))}
      <div class="grid grid-3">${items.map(P.initiativeCard).join("") || U.emptyState()}</div>`, "dashboard-saved");
  }

  async function notifications() {
    const user = await DB.requireActor();
    const items = await DB.listNotifications();
    await DB.markNotificationsRead();
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.notifications"))}
      <div class="card">${items.length ? items.map((n) => `<div class="list-row"><div class="between"><strong>${esc(pick(n.title_en, n.title_ta))}</strong><span class="small muted">${esc(date(n.created_at))}</span></div>
        <p class="small" style="margin:.35rem 0 0">${esc(pick(n.body_en, n.body_ta))}</p></div>`).join("") : U.emptyState()}</div>`, "dashboard-notifications");
  }

  async function profile() {
    const user = await DB.requireActor();
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.profile"))}
      <div class="card" style="max-width:680px"><form id="profileForm"><div data-form-msg></div>
        <div class="grid grid-2">${U.field(t("request.name"), "full_name", { value: user.full_name || "", required: true })}${U.field(t("request.phone"), "phone", { value: user.phone || "" })}</div>
        ${U.field(t("request.city"), "city", { value: user.city || "Tiruvannamalai" })}
        <button class="btn btn-primary" type="submit">${esc(t("common.save"))}</button>
      </form></div>`, "dashboard-profile");
    setTimeout(() => U.bindForm("profileForm", async (fd) => {
      await DB.updateProfile({ full_name: fd.get("full_name"), phone: fd.get("phone") || null, city: fd.get("city") || "Tiruvannamalai" });
      await U.renderHeader();
      return { message: t("common.saved") };
    }), 0);
    return html;
  }

  async function organization() {
    const user = await DB.requireActor();
    const org = await DB.getMyOrganization();
    if (org && org.status === "verified") {
      const inits = await DB.listMyInitiatives();
      return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.organization"), "", `<a href="dashboard-organization-initiatives.html" class="btn btn-primary">${esc(t("dashboard.nav.orgInitiatives"))}</a>`)}
        <div class="card"><div class="between"><h3>${esc(org.name)}</h3>${U.statusBadge(org.status)}</div>
          <p class="small muted">${esc(org.registration_number || "")} · ${esc(org.district)} · ${esc(org.contact_email)}</p><p>${esc(org.description)}</p></div>
        <div class="card" style="margin-top:1.5rem"><h3>${esc(t("dashboard.nav.orgInitiatives"))}</h3>
          ${inits.map((i) => `<div class="list-row between"><div><a href="initiative.html?slug=${encodeURIComponent(i.slug)}"><strong>${esc(pick(i.title_en, i.title_ta))}</strong></a><div class="small muted">${esc(date(i.created_at))}</div></div>${U.statusBadge(i.status)}</div>`).join("") || U.emptyState()}
        </div>`, "dashboard-organization");
    }
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.organization"), "", "")}
      ${org ? U.notice("Status: " + org.status, "warn") : ""}
      <div class="card" style="max-width:760px"><form id="orgForm"><div data-form-msg></div>
        ${U.field("Organisation name", "name", { value: org ? org.name : "", required: true })}
        <div class="grid grid-2">${U.field("Registration number", "registration_number", { value: org ? org.registration_number || "" : "" })}${U.field(t("request.city"), "city", { value: org ? org.city : "Tiruvannamalai" })}</div>
        ${U.field("District", "district", { value: org ? org.district : "Tiruvannamalai" })}
        ${U.field("Description", "description", { value: org ? org.description : "", required: true, textarea: true, rows: 5 })}
        <div class="grid grid-2">${U.field(t("contact.info.email"), "contact_email", { value: org ? org.contact_email : user.email, required: true, type: "email" })}${U.field(t("contact.info.phone"), "contact_phone", { value: org ? org.contact_phone : "", required: true })}</div>
        ${U.field("Website", "website", { value: org ? org.website || "" : "" })}
        <button class="btn btn-primary btn-lg" type="submit">${esc(t("common.submit"))}</button>
      </form></div>`, "dashboard-organization");
    setTimeout(() => U.bindForm("orgForm", async (fd) => {
      await DB.registerOrganization({
        name: fd.get("name"), registration_number: fd.get("registration_number") || null,
        description: fd.get("description"), city: fd.get("city"), district: fd.get("district"),
        contact_email: fd.get("contact_email"), contact_phone: fd.get("contact_phone"), website: fd.get("website") || null,
      });
      await U.renderHeader();
      return { message: t("common.saved") };
    }), 0);
    return html;
  }

  async function orgInitiatives() {
    const user = await DB.requireActor();
    const org = await DB.getMyOrganization();
    if (!org || org.status !== "verified") return U.dashShell(user, U.notice(t("common.notAuthorized"), "warn"), "dashboard-organization-initiatives");
    const [cats, myInitiatives] = await Promise.all([DB.getCategories(), DB.listMyInitiatives()]);
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.orgInitiatives"))}
      <div class="card" style="margin-bottom:1.5rem"><h3>${esc(t("dashboard.nav.orgNew"))}</h3><form id="initForm"><div data-form-msg></div>
        <div class="grid grid-2">${U.field("Title (English)", "title_en", { required: true, minLength: 4 })}${U.field("Title (Tamil)", "title_ta")}</div>
        <div class="grid grid-2">${U.field(t("initiatives.category"), "category_id", { select: cats.map((c) => [c.id, pick(c.name_en, c.name_ta)]) })}${U.field(t("request.city"), "location_city", { value: org.city || "Tiruvannamalai", required: true })}</div>
        ${U.field(t("request.district"), "location_district", { value: org.district || "Tiruvannamalai", required: true })}
        ${U.field("Summary (English)", "summary_en", { required: true, textarea: true, rows: 3, minLength: 10 })}
        ${U.field("Summary (Tamil)", "summary_ta")}
        ${U.field("Description (English)", "description_en", { required: true, textarea: true, rows: 6, minLength: 20 })}
        <div class="grid grid-2">${U.field(t("initiatives.goal") + " (INR)", "goal_amount", { type: "number", min: 0, value: "0" })}${U.field(t("initiative.beneficiaries"), "beneficiaries_target", { type: "number", min: 1 })}</div>
        <button class="btn btn-primary" type="submit">${esc(t("common.submit"))}</button>
      </form></div>
      <div class="card"><h3>${esc(t("dashboard.nav.orgInitiatives"))}</h3>
        ${myInitiatives.map((i) => `<div class="list-row between"><div><a href="initiative.html?slug=${encodeURIComponent(i.slug)}"><strong>${esc(pick(i.title_en, i.title_ta))}</strong></a><div class="small muted">${esc(date(i.created_at))}</div></div>${U.statusBadge(i.status)}</div>`).join("") || U.emptyState()}
      </div>`, "dashboard-organization-initiatives");
    setTimeout(() => U.bindForm("initForm", async (fd) => {
      await DB.createInitiative({
        title_en: fd.get("title_en"), title_ta: fd.get("title_ta") || "",
        summary_en: fd.get("summary_en"), summary_ta: fd.get("summary_ta") || "",
        description_en: fd.get("description_en"), description_ta: "",
        category_id: fd.get("category_id"), location_city: fd.get("location_city"),
        location_district: fd.get("location_district"), goal_amount: Number(fd.get("goal_amount") || 0),
        beneficiaries_target: fd.get("beneficiaries_target") ? Number(fd.get("beneficiaries_target")) : null,
      });
      return { message: t("common.saved"), reset: true };
    }), 0);
    return html;
  }

  async function admin() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin.html");
    const [stats, audits] = await Promise.all([DB.getStats(), DB.listAuditLogs()]);
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.admin"))}
      ${U.statGrid([
        { label: t("home.transparency.statInitiatives"), value: stats.initiatives },
        { label: t("home.transparency.statOrganisations"), value: stats.organizations },
        { label: t("home.transparency.statReports"), value: stats.reports },
        { label: t("transparency.records.verified"), value: money(stats.verifiedSupport) },
      ])}
      <div class="card" style="margin-top:1.5rem"><h3>${esc(t("dashboard.nav.adminAudit"))}</h3>
        ${audits.length ? audits.slice(0, 12).map((a) => `<div class="list-row between"><code>${esc(a.action)}</code><span class="small muted">${esc(a.entity_type)} · ${esc(date(a.created_at))}</span></div>`).join("") : U.emptyState()}
      </div>`, "dashboard-admin");
  }

  async function adminRequests() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-requests.html");
    const items = await DB.listAllRequests();
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminRequests"))}
      ${items.map((r) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3>${esc(r.title)}${U.demoTag(r.is_demo)}</h3>
          <div class="small muted">${esc(r.reference_code)} · ${esc(r.requester_name)} · ${esc(r.location_city)} · ${esc(date(r.created_at))}</div></div>${U.statusBadge(r.status)}</div>
        <p class="small">${esc(r.description)}</p>
        <form class="admin-form" data-id="${esc(r.id)}" style="background:var(--muted);padding:1rem;border-radius:10px">
          <div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("common.status"), "status", { select: ["submitted", "under_review", "info_requested", "approved", "rejected", "fulfilled", "closed"], value: r.status })}${U.field("Review notes", "review_notes", { value: r.review_notes || "" })}</div>
          <button class="btn btn-primary btn-sm" type="submit">${esc(t("common.save"))}</button>
        </form></div>`).join("") || U.emptyState()}`, "dashboard-admin-requests");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((f) => f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(f);
        try { await DB.updateRequestStatus(f.dataset.id, fd.get("status"), fd.get("review_notes")); f.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.saved"), "success"); }
        catch (err) { f.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminOrganizations() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-organizations.html");
    const items = await DB.listAllOrganizations();
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminOrganizations"))}
      ${items.map((o) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3>${esc(o.name)}${U.demoTag(o.is_demo)}</h3><div class="small muted">${esc(o.registration_number || "")} · ${esc(o.district)} · ${esc(o.contact_email)}</div></div>${U.statusBadge(o.status)}</div>
        <form class="admin-form" data-id="${esc(o.id)}" style="margin-top:1rem"><div data-form-msg></div>
          <div class="row">${U.field(t("common.status"), "status", { select: ["pending", "verified", "suspended"], value: o.status })}<button class="btn btn-primary btn-sm" type="submit">${esc(t("common.save"))}</button></div>
        </form></div>`).join("") || U.emptyState()}`, "dashboard-admin-organizations");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((f) => f.addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await DB.setOrganizationStatus(f.dataset.id, new FormData(f).get("status")); f.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.saved"), "success"); }
        catch (err) { f.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminInitiatives() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-initiatives.html");
    const items = await DB.listAllInitiatives();
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminInitiatives"))}
      ${items.map((i) => `<div class="card" style="margin-bottom:1rem"><div class="between"><div><h3>${esc(pick(i.title_en, i.title_ta))}${U.demoTag(i.is_demo)}</h3>
        <div class="small muted">${esc(i.location_city)} · ${esc(money(i.goal_amount))}</div></div>${U.statusBadge(i.status)}</div>
        <form class="admin-form" data-id="${esc(i.id)}" style="margin-top:1rem"><div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("common.status"), "status", { select: ["pending", "published", "rejected", "archived", "completed"], value: i.status })}${U.field("Review notes", "review_notes", { value: i.review_notes || "" })}</div>
          <button class="btn btn-primary btn-sm" type="submit">${esc(t("common.save"))}</button></form></div>`).join("") || U.emptyState()}`, "dashboard-admin-initiatives");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((f) => f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(f);
        try { await DB.setInitiativeStatus(f.dataset.id, fd.get("status"), fd.get("review_notes")); f.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.saved"), "success"); }
        catch (err) { f.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminReports() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-reports.html");
    const items = await DB.listAllReports();
    const html = U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminReports"))}
      <div class="card" style="margin-bottom:1.5rem"><h3>${esc(t("transparency.reports.title"))}</h3><form id="reportForm"><div data-form-msg></div>
        ${U.field("Title (English)", "title_en", { required: true })}
        ${U.field(t("transparency.reports.type.transparency"), "report_type", { select: [["transparency", t("transparency.reports.type.transparency")], ["utilization", t("transparency.reports.type.utilization")], ["annual", t("transparency.reports.type.annual")]] })}
        ${U.field("Summary (English)", "summary_en", { required: true, textarea: true, rows: 3 })}
        ${U.field(t("transparency.reports.received"), "total_received", { type: "number", min: 0, value: "0" })}
        ${U.field(t("transparency.reports.utilized"), "total_utilized", { type: "number", min: 0, value: "0" })}
        <button class="btn btn-primary" type="submit">${esc(t("common.submit"))}</button></form></div>
      <div class="card">${items.map((r) => `<div class="list-row between"><div><strong>${esc(pick(r.title_en, r.title_ta))}</strong><div class="small muted">${esc(money(r.total_received))} · ${esc(money(r.total_utilized))}</div></div>
        <div class="row">${U.statusBadge(r.status)}<button class="btn btn-sm btn-outline" data-report="${esc(r.id)}" data-status="${r.status === "published" ? "draft" : "published"}">${r.status === "published" ? "Unpublish" : "Publish"}</button></div></div>`).join("") || U.emptyState()}</div>`, "dashboard-admin-reports");
    setTimeout(() => {
      U.bindForm("reportForm", async (fd) => {
        await DB.createReport({
          title_en: fd.get("title_en"), summary_en: fd.get("summary_en"), report_type: fd.get("report_type"),
          total_received: Number(fd.get("total_received") || 0), total_utilized: Number(fd.get("total_utilized") || 0), status: "draft",
        });
        return { message: t("common.saved"), reset: true };
      });
      document.querySelectorAll("[data-report]").forEach((btn) => btn.addEventListener("click", async () => {
        await DB.setReportStatus(btn.dataset.report, btn.dataset.status); location.reload();
      }));
    }, 0);
    return html;
  }

  async function adminDonations() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-donations.html");
    const store = DB.mode === "demo" ? await window.INAI_STORE.read() : { donations: [] };
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminDonations"))}
      <div class="card">${store.donations.map((d) => `<div class="list-row between"><div><strong>${esc(d.donor_name)}</strong>
        <div class="small muted">${esc(d.reference_code)} · ${esc(d.initiative_slug || "")} · ${esc(date(d.created_at))}</div></div>
        <div class="row">${esc(money(d.amount))}${U.statusBadge(d.status)}${U.demoTag(d.is_demo)}</div></div>`).join("") || U.emptyState()}</div>`, "dashboard-admin-donations");
  }

  async function adminUsers() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-users.html");
    const items = await DB.listUsers();
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminUsers"))}
      <div class="card">${items.map((u) => `<div class="list-row between"><div><strong>${esc(u.full_name || u.email)}</strong><div class="small muted">${esc(u.email)}</div></div>
        <span class="badge">${esc(t("status." + (u.role || "user")))}</span></div>`).join("") || U.emptyState()}</div>`, "dashboard-admin-users");
  }

  async function adminAudit() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-audit.html");
    const logs = await DB.listAuditLogs();
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminAudit"))}
      <div class="card">${logs.map((a) => `<div class="list-row between"><code>${esc(a.action)}</code><span class="small muted">${esc(a.entity_type)} · ${esc(date(a.created_at))}</span></div>`).join("") || U.emptyState()}</div>`, "dashboard-admin-audit");
  }

  async function adminMessages() {
    const user = await DB.requireActor();
    if (user.role !== "admin") return U.requireAdmin(user, "dashboard-admin-messages.html");
    const messages = await DB.listContactMessages();
    return U.dashShell(user, `${U.pageHead("", t("dashboard.nav.adminMessages"))}
      <div class="card">${messages.map((m) => `<div class="list-row"><strong>${esc(m.subject)}</strong><div class="small muted">${esc(m.name)} · ${esc(m.email)} · ${esc(date(m.created_at))}</div><p class="small" style="margin:.4rem 0 0">${esc(m.message)}</p></div>`).join("") || U.emptyState()}</div>`, "dashboard-admin-messages");
  }

  window.INAI_PAGES_APP = {
    dashboard, requests, donations, saved, notifications, profile, organization, orgInitiatives,
    admin, adminRequests, adminOrganizations, adminInitiatives, adminReports, adminDonations,
    adminUsers, adminAudit, adminMessages,
  };
})();
