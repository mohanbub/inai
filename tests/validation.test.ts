import { describe, expect, it } from "vitest";
import {
  contactSchema,
  initiativeSchema,
  registerSchema,
  supportRequestSchema,
} from "@/lib/validation";

describe("validation schemas", () => {
  it("requires matching passwords and alphanumeric strength on registration", () => {
    const base = {
      full_name: "Meena Sundaram",
      email: "MEENA@Example.com",
      district: "Tiruvannamalai",
      role: "user" as const,
      language: "en" as const,
    };
    expect(registerSchema.safeParse({ ...base, password: "short", confirm_password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "abcdefgh", confirm_password: "abcdefgh" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, password: "Password1", confirm_password: "Other1234" }).success).toBe(false);
    const ok = registerSchema.safeParse({ ...base, password: "Password1", confirm_password: "Password1" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.email).toBe("meena@example.com");
  });

  it("enforces minimum description length and valid enums for support requests", () => {
    expect(
      supportRequestSchema.safeParse({
        title: "Need books",
        description: "too short",
        category: "education",
      }).success,
    ).toBe(false);
    const ok = supportRequestSchema.safeParse({
      title: "Need school books",
      description: "We need Tamil workbooks for five children in our hamlet.",
      category: "education",
      urgency: "high",
    });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.privacy_level).toBe("limited");
  });

  it("rejects initiatives whose end date precedes the start date", () => {
    const input = {
      title: "Reading Corner",
      summary: "A community reading space for village school children.",
      description: "Volunteers will curate Tamil and English books and run weekly reading sessions.",
      category: "education",
      start_date: "2026-08-01",
      end_date: "2026-02-01",
    };
    expect(initiativeSchema.safeParse(input).success).toBe(false);
    expect(initiativeSchema.safeParse({ ...input, end_date: "2026-12-01" }).success).toBe(true);
  });

  it("validates contact form inputs", () => {
    expect(contactSchema.safeParse({ name: "A", email: "bad", subject: "Hi", message: "Hello" }).success).toBe(false);
    expect(
      contactSchema.safeParse({
        name: "Arun",
        email: "arun@example.com",
        subject: "Partnership",
        message: "We would like to partner on an initiative.",
      }).success,
    ).toBe(true);
  });
});
