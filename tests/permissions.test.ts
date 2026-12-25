import { describe, expect, it } from "vitest";
import { dictionaries, formatINR, pick, translate } from "@/lib/i18n/format";
import {
  canAccessAdmin,
  canChangeRole,
  canGrantRole,
  canManageInitiative,
  canSubmitInitiative,
  canVerifyDonation,
  canViewInitiativePublicly,
  canViewSupportRequest,
} from "@/lib/rbac";
import { uniqueSlug } from "@/lib/slug";
import { safeUploadName, validateUpload } from "@/lib/uploads";

describe("role-based access rules", () => {
  const user = { id: "user-1", role: "user" as const };
  const orgOwner = { id: "org-1", role: "organization" as const };
  const admin = { id: "admin-1", role: "admin" as const };

  it("only admins can access admin functions", () => {
    expect(canAccessAdmin("admin")).toBe(true);
    expect(canAccessAdmin("organization")).toBe(false);
    expect(canAccessAdmin("user")).toBe(false);
    expect(canAccessAdmin(null)).toBe(false);
    expect(canVerifyDonation("admin")).toBe(true);
    expect(canVerifyDonation("user")).toBe(false);
  });

  it("organisations can submit initiatives only when verified and owned", () => {
    const verifiedOrg = { owner_id: "org-1", status: "verified" as const };
    expect(canSubmitInitiative(orgOwner, verifiedOrg)).toBe(true);
    expect(canSubmitInitiative(orgOwner, { owner_id: "org-1", status: "pending" as const })).toBe(
      false,
    );
    expect(
      canSubmitInitiative(orgOwner, { owner_id: "someone-else", status: "verified" as const }),
    ).toBe(false);
    expect(canSubmitInitiative(user, verifiedOrg)).toBe(false);
    expect(canSubmitInitiative(orgOwner, null)).toBe(false);
  });

  it("initiative management is limited to the owner or an admin", () => {
    const initiative = { created_by: "org-1", status: "pending" };
    expect(canManageInitiative(orgOwner, initiative)).toBe(true);
    expect(canManageInitiative(admin, initiative)).toBe(true);
    expect(canManageInitiative(user, initiative)).toBe(false);
    expect(canManageInitiative({ ...orgOwner, id: "org-2" }, initiative)).toBe(false);
  });

  it("support requests stay private to their owner and admins", () => {
    const request = { user_id: "user-1" };
    expect(canViewSupportRequest(user, request)).toBe(true);
    expect(canViewSupportRequest(admin, request)).toBe(true);
    expect(canViewSupportRequest({ ...user, id: "user-2" }, request)).toBe(false);
    expect(canViewSupportRequest(null, request)).toBe(false);
  });

  it("unapproved initiatives never appear publicly", () => {
    expect(canViewInitiativePublicly("published")).toBe(true);
    expect(canViewInitiativePublicly("completed")).toBe(true);
    expect(canViewInitiativePublicly("pending")).toBe(false);
    expect(canViewInitiativePublicly("rejected")).toBe(false);
    expect(canViewInitiativePublicly("pending", { viewerId: "org-1", createdBy: "org-1" })).toBe(true);
    expect(canViewInitiativePublicly("pending", { viewerId: "user-9", createdBy: "org-1" })).toBe(false);
  });

  it("nobody can change their own role and only admins can change roles", () => {
    expect(canChangeRole(admin, "user-1")).toBe(true);
    expect(canChangeRole(admin, admin.id)).toBe(false);
    expect(canChangeRole(orgOwner, "user-1")).toBe(false);
    expect(canGrantRole("admin")).toBe(true);
    expect(canGrantRole("superuser")).toBe(false);
  });
});

describe("uploads and slugs", () => {
  it("accepts only allowed mime types up to 5 MB", () => {
    expect(validateUpload({ type: "application/pdf", size: 1024 }).ok).toBe(true);
    expect(validateUpload({ type: "image/svg+xml", size: 1024 }).ok).toBe(false);
    expect(validateUpload({ type: "image/png", size: 6 * 1024 * 1024 }).ok).toBe(false);
    expect(validateUpload({ type: "image/png", size: 0 }).ok).toBe(false);
  });

  it("strips paths from upload names", () => {
    expect(safeUploadName("../../etc/passwd")).toBe("passwd");
    expect(safeUploadName("Aadhaar card (scan).pdf")).toBe("Aadhaar-card-scan-.pdf");
    expect(safeUploadName("///")).toBe("document");
  });

  it("builds readable unique slugs", () => {
    expect(uniqueSlug("Village Library at Kilpennathur", "AB-12cd34")).toBe(
      "village-library-at-kilpennathur-ab12cd",
    );
    expect(uniqueSlug("!!!", "xyz")).toBe("initiative-xyz");
  });
});

describe("localisation", () => {
  it("has the same key set in English and Tamil", () => {
    const enKeys = Object.keys(dictionaries.en).sort();
    const taKeys = Object.keys(dictionaries.ta).sort();
    expect(taKeys).toEqual(enKeys);
  });

  it("has no empty or untranslated stub values", () => {
    for (const locale of ["en", "ta"] as const) {
      for (const [key, value] of Object.entries(dictionaries[locale])) {
        expect(value.trim().length, `${locale}:${key}`).toBeGreaterThan(0);
      }
    }
    expect(dictionaries.ta["nav.home"]).not.toBe(dictionaries.en["nav.home"]);
  });

  it("interpolates variables in both languages", () => {
    expect(translate("en", "initiatives.results", { count: 3 })).toBe("3 initiatives found");
    expect(translate("ta", "initiatives.results", { count: 3 })).toContain("3");
    expect(translate("en", "initiative.progress", { percent: 42 })).toBe("42% of goal recorded");
    expect(translate("en", "footer.rights", { year: 2026 })).toContain("2026");
  });

  it("falls back to English when a Tamil column is empty", () => {
    expect(pick("ta", "English title", "")).toBe("English title");
    expect(pick("ta", "English title", "தமிழ் தலைப்பு")).toBe("தமிழ் தலைப்பு");
    expect(pick("en", "English title", "தமிழ் தலைப்பு")).toBe("English title");
  });

  it("formats Indian rupee amounts", () => {
    expect(formatINR(1500)).toContain("1,500");
    expect(formatINR("100000")).toContain("1,00,000");
    expect(formatINR(null)).toBe("—");
  });
});
