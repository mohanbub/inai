import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    getAll: () => [...jar.entries()].map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => { jar.set(name, value); },
    delete: (name: string) => { jar.delete(name); },
  }),
}));

let originalCwd: string;
let tempDir: string;

beforeAll(() => {
  originalCwd = process.cwd();
  tempDir = mkdtempSync(join(tmpdir(), "inai-test-"));
  process.chdir(tempDir);
});

afterAll(() => {
  process.chdir(originalCwd);
  rmSync(tempDir, { recursive: true, force: true });
});

describe("LocalRepository end-to-end flows", () => {
  it("authenticates seed users and enforces role-based permissions", async () => {
    const { LocalRepository } = await import("@/lib/data/local");
    const repo = new LocalRepository();

    expect(await repo.getCurrentUser()).toBeNull();

    await expect(
      repo.login({ email: "resident@local.inai", password: "WrongPassword" }),
    ).rejects.toThrow("Invalid email or password");

    const resident = await repo.login({ email: "resident@local.inai", password: "Resident@12345" });
    expect(resident.role).toBe("user");
    expect((await repo.getCurrentUser())?.id).toBe(resident.id);

    await expect(repo.listAllRequests()).rejects.toThrow("Administrator access required");
    await expect(repo.listUsers()).rejects.toThrow("Administrator access required");

    // Resident can create a request and see it, but only public open requests are listed publicly.
    const created = await repo.createRequest(resident.id, {
      title: "Tamil story books for children",
      description: "Our village reading group needs age-appropriate Tamil story books.",
      category: "education",
      urgency: "medium",
      district: "Tiruvannamalai",
      location_detail: "Private address",
      needed_by: null,
      privacy_level: "limited",
    });
    expect(created.status).toBe("open");
    expect((await repo.listRequestsForUser(resident.id)).some((r) => r.id === created.id)).toBe(true);
    expect((await repo.listPublicRequests()).some((r) => r.id === created.id)).toBe(false);

    // Switch to admin and verify moderation flows.
    const admin = await repo.login({ email: "admin@local.inai", password: "Admin@12345" });
    expect(admin.role).toBe("admin");
    const updated = await repo.updateRequestStatus(admin.id, created.id, {
      status: "in_review",
      admin_notes: "Checking with local volunteers",
    });
    expect(updated.status).toBe("in_review");
    expect(updated.admin_notes).toContain("local volunteers");

    const org = await repo.getOrganizationByOwner(
      "22222222-2222-4222-8222-222222222222",
    );
    expect(org?.verification_status).toBe("verified");
    const reviewed = await repo.setInitiativeStatus(
      admin.id,
      "66666666-6666-4666-8666-666666666663",
      "approved",
      "Approved for pilot",
    );
    expect(reviewed.status).toBe("approved");
    expect((await repo.listPublicInitiatives()).some((i) => i.id === reviewed.id)).toBe(true);

    await expect(repo.changeUserRole(admin.id, admin.id, "user")).rejects.toThrow(
      "Cannot demote an administrator",
    );
    await repo.logout();
    expect(await repo.getCurrentUser()).toBeNull();
  });
});
