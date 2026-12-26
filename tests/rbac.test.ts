import { describe, expect, it } from "vitest";
import { assertAdmin, assertAuthenticated } from "@/lib/auth/guards";
import { toPublicRequest } from "@/lib/utils";
import { allow } from "@/lib/rate-limit";
import type { Profile, SupportRequest } from "@/types/domain";

const profile = (role: Profile["role"]): Profile => ({
  id: "11111111-1111-4111-8111-111111111111",
  full_name: "Test User",
  email: "test@example.com",
  phone: null,
  district: "Tiruvannamalai",
  language: "en",
  role,
  bio: null,
  skills: [],
  avatar_url: null,
  is_verified: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

describe("authorization guards", () => {
  it("requires a signed-in user", () => {
    expect(() => assertAuthenticated(null)).toThrow("Authentication required");
    expect(() => assertAuthenticated(profile("user"))).not.toThrow();
  });

  it("allows only admins through assertAdmin", () => {
    expect(() => assertAdmin(null)).toThrow();
    expect(() => assertAdmin(profile("organization"))).toThrow("Administrator access required");
    expect(() => assertAdmin(profile("admin"))).not.toThrow();
  });
});

describe("privacy shaping", () => {
  it("strips requester, address, and admin notes from public requests", () => {
    const full: SupportRequest = {
      id: "req-1",
      requester_id: "secret-user",
      title: "Notebooks for children",
      description: "Need middle school notebooks.",
      category: "education",
      urgency: "medium",
      district: "Tiruvannamalai",
      location_detail: "Exact house address",
      needed_by: "2026-12-30",
      status: "open",
      privacy_level: "public",
      assigned_volunteer_id: null,
      admin_notes: "Internal note",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };
    const publicView = toPublicRequest(full);
    expect(publicView.title).toBe(full.title);
    expect("requester_id" in publicView).toBe(false);
    expect("location_detail" in publicView).toBe(false);
    expect("admin_notes" in publicView).toBe(false);
  });
});

describe("rate limiting", () => {
  it("blocks requests beyond the allowed window", () => {
    const key = `test-${Date.now()}`;
    expect(allow(key, 2, 10_000)).toBe(true);
    expect(allow(key, 2, 10_000)).toBe(true);
    expect(allow(key, 2, 10_000)).toBe(false);
  });
});
