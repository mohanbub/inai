import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signSession,
  verifyPassword,
  verifySession,
  withStore,
} from "@/lib/data/local-store";

describe("local store security primitives", () => {
  it("hashes and verifies passwords using scrypt with a per-user salt", () => {
    const a = hashPassword("Password1");
    const b = hashPassword("Password1");
    expect(a.hash).not.toBe(b.hash);
    expect(verifyPassword("Password1", a.salt, a.hash)).toBe(true);
    expect(verifyPassword("WrongPassword", a.salt, a.hash)).toBe(false);
  });

  it("signs and verifies session tokens, rejecting tampering", () => {
    const token = signSession("user-123");
    expect(verifySession(token)).toBe("user-123");
    expect(verifySession(`${token}tampered`)).toBeNull();
    expect(verifySession(undefined)).toBeNull();
  });

  it("persists store updates and seeds demo data on first access", async () => {
    const count = await withStore((store) => store.organizations.length);
    expect(count).toBeGreaterThan(0);
    const updated = await withStore((store) => {
      store.audit_logs.unshift({
        id: "test-audit",
        actor_id: null,
        action: "test.run",
        entity_type: "test",
        entity_id: null,
        metadata: {},
        created_at: new Date().toISOString(),
      });
      return store.audit_logs.length;
    });
    expect(updated).toBeGreaterThan(0);
    await withStore((store) => {
      store.audit_logs = store.audit_logs.filter((log) => log.id !== "test-audit");
    });
  });
});
