/* Authenticated dashboards, requests, organization portal, and administration. */
(function () {
  const U = window.INAI_UI;
  const DB = window.INAI_DB;
  const P = window.INAI_PAGES_PUBLIC;
  const t = U.t, esc = U.esc, cat = U.categoryLabel, badge = U.statusBadge, date = U.formatDate;

  async function dashboard() {
    const user = await DB.requireActor();
    const [requests, volunteerApp, org, stats] = await Promise.all([DB.listMyRequests(), DB.getVolunteerApp(), DB.getOrgByOwner(user.id), DB.getStats()]);
    const content = `
      ${U.pageHead(t("dashboard.title"), `${t("dashboard.title")}, ${esc(user.full_name.split(" ")[0])}`, t("dashboard.subtitle"), `<a href="request-new.html" class="btn btn-primary">+ ${esc(t("home.ctaPrimary"))}</a>`)}
      ${user.role === "admin" ? `<div style="margin-bottom:1.5rem">${U.statGrid([
        { label: t("home.statOrgs"), value: stats.verifiedOrganizations },
        { label: t("home.statInitiatives"), value: stats.approvedInitiatives },
        { label: t("home.statRequests"), value: stats.openRequests },
        { label: t("home.statReports"), value: stats.verifiedReports },
      ])}<p><a href="admin.html" class="btn btn-outline">${esc(t("nav.admin"))} →</a></p></div>` : ""}
      <div class="grid grid-3" style="margin-bottom:1.5rem">
        <div class="card"><div class="stat-value">${requests.length}</div><div class="stat-label">${esc(t("dashboard.myRequests"))}</div></div>
        <div class="card"><h3>${esc(t("dashboard.myVolunteer"))}</h3><div style="margin-top:.5rem">${volunteerApp ? badge(volunteerApp.status) : `<span class="small muted">${esc(t("common.noResults"))}</span>`}</div></div>
        <div class="card"><h3>${esc(t("dashboard.myOrganization"))}</h3><div style="margin-top:.5rem">${org ? badge(org.verification_status) : `<span class="small muted">${esc(t("common.noResults"))}</span>`}</div></div>
      </div>
      <div class="card"><div class="between" style="margin-bottom:1rem"><h3>${esc(t("dashboard.myRequests"))}</h3><a href="requests.html">${esc(t("common.viewDetails"))} →</a></div>
        ${requests.length ? requests.slice(0, 5).map((r) => `<div class="list-row between"><div><a href="request-detail.html?id=${encodeURIComponent(r.id)}"><strong>${esc(r.title)}</strong></a>
          <div class="small muted">${esc(cat(r.category))} · ${esc(date(r.created_at))}</div></div>${badge(r.status)}</div>`).join("") : U.emptyState(t("requests.empty"))}
      </div>`;
    return U.dashShell(user, content, "dashboard");
  }

  async function requests() {
    const user = await DB.requireActor();
    const items = await DB.listMyRequests();
    const content = `${U.pageHead(t("requests.myTitle"), "", `<a href="request-new.html" class="btn btn-primary">+ ${esc(t("requests.newTitle"))}</a>`)}
      ${items.length ? items.map((r) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3><a href="request-detail.html?id=${encodeURIComponent(r.id)}">${esc(r.title)}</a></h3>
          <div class="small muted">${esc(cat(r.category))} · ${esc(r.district)} · ${esc(date(r.created_at))}</div></div>
          <div class="row">${badge(r.urgency)}${badge(r.status)}</div></div>
        <p class="small" style="margin:.75rem 0 0">${esc(r.description)}</p>
        ${r.admin_notes ? `<div class="notice notice-info" style="margin:.75rem 0 0"><strong>${esc(t("requests.adminNotes"))}:</strong> ${esc(r.admin_notes)}</div>` : ""}
      </div>`).join("") : U.emptyState(t("requests.empty"))}`;
    return U.dashShell(user, content, "requests");
  }

  async function requestNew() {
    const user = await DB.requireActor();
    const html = U.dashShell(user, `${U.pageHead(t("requests.newTitle"), "", "")}
      <div class="card"><form id="requestForm"><div data-form-msg></div>
        ${U.field(t("requests.titleField"), "title", { required: true, minLength: 5 })}
        ${U.field(t("requests.descriptionField"), "description", { required: true, textarea: true, rows: 6, minLength: 20 })}
        <div class="grid grid-2">
          ${U.field(t("requests.categoryField"), "category", { select: P.REQUEST_CATS.map((c) => [c, t("categories." + c)]) })}
          ${U.field(t("requests.urgencyField"), "urgency", { select: P.URGENCIES.map((u) => [u, t("urgencies." + u)]), value: "medium" })}
        </div>
        <div class="grid grid-2">
          ${U.field(t("common.district"), "district", { value: user.district, required: true })}
          ${U.field(t("requests.neededBy"), "needed_by", { type: "date" })}
        </div>
        ${U.field(t("requests.locationField"), "location_detail", { hint: t("common.optional") })}
        ${U.field(t("requests.privacyField"), "privacy_level", { select: [["public", t("requests.privacyPublic")], ["limited", t("requests.privacyLimited")], ["private", t("requests.privacyPrivate")]], value: "limited" })}
        <button class="btn btn-primary btn-lg" type="submit">${esc(t("requests.submit"))}</button>
      </form></div>`, "request-new");
    setTimeout(() => U.bindForm("requestForm", async (fd) => {
      await DB.createRequest({
        title: fd.get("title"), description: fd.get("description"), category: fd.get("category"),
        urgency: fd.get("urgency"), district: fd.get("district"), needed_by: fd.get("needed_by") || null,
        location_detail: fd.get("location_detail") || null, privacy_level: fd.get("privacy_level"),
      });
      return { redirect: "requests.html" };
    }), 0);
    return html;
  }

  async function requestDetail() {
    const user = await DB.requireActor();
    const r = await DB.getRequest(U.q("id"));
    if (!r) return U.dashShell(user, U.emptyState("Request not found."));
    return U.dashShell(user, `<p><a href="${user.role === "admin" ? "admin-requests.html" : "requests.html"}">← ${esc(t("requests.title"))}</a></p>
      <div class="card"><div class="row" style="margin-bottom:1rem"><span class="badge badge-teal">${esc(cat(r.category))}</span>${badge(r.urgency)}${badge(r.status)}</div>
        <h1>${esc(r.title)}</h1><p>${esc(r.description).replace(/\n/g, "<br>")}</p>
        <hr class="divider" /><div class="small muted">${esc(r.district)}${(user.role === "admin" || r.requester_id === user.id) && r.location_detail ? " · " + esc(r.location_detail) : ""} · ${esc(date(r.created_at))}</div>
        ${r.admin_notes ? `<div class="notice notice-info" style="margin-top:1rem"><strong>${esc(t("requests.adminNotes"))}:</strong> ${esc(r.admin_notes)}</div>` : ""}
      </div>`, "requests");
  }

  async function profile() {
    const user = await DB.requireActor();
    const html = U.dashShell(user, `${U.pageHead(t("dashboard.profile"), "", "")}
      <div class="card"><form id="profileForm"><div data-form-msg></div>
        <div class="grid grid-2">${U.field(t("auth.fullName"), "full_name", { value: user.full_name, required: true })}${U.field(t("dashboard.phone"), "phone", { value: user.phone || "" })}</div>
        <div class="grid grid-2">${U.field(t("common.district"), "district", { value: user.district, required: true })}
          ${U.field(t("common.language"), "language", { select: [["en", "English"], ["ta", "தமிழ்"]], value: user.language || "en" })}</div>
        ${U.field(t("dashboard.skills"), "skills", { value: (user.skills || []).join(", ") })}
        ${U.field(t("dashboard.bio"), "bio", { textarea: true, value: user.bio || "" })}
        <button class="btn btn-primary" type="submit">${esc(t("common.save"))}</button>
      </form></div>
      <p class="small muted" style="margin-top:1rem">${esc(t("common.created"))}: ${esc(date(user.created_at))}</p>`, "profile");
    setTimeout(() => U.bindForm("profileForm", async (fd) => {
      await DB.updateProfile({
        full_name: fd.get("full_name"), phone: fd.get("phone") || null, district: fd.get("district"),
        language: fd.get("language"), bio: fd.get("bio") || null,
        skills: String(fd.get("skills") || "").split(",").map((s) => s.trim()).filter(Boolean),
      });
      U.t("common.success");
      await U.renderHeader();
      return { message: t("common.success") };
    }), 0);
    return html;
  }

  async function volunteerApply() {
    const user = await DB.requireActor("volunteer-apply.html");
    const existing = await DB.getVolunteerApp();
    const html = U.dashShell(user, `${U.pageHead(t("volunteer.applyTitle"), "", "")}
      ${existing ? U.notice(`${t("dashboard.myVolunteer")}: ${t("volunteer.status" + existing.status.charAt(0).toUpperCase() + existing.status.slice(1))}`, "info") : ""}
      <div class="card"><form id="volunteerForm"><div data-form-msg></div>
        <div class="grid grid-2">${U.field(t("auth.fullName"), "full_name", { value: user.full_name, required: true })}${U.field(t("auth.email"), "email", { value: user.email, required: true })}</div>
        <div class="grid grid-2">${U.field(t("auth.phone"), "phone", { required: true })}${U.field(t("common.district"), "district", { value: user.district, required: true })}</div>
        <div class="field"><label>${esc(t("volunteer.areas"))}</label><div class="grid grid-2" style="gap:.5rem">
          ${P.REQUEST_CATS.map((c) => `<label class="check-row"><input type="checkbox" name="areas_of_interest" value="${c}" ${c === "education" ? "checked" : ""} /> ${esc(t("categories." + c))}</label>`).join("")}
        </div></div>
        ${U.field(t("volunteer.availability"), "availability", { select: P.AVAILABILITY.map((a) => [a, a]), value: "flexible" })}
        ${U.field(t("volunteer.skills"), "skills")}
        ${U.field(t("volunteer.motivation"), "motivation", { required: true, textarea: true, minLength: 20 })}
        <button class="btn btn-primary btn-lg" type="submit">${esc(t("volunteer.submit"))}</button>
      </form></div>`, "volunteer-apply");
    setTimeout(() => U.bindForm("volunteerForm", async (fd) => {
      const areas = fd.getAll("areas_of_interest").map(String);
      if (!areas.length) throw new Error(t("common.required"));
      await DB.submitVolunteer({
        full_name: fd.get("full_name"), email: fd.get("email"), phone: fd.get("phone"), district: fd.get("district"),
        areas_of_interest: areas, availability: fd.get("availability"), skills: String(fd.get("skills") || ""),
        motivation: fd.get("motivation"),
      });
      return { message: t("volunteer.submitted") };
    }), 0);
    return html;
  }

  async function organizationPortal() {
    const user = await DB.requireActor("organization-portal.html");
    const org = await DB.getOrgByOwner(user.id);
    const html = U.dashShell(user, `${U.pageHead(t("organizations.portalTitle"), "", `<a href="initiative-new.html" class="btn btn-primary">+ ${esc(t("initiatives.newTitle"))}</a>`)}
      ${org ? `<div class="card" style="margin-bottom:1.5rem"><div class="between"><div><h3>${esc(org.name)}</h3><div class="small muted">${esc(t("organizations.verifyStatus"))}</div></div>${badge(org.verification_status)}</div>
        ${org.verification_notes ? `<div class="notice notice-info" style="margin-top:1rem">${esc(org.verification_notes)}</div>` : ""}
        ${org.verification_status !== "verified" ? U.notice(t("organizations.notVerifiedNotice"), "warn") : ""}</div>` : ""}
      <div class="card"><h3 style="margin-bottom:1.25rem">${esc(t("organizations.createTitle"))}</h3><form id="orgForm"><div data-form-msg></div>
        <input type="hidden" name="id" value="${esc(org ? org.id : "")}" />
        ${U.field(t("organizations.name"), "name", { value: org ? org.name : "", required: true })}
        <div class="grid grid-2">${U.field(t("organizations.registrationNumber"), "registration_number", { value: org ? org.registration_number || "" : "" })}${U.field(t("common.district"), "district", { value: org ? org.district : "Tiruvannamalai", required: true })}</div>
        ${U.field(t("organizations.description"), "description", { value: org ? org.description : "", required: true, textarea: true, rows: 5, minLength: 20 })}
        ${U.field(t("organizations.focusAreas"), "focus_areas", { value: org ? (org.focus_areas || []).join(", ") : "", hint: "education, community, health" })}
        ${U.field(t("organizations.address"), "address", { value: org ? org.address || "" : "" })}
        <div class="grid grid-2">${U.field(t("organizations.contactEmail"), "contact_email", { value: org ? org.contact_email : user.email, required: true })}${U.field(t("organizations.contactPhone"), "contact_phone", { value: org ? org.contact_phone || "" : "" })}</div>
        ${U.field(t("organizations.website"), "website", { value: org ? org.website || "" : "" })}
        <button class="btn btn-primary btn-lg" type="submit">${esc(org ? t("common.save") : t("organizations.submitVerification"))}</button>
      </form></div>`, "organization-portal");
    setTimeout(() => U.bindForm("orgForm", async (fd) => {
      const payload = {
        name: fd.get("name"), registration_number: fd.get("registration_number") || null,
        description: fd.get("description"), focus_areas: String(fd.get("focus_areas") || "").split(",").map((s) => s.trim()).filter(Boolean),
        district: fd.get("district"), address: fd.get("address") || null,
        contact_email: fd.get("contact_email"), contact_phone: fd.get("contact_phone") || null, website: fd.get("website") || null,
      };
      if (org) await DB.updateOrg(org.id, payload);
      else await DB.createOrg(payload);
      return { message: t("common.success") };
    }), 0);
    return html;
  }

  async function orgInitiatives() {
    const user = await DB.requireActor("org-initiatives.html");
    const org = await DB.getOrgByOwner(user.id);
    if (!org) return U.dashShell(user, `${U.emptyState(t("organizations.createTitle"))}<p><a href="organization-portal.html" class="btn btn-primary">${esc(t("organizations.portalTitle"))}</a></p>`, "org-initiatives");
    const items = await DB.listOrgInitiatives(org.id);
    const content = `${U.pageHead(t("organizations.manageInitiatives"), esc(org.name), `<a href="initiative-new.html" class="btn btn-primary">+ ${esc(t("initiatives.newTitle"))}</a>`)}
      ${items.length ? items.map((i) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><h3><a href="org-initiative-detail.html?id=${encodeURIComponent(i.id)}">${esc(i.title)}</a></h3>${badge(i.status)}</div>
        <p class="small muted">${esc(cat(i.category))} · ${esc(date(i.created_at))}</p><p class="small">${esc(i.summary)}</p>
        ${i.admin_notes ? `<div class="notice notice-info">${esc(t("requests.adminNotes"))}: ${esc(i.admin_notes)}</div>` : ""}
      </div>`).join("") : U.emptyState()}`;
    return U.dashShell(user, content, "org-initiatives");
  }

  async function orgInitiativeDetail() {
    const user = await DB.requireActor("org-initiatives.html");
    const item = await DB.getInitiative(U.q("id"));
    if (!item) return U.dashShell(user, U.emptyState());
    const updates = await DB.listUpdates(item.id);
    const html = U.dashShell(user, `<p><a href="org-initiatives.html">← ${esc(t("organizations.manageInitiatives"))}</a></p>
      <div class="card" style="margin-bottom:1.5rem"><div class="row">${badge(item.status)}<span class="badge badge-teal">${esc(cat(item.category))}</span></div>
        <h1 style="margin-top:1rem">${esc(item.title)}</h1><p>${esc(item.summary)}</p><p>${esc(item.description)}</p>
        ${item.admin_notes ? `<div class="notice notice-info">${esc(t("requests.adminNotes"))}: ${esc(item.admin_notes)}</div>` : ""}</div>
      ${["approved", "completed"].includes(item.status) ? `<div class="card" style="margin-bottom:1.5rem"><h3>${esc(t("initiatives.addUpdate"))}</h3>
        <form id="updateForm"><div data-form-msg></div><input type="hidden" name="initiative_id" value="${esc(item.id)}" />
          ${U.field(t("initiatives.titleField"), "title", { required: true })}
          ${U.field(t("initiatives.description"), "body", { required: true, textarea: true })}
          ${U.field("Progress %", "progress_percent", { type: "number", value: "0" })}
          <button class="btn btn-primary" type="submit">${esc(t("initiatives.addUpdate"))}</button></form></div>` : ""}
      <div class="card"><h3>${esc(t("initiatives.progressReports"))}</h3>
        ${updates.length ? updates.map((u) => `<div class="list-row"><div class="between"><strong>${esc(u.title)}</strong><div class="row">${badge(u.verification_status)}<span class="badge badge-teal">${esc(u.progress_percent)}%</span></div></div>
          <p class="small">${esc(u.body)}</p><div class="small muted">${esc(date(u.created_at))}</div></div>`).join("") : U.emptyState(t("initiatives.noReports"))}</div>`, "org-initiatives");
    setTimeout(() => U.bindForm("updateForm", async (fd) => {
      await DB.createUpdate(fd.get("initiative_id"), { title: fd.get("title"), body: fd.get("body"), progress_percent: fd.get("progress_percent") });
      return { message: t("common.success"), reset: true };
    }), 0);
    return html;
  }

  async function initiativeNew() {
    const user = await DB.requireActor("initiative-new.html");
    const org = await DB.getOrgByOwner(user.id);
    if (!org || org.verification_status !== "verified") return U.dashShell(user, U.notice(t("organizations.notVerifiedNotice"), "warn"), "org-initiatives");
    const html = U.dashShell(user, `${U.pageHead(t("initiatives.newTitle"), "", "")}
      <div class="card"><form id="initiativeForm"><div data-form-msg></div>
        ${U.field(t("initiatives.titleField"), "title", { required: true, minLength: 5 })}
        ${U.field(t("initiatives.summary"), "summary", { required: true, textarea: true, rows: 3, minLength: 20 })}
        ${U.field(t("initiatives.description"), "description", { required: true, textarea: true, rows: 7, minLength: 30 })}
        <div class="grid grid-2">${U.field(t("common.category"), "category", { select: P.INIT_CATS.map((c) => [c, t("categories." + c)]) })}${U.field(t("common.district"), "district", { value: org.district, required: true })}</div>
        <div class="grid grid-2">${U.field(t("initiatives.targetBeneficiaries"), "target_beneficiaries", { type: "number", value: "0" })}${U.field(t("initiatives.locationDetail"), "location_detail")}</div>
        <div class="grid grid-2">${U.field(t("initiatives.startDate"), "start_date", { type: "date" })}${U.field(t("initiatives.endDate"), "end_date", { type: "date" })}</div>
        <button class="btn btn-primary btn-lg" type="submit">${esc(t("initiatives.submitForReview"))}</button>
      </form></div>`, "org-initiatives");
    setTimeout(() => U.bindForm("initiativeForm", async (fd) => {
      const created = await DB.createInitiative({
        title: fd.get("title"), summary: fd.get("summary"), description: fd.get("description"),
        category: fd.get("category"), district: fd.get("district"), location_detail: fd.get("location_detail") || null,
        target_beneficiaries: fd.get("target_beneficiaries") || 0, start_date: fd.get("start_date") || null, end_date: fd.get("end_date") || null,
      });
      return { redirect: "org-initiative-detail.html?id=" + encodeURIComponent(created.id) };
    }), 0);
    return html;
  }

  /* ---------- Admin ---------- */
  async function admin() {
    const user = await DB.requireActor("admin.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin.html");
    const [orgs, inits, requests, volunteers, logs] = await Promise.all([DB.listAllOrgs(), DB.listAllInitiatives(), DB.listAllRequests(), DB.listVolunteerApps(), DB.listAuditLogs()]);
    const pending = orgs.filter((o) => o.verification_status === "pending").length + inits.filter((i) => i.status === "pending_review").length + requests.filter((r) => ["open", "in_review"].includes(r.status)).length + volunteers.filter((v) => v.status === "pending").length;
    const links = [["admin-requests.html", "admin.requests"], ["admin-organizations.html", "admin.organizations"], ["admin-initiatives.html", "admin.initiatives"], ["admin-volunteers.html", "admin.volunteers"], ["admin-users.html", "admin.users"], ["admin-reports.html", "admin.reports"]];
    return U.dashShell(user, `${U.pageHead(t("admin.title"), t("admin.overview"), t("admin.subtitle"))}
      ${U.statGrid([{ label: t("admin.pendingReviews"), value: pending }, { label: t("admin.organizations"), value: orgs.length }, { label: t("admin.initiatives"), value: inits.length }, { label: t("admin.requests"), value: requests.length }])}
      <div class="grid grid-3" style="margin:1.5rem 0">${links.map(([href, key]) => `<a class="card" href="${href}"><h3>${esc(t(key))}</h3><span class="small">${esc(t("common.viewDetails"))} →</span></a>`).join("")}</div>
      <div class="card"><div class="between" style="margin-bottom:1rem"><h3>Audit log</h3><span class="small muted">${esc(t("admin.auditNote"))}</span></div>
        ${logs.length ? logs.slice(0, 12).map((l) => `<div class="list-row between"><code class="small">${esc(l.action)}</code><span class="small muted">${esc(l.entity_type)} · ${esc(date(l.created_at))}</span></div>`).join("") : U.emptyState()}
      </div>`, "admin");
  }

  async function adminRequests() {
    const user = await DB.requireActor("admin-requests.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin-requests.html");
    const items = await DB.listAllRequests();
    const html = U.dashShell(user, `${U.pageHead(t("admin.requests"), "", "")}
      ${items.map((r) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3><a href="request-detail.html?id=${encodeURIComponent(r.id)}">${esc(r.title)}</a></h3>
          <div class="small muted">${esc(cat(r.category))} · ${esc(r.district)} · ${esc(r.privacy_level)} · ${esc(date(r.created_at))}</div></div>
          <div class="row">${badge(r.urgency)}${badge(r.status)}</div></div>
        <p class="small">${esc(r.description)}</p>
        ${r.location_detail ? `<p class="small muted">${esc(t("requests.locationField"))}: ${esc(r.location_detail)}</p>` : ""}
        <form class="admin-form" data-id="${esc(r.id)}" style="background:var(--slate-50);padding:1rem;border-radius:12px;margin-top:1rem">
          <div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("common.status"), "status", { select: ["open", "in_review", "matched", "fulfilled", "closed"], value: r.status })}
            ${U.field(t("requests.assignVolunteer"), "assigned_volunteer_id", { value: r.assigned_volunteer_id || "" })}</div>
          ${U.field(t("requests.adminNotes"), "admin_notes", { value: r.admin_notes || "", textarea: true, rows: 2 })}
          <button class="btn btn-primary btn-sm" type="submit">${esc(t("requests.updateStatus"))}</button>
        </form>
      </div>`).join("") || U.emptyState()}`, "admin-requests");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        try {
          await DB.updateRequestStatus(form.dataset.id, { status: fd.get("status"), admin_notes: fd.get("admin_notes") || null, assigned_volunteer_id: fd.get("assigned_volunteer_id") || null });
          form.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.success"), "success");
        } catch (err) { form.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminOrganizations() {
    const user = await DB.requireActor("admin-organizations.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin-organizations.html");
    const items = await DB.listAllOrgs();
    const html = U.dashShell(user, `${U.pageHead(t("admin.organizations"), "", "")}
      ${items.map((o) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3>${esc(o.name)}</h3><div class="small muted">${esc(o.district)} · ${esc(o.contact_email)} · ${esc(date(o.created_at))}</div></div>${badge(o.verification_status)}</div>
        <p class="small">${esc(o.description)}</p>
        <form class="admin-form" data-id="${esc(o.id)}" style="background:var(--slate-50);padding:1rem;border-radius:12px">
          <div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("common.status"), "status", { select: ["pending", "verified", "rejected"], value: o.verification_status })}
            ${U.field(t("requests.adminNotes"), "notes", { value: o.verification_notes || "" })}</div>
          <button class="btn btn-primary btn-sm" type="submit">${esc(t("common.save"))}</button>
        </form>
      </div>`).join("") || U.emptyState()}`, "admin-organizations");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        try { await DB.setOrgVerification(form.dataset.id, fd.get("status"), fd.get("notes")); form.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.success"), "success"); }
        catch (err) { form.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminInitiatives() {
    const user = await DB.requireActor("admin-initiatives.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin-initiatives.html");
    const items = await DB.listAllInitiatives();
    const html = U.dashShell(user, `${U.pageHead(t("admin.initiatives"), "", "")}
      ${items.map((i) => `<div class="card" style="margin-bottom:1rem">
        <div class="between"><div><h3><a href="initiative.html?id=${encodeURIComponent(i.id)}">${esc(i.title)}</a></h3>
          <div class="small muted">${esc(i.organization ? i.organization.name : "—")} · ${esc(cat(i.category))} · ${esc(date(i.created_at))}</div></div>${badge(i.status)}</div>
        <p class="small">${esc(i.summary)}</p>
        <form class="admin-form" data-id="${esc(i.id)}" style="background:var(--slate-50);padding:1rem;border-radius:12px">
          <div data-form-msg></div>
          <div class="grid grid-2">${U.field(t("common.status"), "status", { select: [["pending_review", t("initiatives.statusPending")], ["approved", t("initiatives.statusApproved")], ["rejected", t("initiatives.statusRejected")], ["completed", t("initiatives.statusCompleted")]], value: i.status })}
            ${U.field(t("requests.adminNotes"), "admin_notes", { value: i.admin_notes || "" })}</div>
          <button class="btn btn-primary btn-sm" type="submit">${esc(t("initiatives.review"))}</button>
        </form>
      </div>`).join("") || U.emptyState()}`, "admin-initiatives");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        try { await DB.setInitiativeStatus(form.dataset.id, fd.get("status"), fd.get("admin_notes")); form.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.success"), "success"); }
        catch (err) { form.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminVolunteers() {
    const user = await DB.requireActor("admin-volunteers.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin-volunteers.html");
    const items = await DB.listVolunteerApps();
    const html = U.dashShell(user, `${U.pageHead(t("admin.volunteers"), "", "")}
      ${items.map((v) => `<div class="card" style="margin-bottom:1rem"><div class="between"><div><h3>${esc(v.full_name)}</h3>
        <div class="small muted">${esc(v.email)} · ${esc(v.phone)} · ${esc(v.district)} · ${esc(date(v.created_at))}</div></div>${badge(v.status)}</div>
        <p class="small">${esc(v.motivation)}</p><p class="small muted">${esc(v.areas_of_interest.join(", "))} · ${esc(v.availability)}</p>
        <form class="admin-form" data-id="${esc(v.id)}" style="margin-top:1rem">
          <div data-form-msg></div>
          <div class="row">${U.field(t("common.status"), "status", { select: [["pending", t("volunteer.statusPending")], ["approved", t("volunteer.statusApproved")], ["declined", t("volunteer.statusDeclined")]], value: v.status })}
            <button class="btn btn-primary btn-sm" type="submit">${esc(t("common.save"))}</button></div>
        </form>
      </div>`).join("") || U.emptyState()}`, "admin-volunteers");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        try { await DB.setVolunteerStatus(form.dataset.id, fd.get("status")); form.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.success"), "success"); }
        catch (err) { form.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminUsers() {
    const user = await DB.requireActor("admin-users.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin-users.html");
    const items = await DB.listUsers();
    const html = U.dashShell(user, `${U.pageHead(t("admin.users"), "", "")}
      ${items.map((u) => `<div class="card" style="margin-bottom:1rem"><div class="between"><div><h3>${esc(u.full_name)} ${badge(u.role)}</h3>
        <div class="small muted">${esc(u.email)} · ${esc(u.district)} · ${esc(date(u.created_at))}</div></div>
        ${u.id !== user.id ? `<form class="admin-form" data-id="${esc(u.id)}"><div data-form-msg></div>
          <div class="row" style="width:240px">${U.field(t("admin.roleChange"), "role", { select: ["user", "volunteer", "organization", "admin"], value: u.role })}
            <button class="btn btn-primary btn-sm" type="submit">${esc(t("common.save"))}</button></div></form>` : ""}</div></div>`).join("")}`, "admin-users");
    setTimeout(() => {
      document.querySelectorAll("form.admin-form").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await DB.changeRole(form.dataset.id, new FormData(form).get("role")); form.querySelector("[data-form-msg]").innerHTML = U.notice(t("common.success"), "success"); }
        catch (err) { form.querySelector("[data-form-msg]").innerHTML = U.notice(err.message, "error"); }
      }));
    }, 0);
    return html;
  }

  async function adminReports() {
    const user = await DB.requireActor("admin-reports.html");
    if (user.role !== "admin") return U.requireAdmin(user, "admin-reports.html");
    const [reports, updates] = await Promise.all([DB.listAllReports(), DB.listAllUpdates()]);
    const html = U.dashShell(user, `${U.pageHead(t("admin.reports"), "", "")}
      <div class="grid grid-2" style="margin-bottom:2rem">
        <div class="card"><h3>${esc(t("admin.newReport"))}</h3><form id="reportForm"><div data-form-msg></div>
          ${U.field(t("initiatives.titleField"), "title", { required: true })}
          <div class="grid grid-2">${U.field(t("admin.period"), "period_label", { required: true, placeholder: "2026 Q2" })}${U.field(t("common.district"), "district", { value: user.district, required: true })}</div>
          ${U.field(t("admin.summary"), "summary", { required: true, textarea: true, rows: 4 })}
          ${U.field(t("admin.metricsJson"), "metrics", { textarea: true, rows: 3, value: "{}" })}
          <label class="check-row" style="margin-bottom:1rem"><input type="checkbox" name="published" checked /> ${esc(t("admin.publish"))}</label>
          <button class="btn btn-primary" type="submit">${esc(t("admin.newReport"))}</button>
        </form></div>
        <div>${reports.map((r) => `<div class="card" style="margin-bottom:1rem"><div class="between"><h3>${esc(r.title)}</h3>${badge(r.published ? "verified" : "pending")}</div>
          <p class="small muted">${esc(r.period_label)} · ${esc(date(r.created_at))}</p>
          <button class="btn btn-sm ${r.published ? "btn-outline" : "btn-primary"}" data-report="${esc(r.id)}" data-published="${r.published ? "false" : "true"}">${esc(r.published ? t("admin.unpublish") : t("admin.publish"))}</button>
        </div>`).join("") || U.emptyState()}</div>
      </div>
      <div class="card"><h3>${esc(t("transparency.updatesTitle"))}</h3>
        ${updates.map((u) => `<div class="list-row between"><div><strong>${esc(u.title)}</strong><div class="small muted">${esc(u.organization_name)} · ${esc(u.initiative_title)} · ${esc(u.progress_percent)}%</div></div>
          <div class="row">${badge(u.verification_status)}${u.verification_status !== "verified" ? `<button class="btn btn-emerald btn-sm" data-verify="${esc(u.id)}">${esc(t("initiatives.verifyUpdate"))}</button>` : ""}</div></div>`).join("") || U.emptyState()}
      </div>`, "admin-reports");
    setTimeout(() => {
      U.bindForm("reportForm", async (fd) => {
        let metrics;
        try { metrics = JSON.parse(String(fd.get("metrics"))); } catch (_) { throw new Error("Metrics must be valid JSON."); }
        if (!metrics || typeof metrics !== "object" || Array.isArray(metrics)) throw new Error("Metrics must be a JSON object.");
        await DB.createReport({ title: fd.get("title"), summary: fd.get("summary"), period_label: fd.get("period_label"), district: fd.get("district"), metrics, published: fd.has("published") });
        return { message: t("common.success"), reset: true };
      });
      document.querySelectorAll("[data-report]").forEach((btn) => btn.addEventListener("click", async () => {
        await DB.setReportPublished(btn.dataset.report, btn.dataset.published === "true");
        location.reload();
      }));
      document.querySelectorAll("[data-verify]").forEach((btn) => btn.addEventListener("click", async () => {
        await DB.setUpdateVerification(btn.dataset.verify, "verified");
        location.reload();
      }));
    }, 0);
    return html;
  }

  window.INAI_PAGES_APP = {
    dashboard, requests, requestNew, requestDetail, profile, volunteerApply,
    organizationPortal, orgInitiatives, orgInitiativeDetail, initiativeNew,
    admin, adminRequests, adminOrganizations, adminInitiatives, adminVolunteers, adminUsers, adminReports,
  };
})();
