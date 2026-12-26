/* LocalStorage-backed demo store seeded from the original MVP's scripts/seed.mjs data. */
(function () {
  const KEY = "inai_demo_store_v2";
  const SESSION_KEY = "inai_demo_session";

  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }
  async function hashPassword(password, salt) {
    salt = salt || "inai-demo-salt";
    const data = new TextEncoder().encode(salt + ":" + password);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function verifyPassword(password, hash) {
    return (await hashPassword(password)) === hash;
  }
  function uid(prefix) {
    return (prefix || "id") + "-" + ((crypto.randomUUID && crypto.randomUUID()) || Date.now() + Math.random().toString(16).slice(2));
  }
  async function read() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (_) {}
    if (!raw) {
      const store = deepClone(window.INAI_SEED);
      const passwordHash = await hashPassword(window.INAI_CONFIG.demoPassword);
      store.users = store.users.map((u) => ({
        id: "demo-user-" + u.key,
        email: u.email,
        full_name: u.full_name,
        role: u.role,
        city: "Tiruvannamalai",
        locale: "en",
        password_hash: passwordHash,
      }));
      write(store);
      return store;
    }
    try { return JSON.parse(raw); } catch (_) { localStorage.removeItem(KEY); return read(); }
  }
  function write(store) {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {}
  }
  function reset() {
    localStorage.removeItem(KEY);
    localStorage.removeItem(SESSION_KEY);
  }
  function getSession() { try { return localStorage.getItem(SESSION_KEY); } catch (_) { return null; } }
  function setSession(id) {
    try { id ? localStorage.setItem(SESSION_KEY, id) : localStorage.removeItem(SESSION_KEY); } catch (_) {}
  }
  function assert(cond, msg) { if (!cond) throw new Error(msg || "Permission denied"); }
  function audit(store, actor, action, entityType, entityId, metadata) {
    store.auditLogs.unshift({
      id: uid("audit"), actor_id: actor ? actor.id : null, actor_role: actor ? actor.role : null,
      action, entity_type: entityType, entity_id: entityId || null, metadata: metadata || {},
      created_at: new Date().toISOString(),
    });
  }
  function notify(store, userId, titleEn, titleTa, bodyEn, bodyTa, link, type) {
    store.notifications.unshift({
      id: uid("notif"), user_id: userId, title_en: titleEn, title_ta: titleTa || "",
      body_en: bodyEn || "", body_ta: bodyTa || "", link: link || "", type: type || "general",
      read_at: null, created_at: new Date().toISOString(),
    });
  }
  window.INAI_STORE = { read, write, reset, getSession, setSession, hashPassword, verifyPassword, uid, assert, audit, notify };
})();
