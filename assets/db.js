/* Unified data API for the original INAI schema — Supabase (RLS) or localStorage demo. */
(function () {
  const S = window.INAI_STORE;
  const cfg = window.INAI_CONFIG;
  const { assert } = S;
  let mode = "demo";
  let supabase = null;

  async function init() {
    if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
      try {
        const mod = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
        supabase = mod.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        mode = "supabase";
      } catch (err) {
        console.warn("Supabase SDK unavailable; using demo data", err);
        mode = "demo";
      }
    }
    return mode;
  }

  async function actor() {
    if (mode === "supabase") {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      return data || null;
    }
    const id = S.getSession();
    return id ? (await S.read()).users.find((u) => u.id === id) || null : null;
  }
  async function requireActor() {
    const a = await actor();
    assert(a, "Please sign in to continue.");
    return a;
  }
  async function requireAdmin() {
    const a = await requireActor();
    assert(a.role === "admin", "common.notAuthorized");
    return a;
  }

  async function login(email, password) {
    email = String(email || "").trim().toLowerCase();
    if (mode === "supabase") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error("Invalid email or password.");
      return actor();
    }
    const store = await S.read();
    const u = store.users.find((x) => x.email.toLowerCase() === email);
    assert(u && (await S.verifyPassword(password, u.password_hash)), "Invalid email or password.");
    S.setSession(u.id);
    return u;
  }
  async function register(input) {
    if (mode === "supabase") {
      const { data, error } = await supabase.auth.signUp({
        email: input.email.toLowerCase(), password: input.password,
        options: { data: { full_name: input.full_name, locale: input.locale } },
      });
      if (error) throw new Error(error.message);
      return { needsConfirmation: !data.session };
    }
    const store = await S.read();
    assert(!store.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase()), "An account with this email already exists.");
    const u = {
      id: S.uid("user"), email: input.email.toLowerCase(), full_name: input.full_name,
      role: "user", city: "Tiruvannamalai", locale: input.locale || "en",
      password_hash: await S.hashPassword(input.password),
    };
    store.users.push(u);
    S.audit(store, u, "auth.register", "profile", u.id);
    S.write(store);
    S.setSession(u.id);
    return { needsConfirmation: false };
  }
  async function logout() {
    if (mode === "supabase") await supabase.auth.signOut();
    S.setSession(null);
  }
  async function updateProfile(input) {
    const a = await requireActor();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("profiles").update(input).eq("id", a.id).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const u = store.users.find((x) => x.id === a.id);
    Object.assign(u, input);
    S.write(store);
    return u;
  }
  async function listUsers() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("profiles").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).users;
  }

  /* ---------- Public reads ---------- */
  async function getCategories() {
    if (mode === "supabase") return (await supabase.from("categories").select("*").order("sort_order")).data || [];
    return (await S.read()).categories.slice().sort((a, b) => a.sort_order - b.sort_order);
  }
  async function getVerifiedOrganizations() {
    if (mode === "supabase") return (await supabase.from("organizations").select("*").eq("status", "verified").order("name")).data || [];
    return (await S.read()).organizations.filter((o) => o.status === "verified");
  }
  async function getPublishedInitiatives(filters) {
    const f = filters || {};
    if (mode === "supabase") {
      let q = supabase.from("initiatives").select("*, organizations(name, status), categories(name_en, name_ta, slug)").in("status", ["published", "completed"]);
      if (f.category) q = q.eq("categories.slug", f.category);
      if (f.district) q = q.eq("location_district", f.district);
      if (f.q) q = q.or(`title_en.ilike.%${f.q}%,summary_en.ilike.%${f.q}%`);
      const { data, error } = await q.order("published_at", { ascending: false }).limit(100);
      if (error) throw new Error(error.message);
      return (data || []).map((row) => ({
        ...row,
        organization_name: row.organizations ? row.organizations.name : "INAI",
        category_slug: row.categories ? row.categories.slug : "",
      }));
    }
    const store = await S.read();
    const cats = Object.fromEntries(store.categories.map((c) => [c.id, c.slug]));
    return store.initiatives
      .filter((i) => ["published", "completed"].includes(i.status)
        && (!f.category || cats[i.category_id] === f.category)
        && (!f.district || i.location_district === f.district)
        && (!f.q || (i.title_en + " " + i.summary_en).toLowerCase().includes(f.q.toLowerCase())))
      .sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""))
      .map((i) => ({ ...i, organization_name: i.organization_name, category_slug: cats[i.category_id] || "" }));
  }
  async function getInitiativeBySlug(slug) {
    if (mode === "supabase") {
      const { data } = await supabase.from("initiatives").select("*, organizations(name, status), categories(name_en, name_ta, slug)").eq("slug", slug).maybeSingle();
      if (!data) return null;
      return { ...data, organization_name: data.organizations ? data.organizations.name : "INAI", category_slug: data.categories ? data.categories.slug : "" };
    }
    const store = await S.read();
    const i = store.initiatives.find((x) => x.slug === slug);
    if (!i) return null;
    const cat = store.categories.find((c) => c.id === i.category_id);
    return { ...i, category_slug: cat ? cat.slug : "" };
  }
  async function getVerifiedDonations(initiativeId) {
    if (mode === "supabase") return (await supabase.from("donations").select("*").eq("initiative_id", initiativeId).eq("status", "verified")).data || [];
    return (await S.read()).donations.filter((d) => d.initiative_id === initiativeId && d.status === "verified");
  }
  async function getPublishedReports() {
    if (mode === "supabase") return (await supabase.from("reports").select("*").eq("status", "published").order("published_at", { ascending: false })).data || [];
    return (await S.read()).reports.filter((r) => r.status === "published").sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""));
  }
  async function getStats() {
    const [initiatives, orgs, reports] = await Promise.all([getPublishedInitiatives(), getVerifiedOrganizations(), getPublishedReports()]);
    const donations = mode === "supabase"
      ? (await supabase.from("donations").select("amount").eq("status", "verified")).data || []
      : (await S.read()).donations.filter((d) => d.status === "verified");
    return {
      initiatives: initiatives.length,
      organizations: orgs.length,
      districts: new Set(initiatives.map((i) => i.location_district).filter(Boolean)).size,
      reports: reports.length,
      verifiedSupport: donations.reduce((sum, d) => sum + Number(d.amount || 0), 0),
    };
  }

  /* ---------- Support requests ---------- */
  async function createSupportRequest(input) {
    const a = await requireActor();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("support_requests").insert({ ...input, user_id: a.id, status: "submitted" }).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const r = {
      id: S.uid("sr"), reference_code: "ANN-SR-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
      user_id: a.id, ...input, status: "submitted", review_notes: null, created_at: now, updated_at: now, is_demo: false,
    };
    store.supportRequests.unshift(r);
    S.notify(store, a.id, "Support request received", "ஆதரவு கோரிக்கை பெறப்பட்டது", "Reference " + r.reference_code, "", "dashboard-requests.html", "request");
    S.audit(store, a, "support_request.create", "support_request", r.id);
    S.write(store);
    return r;
  }
  async function listMyRequests() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("support_requests").select("*").eq("user_id", a.id).order("created_at", { ascending: false })).data || [];
    return (await S.read()).supportRequests.filter((r) => r.user_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at));
  }
  async function listAllRequests() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("support_requests").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).supportRequests.slice().sort((x, y) => y.created_at.localeCompare(x.created_at));
  }
  async function updateRequestStatus(id, status, reviewNotes) {
    const a = await requireAdmin();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("support_requests").update({ status, review_notes: reviewNotes || null, reviewed_by: a.id, reviewed_at: new Date().toISOString() }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("support_request.review", "support_request", id, { status });
      return data;
    }
    const store = await S.read();
    const r = store.supportRequests.find((x) => x.id === id);
    assert(r, "Request not found.");
    r.status = status;
    r.review_notes = reviewNotes || null;
    r.reviewed_at = new Date().toISOString();
    S.notify(store, r.user_id, "Support request updated", "ஆதரவு கோரிக்கை புதுப்பிக்கப்பட்டது", "Status: " + status, "", "dashboard-requests.html", "request");
    S.audit(store, a, "support_request.review", "support_request", id, { status });
    S.write(store);
    return r;
  }

  /* ---------- Organizations & initiatives ---------- */
  async function getMyOrganization() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("organizations").select("*").eq("owner_id", a.id).maybeSingle()).data || null;
    const store = await S.read();
    return store.organizations.find((o) => o.owner_id === a.id) || null;
  }
  async function listAllOrganizations() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("organizations").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).organizations;
  }
  async function registerOrganization(input) {
    const a = await requireActor();
    assert(a.role !== "admin", "Administrators cannot register organizations");
    if (mode === "supabase") {
      const { data, error } = await supabase.rpc("register_organization", {
        p_name: input.name, p_registration_number: input.registration_number || null,
        p_description: input.description, p_contact_email: input.contact_email,
        p_contact_phone: input.contact_phone, p_city: input.city || "Tiruvannamalai",
        p_district: input.district || "Tiruvannamalai", p_website: input.website || null,
      });
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    assert(!store.organizations.some((o) => o.owner_id === a.id), "An organization profile already exists for this account");
    const org = {
      id: S.uid("org"), owner_id: a.id, ...input, status: "pending", is_demo: false,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };
    store.organizations.push(org);
    a.role = "organization";
    S.notify(store, a.id, "Organization profile submitted", "அமைப்பு சுயவிவரம் சமர்ப்பிக்கப்பட்டது",
      "Your organization profile is awaiting verification by the INAI team.", "", "dashboard-organization.html", "organization");
    S.audit(store, a, "organization.register", "organization", org.id);
    S.write(store);
    return org.id;
  }
  async function setOrganizationStatus(id, status) {
    const a = await requireAdmin();
    if (mode === "supabase") {
      const { error } = await supabase.from("organizations").update({ status, verified_at: status === "verified" ? new Date().toISOString() : null, verified_by: a.id }).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const store = await S.read();
      const o = store.organizations.find((x) => x.id === id);
      assert(o, "Organization not found.");
      o.status = status;
      o.verified_at = status === "verified" ? new Date().toISOString() : null;
      S.audit(store, a, "organization.status", "organization", id, { status });
      S.write(store);
    }
  }
  async function listMyInitiatives() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("initiatives").select("*").eq("created_by", a.id).order("created_at", { ascending: false })).data || [];
    const store = await S.read();
    return store.initiatives.filter((i) => i.created_by === a.id).sort((x, y) => (y.created_at || y.published_at || "").localeCompare(x.created_at || x.published_at || ""));
  }
  async function listAllInitiatives() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("initiatives").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).initiatives.slice().sort((x, y) => (y.created_at || y.published_at || "").localeCompare(x.created_at || x.published_at || ""));
  }
  async function createInitiative(input) {
    const a = await requireActor();
    const org = await getMyOrganization();
    assert(org && org.status === "verified", "Your organization must be verified before submitting initiatives.");
    const slug = String(input.title_en).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").slice(0, 60) + "-" + Date.now().toString(36).slice(-4);
    const now = new Date().toISOString();
    const row = {
      ...input, slug, created_by: a.id, organization_id: org.id, status: "pending",
      is_demo: false, donations_enabled: false, created_at: now, updated_at: now,
    };
    if (mode === "supabase") {
      const { data, error } = await supabase.from("initiatives").insert(row).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const item = { id: S.uid("init"), ...row, organization_name: org.name };
    store.initiatives.unshift(item);
    S.audit(store, a, "initiative.create", "initiative", item.id);
    S.write(store);
    return item;
  }
  async function setInitiativeStatus(id, status, reviewNotes) {
    const a = await requireAdmin();
    if (mode === "supabase") {
      const { error } = await supabase.from("initiatives").update({ status, review_notes: reviewNotes || null, reviewed_by: a.id, reviewed_at: new Date().toISOString(), published_at: status === "published" ? new Date().toISOString() : null }).eq("id", id);
      if (error) throw new Error(error.message);
      await audit("initiative.review", "initiative", id, { status });
      return;
    }
    const store = await S.read();
    const i = store.initiatives.find((x) => x.id === id);
    assert(i, "Initiative not found.");
    i.status = status;
    i.review_notes = reviewNotes || null;
    i.published_at = status === "published" ? new Date().toISOString() : null;
    S.notify(store, i.created_by, "Initiative status updated", "முயற்சி நிலை புதுப்பிக்கப்பட்டது", "Status: " + status, "", "dashboard-organization-initiatives.html", "initiative");
    S.audit(store, a, "initiative.review", "initiative", id, { status });
    S.write(store);
  }

  /* ---------- Pledges (non-transactional only) ---------- */
  async function recordPledge(input) {
    const a = await requireActor();
    const amount = Number(input.amount);
    assert(amount >= 100 && amount <= 1000000, "donate.min");
    const row = {
      initiative_id: input.initiative_id, donor_id: a.id, donor_name: input.donor_name,
      donor_email: input.donor_email, donor_type: input.donor_type || "individual",
      amount, currency: "INR", status: "pledged", payment_gateway: "none", is_demo: false,
      notes: "Non-transactional pledge. No payment has been collected.",
    };
    if (mode === "supabase") {
      const { data, error } = await supabase.from("donations").insert(row).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const d = {
      id: S.uid("dn"), reference_code: "ANN-DN-" + Math.random().toString(36).slice(2, 10).toUpperCase(),
      ...row, created_at: new Date().toISOString(),
    };
    store.donations.unshift(d);
    S.audit(store, a, "donation.pledge", "donation", d.id);
    S.write(store);
    return d;
  }

  /* ---------- Saved, notifications, contact, reports, audit ---------- */
  async function toggleSaved(initiativeId) {
    const a = await requireActor();
    if (mode === "supabase") {
      const { data } = await supabase.from("saved_initiatives").select("*").eq("user_id", a.id).eq("initiative_id", initiativeId).maybeSingle();
      if (data) { await supabase.from("saved_initiatives").delete().eq("user_id", a.id).eq("initiative_id", initiativeId); return false; }
      await supabase.from("saved_initiatives").insert({ user_id: a.id, initiative_id: initiativeId });
      return true;
    }
    const store = await S.read();
    const idx = store.saved.findIndex((s) => s.user_id === a.id && s.initiative_id === initiativeId);
    if (idx >= 0) { store.saved.splice(idx, 1); S.write(store); return false; }
    store.saved.push({ user_id: a.id, initiative_id: initiativeId, created_at: new Date().toISOString() });
    S.write(store);
    return true;
  }
  async function listSaved() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("saved_initiatives").select("initiative_id").eq("user_id", a.id)).data || [];
    return (await S.read()).saved.filter((s) => s.user_id === a.id).map((s) => s.initiative_id);
  }
  async function listNotifications() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("notifications").select("*").eq("user_id", a.id).order("created_at", { ascending: false })).data || [];
    return (await S.read()).notifications.filter((n) => n.user_id === a.id).sort((x, y) => y.created_at.localeCompare(x.created_at));
  }
  async function markNotificationsRead() {
    const a = await requireActor();
    if (mode === "supabase") { await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", a.id).is("read_at", null); return; }
    const store = await S.read();
    store.notifications.forEach((n) => { if (n.user_id === a.id && !n.read_at) n.read_at = new Date().toISOString(); });
    S.write(store);
  }
  async function submitContactMessage(input) {
    if (mode === "supabase") {
      const { error } = await supabase.from("contact_messages").insert(input);
      if (error) throw new Error(error.message);
      return true;
    }
    const store = await S.read();
    store.messages.unshift({ id: S.uid("msg"), ...input, status: "new", created_at: new Date().toISOString() });
    S.write(store);
    return true;
  }
  async function listContactMessages() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("contact_messages").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).messages;
  }
  async function createReport(input) {
    await requireAdmin();
    const row = { ...input, status: input.status || "draft", is_demo: false, created_by: (await actor()).id };
    if (mode === "supabase") {
      const { error } = await supabase.from("reports").insert(row);
      if (error) throw new Error(error.message);
      return;
    }
    const store = await S.read();
    store.reports.unshift({ id: S.uid("rep"), ...row, created_at: new Date().toISOString() });
    S.audit(store, await actor(), "report.create", "report", null);
    S.write(store);
  }
  async function listAllReports() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("reports").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).reports;
  }
  async function setReportStatus(id, status) {
    await requireAdmin();
    if (mode === "supabase") {
      const { error } = await supabase.from("reports").update({ status, published_at: status === "published" ? new Date().toISOString() : null }).eq("id", id);
      if (error) throw new Error(error.message);
      return;
    }
    const store = await S.read();
    const r = store.reports.find((x) => x.id === id);
    assert(r, "Report not found.");
    r.status = status;
    r.published_at = status === "published" ? new Date().toISOString() : null;
    S.audit(store, await actor(), "report.status", "report", id, { status });
    S.write(store);
  }
  async function listAuditLogs() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200)).data || [];
    return (await S.read()).auditLogs.slice(0, 200);
  }
  async function audit(action, entityType, entityId, metadata) {
    if (mode !== "supabase") return;
    const a = await actor();
    await supabase.from("audit_logs").insert({ actor_id: a ? a.id : null, actor_role: a ? a.role : null, action, entity_type: entityType, entity_id: entityId || null, metadata: metadata || {} });
  }

  window.INAI_DB = {
    init, get mode() { return mode; }, actor, requireActor, requireAdmin,
    login, register, logout, updateProfile, listUsers,
    getCategories, getVerifiedOrganizations, getPublishedInitiatives, getInitiativeBySlug,
    getVerifiedDonations, getPublishedReports, getStats,
    createSupportRequest, listMyRequests, listAllRequests, updateRequestStatus,
    getMyOrganization, listAllOrganizations, registerOrganization, setOrganizationStatus,
    listMyInitiatives, listAllInitiatives, createInitiative, setInitiativeStatus,
    recordPledge, toggleSaved, listSaved, listNotifications, markNotificationsRead,
    submitContactMessage, listContactMessages, createReport, listAllReports, setReportStatus,
    listAuditLogs, audit,
  };
})();
