/* Unified data API: Supabase (RLS-enforced) when configured, otherwise localStorage demo mode. */
(function () {
  const S = window.INAI_STORE;
  const cfg = window.INAI_CONFIG;
  let mode = "demo";
  let supabase = null;
  const { assert } = S;

  async function init() {
    if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
      try {
        const mod = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
        supabase = mod.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        mode = "supabase";
      } catch (err) {
        console.warn("Supabase SDK unavailable; falling back to demo mode", err);
        mode = "demo";
      }
    }
    return mode;
  }

  function currentProfileFromStore(store) {
    const id = S.getSession();
    return id ? store.profiles.find((p) => p.id === id) || null : null;
  }
  async function actor() {
    if (mode === "supabase") {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", userData.user.id).maybeSingle();
      return data || null;
    }
    return currentProfileFromStore(await S.read());
  }
  async function requireActor() {
    const a = await actor();
    assert(a, "Please sign in to continue.");
    return a;
  }
  async function requireAdmin() {
    const a = await requireActor();
    assert(a.role === "admin", "Administrator access required.");
    return a;
  }
  async function requireOrgOwner(orgId) {
    const a = await requireActor();
    if (mode === "demo") {
      const store = await S.read();
      const org = store.organizations.find((o) => o.id === orgId);
      assert(org && (org.owner_id === a.id || a.role === "admin"), "Permission denied.");
    }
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
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    assert(user && (await S.verifyPassword(password, user.password_salt, user.password_hash)), "Invalid email or password.");
    S.setSession(user.id);
    return store.profiles.find((p) => p.id === user.id);
  }

  async function register(input) {
    if (mode === "supabase") {
      const { data, error } = await supabase.auth.signUp({
        email: input.email.toLowerCase(),
        password: input.password,
        options: { data: { full_name: input.full_name, phone: input.phone || "", district: input.district, role: input.role, language: input.language } },
      });
      if (error) throw new Error(error.message);
      return { needsConfirmation: !data.session };
    }
    const store = await S.read();
    assert(!store.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase()), "An account with this email already exists.");
    const id = S.uid();
    const cred = await S.hashPassword(input.password);
    const now = new Date().toISOString();
    store.users.push({ id, email: input.email.toLowerCase(), password_salt: cred.salt, password_hash: cred.hash });
    store.profiles.push({
      id, full_name: input.full_name, email: input.email.toLowerCase(), phone: input.phone || null,
      district: input.district || cfg.pilotDistrict, language: input.language || "en", role: input.role,
      bio: null, skills: [], is_verified: false, created_at: now, updated_at: now,
    });
    S.audit(store, id, "auth.register", "profile", id);
    S.write(store);
    S.setSession(id);
    return { needsConfirmation: false };
  }

  async function logout() {
    if (mode === "supabase") await supabase.auth.signOut();
    S.setSession(null);
  }

  async function resetPassword(email) {
    if (mode === "supabase") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.href });
      if (error) throw new Error(error.message);
    }
  }

  async function updateProfile(input) {
    const a = await requireActor();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("profiles").update(input).eq("id", a.id).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const p = store.profiles.find((x) => x.id === a.id);
    Object.assign(p, input, { updated_at: new Date().toISOString() });
    S.write(store);
    return p;
  }

  async function listUsers() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("profiles").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).profiles.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async function changeRole(userId, role) {
    const a = await requireAdmin();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("profiles").update({ role }).eq("id", userId).select("*").single();
      if (error) throw new Error(error.message);
      await audit("user.role_change", "profile", userId, { role });
      return data;
    }
    const store = await S.read();
    const p = store.profiles.find((x) => x.id === userId);
    assert(p, "User not found.");
    assert(p.role !== "admin" || role === "admin", "Cannot demote an administrator.");
    p.role = role;
    p.updated_at = new Date().toISOString();
    S.audit(store, a.id, "user.role_change", "profile", userId, { role });
    S.write(store);
    return p;
  }

  /* ---------- Support requests ---------- */
  function publicRequest(r) {
    const { id, title, description, category, urgency, district, status, privacy_level, created_at } = r;
    return { id, title, description, category, urgency, district, status, privacy_level, created_at };
  }
  async function listPublicRequests(filters) {
    const f = filters || {};
    if (mode === "supabase") {
      let q = supabase.from("support_requests").select("*").eq("privacy_level", "public").eq("status", "open");
      if (f.category) q = q.eq("category", f.category);
      if (f.district) q = q.eq("district", f.district);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(100);
      if (error) throw new Error(error.message);
      return (data || []).map(publicRequest);
    }
    const store = await S.read();
    return store.support_requests
      .filter((r) => r.privacy_level === "public" && r.status === "open" && (!f.category || r.category === f.category) && (!f.district || r.district === f.district))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).map(publicRequest);
  }
  async function listMyRequests() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("support_requests").select("*").eq("requester_id", a.id).order("created_at", { ascending: false })).data || [];
    return (await S.read()).support_requests.filter((r) => r.requester_id === a.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function listAllRequests() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("support_requests").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).support_requests.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function getRequest(id) {
    const a = await actor();
    if (mode === "supabase") {
      const { data } = await supabase.from("support_requests").select("*").eq("id", id).maybeSingle();
      return data || null;
    }
    const store = await S.read();
    const r = store.support_requests.find((x) => x.id === id);
    if (!r) return null;
    const allowed = a && (a.role === "admin" || r.requester_id === a.id || r.assigned_volunteer_id === a.id || (r.privacy_level === "public" && r.status === "open"));
    return allowed ? r : null;
  }
  async function createRequest(input) {
    const a = await requireActor();
    const now = new Date().toISOString();
    const row = { ...input, requester_id: a.id, status: "open", assigned_volunteer_id: null, admin_notes: null, created_at: now, updated_at: now };
    if (mode === "supabase") {
      const { data, error } = await supabase.from("support_requests").insert(row).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const r = { id: S.uid(), ...row };
    store.support_requests.unshift(r);
    S.audit(store, a.id, "request.create", "support_request", r.id);
    S.write(store);
    return r;
  }
  async function updateRequestStatus(id, input) {
    const a = await requireAdmin();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("support_requests").update({ status: input.status, admin_notes: input.admin_notes || null, assigned_volunteer_id: input.assigned_volunteer_id || null }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("request.status_update", "support_request", id, { status: input.status });
      return data;
    }
    const store = await S.read();
    const r = store.support_requests.find((x) => x.id === id);
    assert(r, "Request not found.");
    r.status = input.status;
    r.admin_notes = input.admin_notes || null;
    r.assigned_volunteer_id = input.assigned_volunteer_id || null;
    r.updated_at = new Date().toISOString();
    S.audit(store, a.id, "request.status_update", "support_request", id, { status: input.status });
    S.write(store);
    return r;
  }

  /* ---------- Organizations ---------- */
  async function listVerifiedOrgs() {
    if (mode === "supabase") return (await supabase.from("organizations").select("*").eq("verification_status", "verified").order("name")).data || [];
    return (await S.read()).organizations.filter((o) => o.verification_status === "verified").sort((a, b) => a.name.localeCompare(b.name));
  }
  async function listAllOrgs() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("organizations").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).organizations.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function getOrgByOwner(ownerId) {
    if (mode === "supabase") return (await supabase.from("organizations").select("*").eq("owner_id", ownerId).maybeSingle()).data || null;
    return (await S.read()).organizations.find((o) => o.owner_id === ownerId) || null;
  }
  async function getOrgBySlug(slug) {
    if (mode === "supabase") return (await supabase.from("organizations").select("*").eq("slug", slug).maybeSingle()).data || null;
    return (await S.read()).organizations.find((o) => o.slug === slug) || null;
  }
  function slugify(name) {
    return String(name || "").toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 70) || "organization";
  }
  async function createOrg(input) {
    const a = await requireActor();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      let slug = slugify(input.name);
      if (await getOrgBySlug(slug)) slug += "-" + Date.now().toString(36).slice(-4);
      const { data, error } = await supabase.from("organizations").insert({ ...input, slug, owner_id: a.id }).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    assert(!store.organizations.some((o) => o.owner_id === a.id), "Organization already exists for this account.");
    let slug = slugify(input.name);
    if (store.organizations.some((o) => o.slug === slug)) slug += "-" + Date.now().toString(36).slice(-4);
    const org = {
      id: S.uid(), owner_id: a.id, slug, ...input, verification_status: "pending",
      verification_notes: null, verified_by: null, verified_at: null, created_at: now, updated_at: now,
    };
    store.organizations.push(org);
    S.audit(store, a.id, "organization.create", "organization", org.id);
    S.write(store);
    return org;
  }
  async function updateOrg(id, input) {
    const a = await requireActor();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("organizations").update(input).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    const org = store.organizations.find((o) => o.id === id);
    assert(org && (org.owner_id === a.id || a.role === "admin"), "Permission denied.");
    Object.assign(org, input, { updated_at: new Date().toISOString() });
    S.write(store);
    return org;
  }
  async function setOrgVerification(id, status, notes) {
    const a = await requireAdmin();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("organizations").update({
        verification_status: status, verification_notes: notes || null,
        verified_by: status === "verified" ? a.id : null, verified_at: status === "verified" ? now : null,
      }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("organization.verification", "organization", id, { status });
      return data;
    }
    const store = await S.read();
    const org = store.organizations.find((o) => o.id === id);
    assert(org, "Organization not found.");
    org.verification_status = status;
    org.verification_notes = notes || null;
    org.verified_by = status === "verified" ? a.id : null;
    org.verified_at = status === "verified" ? now : null;
    org.updated_at = now;
    if (status === "verified") {
      const owner = store.profiles.find((p) => p.id === org.owner_id);
      if (owner) owner.is_verified = true;
    }
    S.audit(store, a.id, "organization.verification", "organization", id, { status });
    S.write(store);
    return org;
  }

  /* ---------- Initiatives ---------- */
  function hydrate(store, initiative) {
    const org = store.organizations.find((o) => o.id === initiative.organization_id) || null;
    return { ...initiative, organization: org ? { id: org.id, name: org.name, slug: org.slug, district: org.district, verification_status: org.verification_status, focus_areas: org.focus_areas } : null };
  }
  async function listPublicInitiatives(filters) {
    const f = filters || {};
    if (mode === "supabase") {
      let q = supabase.from("initiatives").select("*").in("status", ["approved", "completed"]);
      if (f.category) q = q.eq("category", f.category);
      if (f.district) q = q.eq("district", f.district);
      if (f.q) q = q.or(`title.ilike.%${f.q}%,summary.ilike.%${f.q}%`);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(100);
      if (error) throw new Error(error.message);
      const orgs = (await supabase.from("organizations").select("id, name, slug, district, verification_status, focus_areas")).data || [];
      const map = Object.fromEntries(orgs.map((o) => [o.id, o]));
      return (data || []).map((i) => ({ ...i, organization: map[i.organization_id] || null }));
    }
    const store = await S.read();
    return store.initiatives.filter((i) => ["approved", "completed"].includes(i.status)
      && (!f.category || i.category === f.category)
      && (!f.district || i.district === f.district)
      && (!f.q || (i.title + " " + i.summary).toLowerCase().includes(f.q.toLowerCase())))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).map((i) => hydrate(store, i));
  }
  async function listAllInitiatives() {
    await requireAdmin();
    if (mode === "supabase") {
      const { data } = await supabase.from("initiatives").select("*").order("created_at", { ascending: false });
      const orgs = (await supabase.from("organizations").select("id, name, slug, district, verification_status, focus_areas")).data || [];
      const map = Object.fromEntries(orgs.map((o) => [o.id, o]));
      return (data || []).map((i) => ({ ...i, organization: map[i.organization_id] || null }));
    }
    const store = await S.read();
    return store.initiatives.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map((i) => hydrate(store, i));
  }
  async function listOrgInitiatives(orgId) {
    await requireOrgOwner(orgId);
    if (mode === "supabase") return (await supabase.from("initiatives").select("*").eq("organization_id", orgId).order("created_at", { ascending: false })).data || [];
    return (await S.read()).initiatives.filter((i) => i.organization_id === orgId).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function getInitiative(id) {
    if (mode === "supabase") {
      const { data } = await supabase.from("initiatives").select("*").eq("id", id).maybeSingle();
      if (!data) return null;
      const { data: orgData } = await supabase.from("organizations").select("id, name, slug, district, verification_status, focus_areas").eq("id", data.organization_id).maybeSingle();
      return { ...data, organization: orgData || null };
    }
    const store = await S.read();
    const i = store.initiatives.find((x) => x.id === id);
    if (!i) return null;
    const a = currentProfileFromStore(store);
    const isPublic = ["approved", "completed"].includes(i.status);
    const org = store.organizations.find((o) => o.id === i.organization_id);
    if (!isPublic && (!a || (a.role !== "admin" && org?.owner_id !== a.id))) return null;
    return hydrate(store, i);
  }
  async function createInitiative(input) {
    const a = await requireActor();
    if (mode === "supabase") {
      const org = await getOrgByOwner(a.id);
      assert(org, "Create your organization profile first.");
      assert(org.verification_status === "verified", "Your organization must be verified first.");
      const { data, error } = await supabase.from("initiatives").insert({ ...input, organization_id: org.id, status: "pending_review" }).select("*").single();
      if (error) throw new Error(error.message);
      await audit("initiative.create", "initiative", data.id);
      return data;
    }
    const store = await S.read();
    const org = store.organizations.find((o) => o.owner_id === a.id);
    assert(org, "Create your organization profile first.");
    assert(org.verification_status === "verified", "Your organization must be verified first.");
    const now = new Date().toISOString();
    const item = { id: S.uid(), organization_id: org.id, ...input, target_beneficiaries: Number(input.target_beneficiaries || 0), status: "pending_review", admin_notes: null, reviewed_by: null, reviewed_at: null, created_at: now, updated_at: now };
    store.initiatives.unshift(item);
    S.audit(store, a.id, "initiative.create", "initiative", item.id);
    S.write(store);
    return item;
  }
  async function setInitiativeStatus(id, status, notes) {
    const a = await requireAdmin();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("initiatives").update({ status, admin_notes: notes || null, reviewed_by: a.id, reviewed_at: now }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("initiative.review", "initiative", id, { status });
      return data;
    }
    const store = await S.read();
    const i = store.initiatives.find((x) => x.id === id);
    assert(i, "Initiative not found.");
    i.status = status;
    i.admin_notes = notes || null;
    i.reviewed_by = a.id;
    i.reviewed_at = now;
    i.updated_at = now;
    S.audit(store, a.id, "initiative.review", "initiative", id, { status });
    S.write(store);
    return i;
  }

  /* ---------- Progress reports ---------- */
  function withContext(store, u) {
    const i = store.initiatives.find((x) => x.id === u.initiative_id);
    const org = i ? store.organizations.find((o) => o.id === i.organization_id) : null;
    return { ...u, initiative_title: i ? i.title : "Initiative", organization_name: org ? org.name : "Organization" };
  }
  async function listUpdates(initiativeId, verifiedOnly) {
    if (mode === "supabase") {
      let q = supabase.from("initiative_updates").select("*").eq("initiative_id", initiativeId);
      if (verifiedOnly) q = q.eq("verification_status", "verified");
      return (await q.order("created_at", { ascending: false })).data || [];
    }
    const store = await S.read();
    const a = currentProfileFromStore(store);
    const i = store.initiatives.find((x) => x.id === initiativeId);
    const org = i ? store.organizations.find((o) => o.id === i.organization_id) : null;
    return store.initiative_updates.filter((u) => u.initiative_id === initiativeId
      && (!verifiedOnly || a?.role === "admin" || org?.owner_id === a?.id || u.verification_status === "verified"))
      .sort((x, y) => y.created_at.localeCompare(x.created_at));
  }
  async function listVerifiedUpdates() {
    if (mode === "supabase") {
      const { data } = await supabase.from("initiative_updates").select("*, initiatives(title, organizations(name))").eq("verification_status", "verified").order("created_at", { ascending: false }).limit(100);
      return (data || []).map((row) => {
        const { initiatives, ...u } = row;
        return { ...u, initiative_title: initiatives?.title || "Initiative", organization_name: initiatives?.organizations?.name || "Organization" };
      });
    }
    const store = await S.read();
    return store.initiative_updates.filter((u) => u.verification_status === "verified")
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).map((u) => withContext(store, u));
  }
  async function listAllUpdates() {
    await requireAdmin();
    if (mode === "supabase") {
      const { data } = await supabase.from("initiative_updates").select("*, initiatives(title, organizations(name))").order("created_at", { ascending: false }).limit(200);
      return (data || []).map((row) => {
        const { initiatives, ...u } = row;
        return { ...u, initiative_title: initiatives?.title || "Initiative", organization_name: initiatives?.organizations?.name || "Organization" };
      });
    }
    const store = await S.read();
    return store.initiative_updates.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map((u) => withContext(store, u));
  }
  async function createUpdate(initiativeId, input) {
    const a = await requireActor();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("initiative_updates").insert({ ...input, initiative_id: initiativeId, reported_by: a.id }).select("*").single();
      if (error) throw new Error(error.message);
      await audit("update.create", "initiative_update", data.id);
      return data;
    }
    const store = await S.read();
    const i = store.initiatives.find((x) => x.id === initiativeId);
    const org = i ? store.organizations.find((o) => o.id === i.organization_id) : null;
    assert(org && org.owner_id === a.id, "Only the organization owner can submit progress reports.");
    const u = { id: S.uid(), initiative_id: initiativeId, title: input.title, body: input.body, progress_percent: Number(input.progress_percent || 0), reported_by: a.id, verification_status: "pending", verified_by: null, verified_at: null, created_at: now, updated_at: now };
    store.initiative_updates.unshift(u);
    S.audit(store, a.id, "update.create", "initiative_update", u.id);
    S.write(store);
    return u;
  }
  async function setUpdateVerification(id, status) {
    const a = await requireAdmin();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("initiative_updates").update({ verification_status: status, verified_by: status === "verified" ? a.id : null, verified_at: status === "verified" ? now : null }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("update.verification", "initiative_update", id, { status });
      return data;
    }
    const store = await S.read();
    const u = store.initiative_updates.find((x) => x.id === id);
    assert(u, "Progress report not found.");
    u.verification_status = status;
    u.verified_by = status === "verified" ? a.id : null;
    u.verified_at = status === "verified" ? now : null;
    u.updated_at = now;
    S.audit(store, a.id, "update.verification", "initiative_update", id, { status });
    S.write(store);
    return u;
  }

  /* ---------- Volunteers ---------- */
  async function getVolunteerApp() {
    const a = await requireActor();
    if (mode === "supabase") return (await supabase.from("volunteer_applications").select("*").eq("user_id", a.id).maybeSingle()).data || null;
    return (await S.read()).volunteer_applications.find((v) => v.user_id === a.id) || null;
  }
  async function listVolunteerApps() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("volunteer_applications").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).volunteer_applications.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function submitVolunteer(input) {
    const a = await requireActor();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("volunteer_applications").insert({ ...input, user_id: a.id }).select("*").single();
      if (error) throw new Error(error.message);
      return data;
    }
    const store = await S.read();
    assert(!store.volunteer_applications.some((v) => v.user_id === a.id), "You have already submitted an application.");
    const v = { id: S.uid(), user_id: a.id, ...input, status: "pending", reviewed_by: null, reviewed_at: null, created_at: now, updated_at: now };
    store.volunteer_applications.unshift(v);
    S.audit(store, a.id, "volunteer.apply", "volunteer_application", v.id);
    S.write(store);
    return v;
  }
  async function setVolunteerStatus(id, status) {
    const a = await requireAdmin();
    const now = new Date().toISOString();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("volunteer_applications").update({ status, reviewed_by: a.id, reviewed_at: now }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("volunteer.review", "volunteer_application", id, { status });
      return data;
    }
    const store = await S.read();
    const v = store.volunteer_applications.find((x) => x.id === id);
    assert(v, "Application not found.");
    v.status = status;
    v.reviewed_by = a.id;
    v.reviewed_at = now;
    v.updated_at = now;
    S.audit(store, a.id, "volunteer.review", "volunteer_application", id, { status });
    S.write(store);
    return v;
  }

  /* ---------- Reports, contact, stats, audit ---------- */
  async function listPublishedReports() {
    if (mode === "supabase") return (await supabase.from("impact_reports").select("*").eq("published", true).order("created_at", { ascending: false })).data || [];
    return (await S.read()).impact_reports.filter((r) => r.published).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function listAllReports() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("impact_reports").select("*").order("created_at", { ascending: false })).data || [];
    return (await S.read()).impact_reports.slice().sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async function createReport(input) {
    const a = await requireAdmin();
    const now = new Date().toISOString();
    const row = { ...input, created_by: a.id, created_at: now, updated_at: now };
    if (mode === "supabase") {
      const { data, error } = await supabase.from("impact_reports").insert(row).select("*").single();
      if (error) throw new Error(error.message);
      await audit("report.create", "impact_report", data.id);
      return data;
    }
    const store = await S.read();
    const r = { id: S.uid(), ...row };
    store.impact_reports.unshift(r);
    S.audit(store, a.id, "report.create", "impact_report", r.id);
    S.write(store);
    return r;
  }
  async function setReportPublished(id, published) {
    const a = await requireAdmin();
    if (mode === "supabase") {
      const { data, error } = await supabase.from("impact_reports").update({ published }).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      await audit("report.publish", "impact_report", id, { published });
      return data;
    }
    const store = await S.read();
    const r = store.impact_reports.find((x) => x.id === id);
    assert(r, "Report not found.");
    r.published = published;
    r.updated_at = new Date().toISOString();
    S.audit(store, a.id, "report.publish", "impact_report", id, { published });
    S.write(store);
    return r;
  }
  async function createContactMessage(input) {
    if (mode === "supabase") {
      const { error } = await supabase.from("contact_messages").insert(input);
      if (error) throw new Error(error.message);
      return true;
    }
    const store = await S.read();
    store.contact_messages.unshift({ id: S.uid(), ...input, status: "new", created_at: new Date().toISOString() });
    S.write(store);
    return true;
  }
  async function audit(action, entityType, entityId, metadata) {
    if (mode !== "supabase") return;
    const a = await actor();
    await supabase.from("audit_logs").insert({ actor_id: a ? a.id : null, action, entity_type: entityType, entity_id: entityId || null, metadata: metadata || {} });
  }
  async function listAuditLogs() {
    await requireAdmin();
    if (mode === "supabase") return (await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200)).data || [];
    return (await S.read()).audit_logs.slice(0, 200);
  }
  async function getStats() {
    if (mode === "supabase") {
      const [orgs, inits, requests, updates] = await Promise.all([
        supabase.from("organizations").select("id", { count: "exact" }).eq("verification_status", "verified"),
        supabase.from("initiatives").select("id, target_beneficiaries").in("status", ["approved", "completed"]),
        supabase.from("support_requests").select("id", { count: "exact" }).eq("status", "open"),
        supabase.from("initiative_updates").select("id", { count: "exact" }).eq("verification_status", "verified"),
      ]);
      return {
        verifiedOrganizations: orgs.count || 0, approvedInitiatives: (inits.data || []).length,
        openRequests: requests.count || 0, verifiedReports: updates.count || 0,
        beneficiariesReached: (inits.data || []).reduce((s, i) => s + Number(i.target_beneficiaries || 0), 0),
      };
    }
    const store = await S.read();
    const approved = store.initiatives.filter((i) => ["approved", "completed"].includes(i.status));
    return {
      verifiedOrganizations: store.organizations.filter((o) => o.verification_status === "verified").length,
      approvedInitiatives: approved.length,
      openRequests: store.support_requests.filter((r) => r.status === "open").length,
      verifiedReports: store.initiative_updates.filter((u) => u.verification_status === "verified").length,
      beneficiariesReached: approved.reduce((s, i) => s + Number(i.target_beneficiaries || 0), 0),
    };
  }

  window.INAI_DB = {
    init, get mode() { return mode; }, actor, requireActor, requireAdmin,
    login, register, logout, resetPassword, updateProfile, listUsers, changeRole,
    listPublicRequests, listMyRequests, listAllRequests, getRequest, createRequest, updateRequestStatus,
    listVerifiedOrgs, listAllOrgs, getOrgByOwner, getOrgBySlug, createOrg, updateOrg, setOrgVerification,
    listPublicInitiatives, listAllInitiatives, listOrgInitiatives, getInitiative, createInitiative, setInitiativeStatus,
    listUpdates, listVerifiedUpdates, listAllUpdates, createUpdate, setUpdateVerification,
    getVolunteerApp, listVolunteerApps, submitVolunteer, setVolunteerStatus,
    listPublishedReports, listAllReports, createReport, setReportPublished, createContactMessage,
    getStats, listAuditLogs,
  };
})();
