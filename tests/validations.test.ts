import { describe, expect, it } from "vitest";
import {
  contactSchema,
  initiativeSchema,
  loginSchema,
  organizationSchema,
  pledgeSchema,
  reportSchema,
  signupSchema,
  supportRequestSchema,
} from "@/lib/validations";

const UUID = "3f1d8c9a-2b47-4e3f-9a51-0c2d7e8f9a10";

function firstError(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  if (result.success) return null;
  return { field: String(result.error?.issues[0]?.path[0]), message: result.error?.issues[0]?.message };
}

describe("auth schemas", () => {
  it("accepts a valid login", () => {
    expect(loginSchema.safeParse({ email: "Person@Example.org", password: "secret123" }).success).toBe(true);
  });

  it("rejects an invalid email with the translated key", () => {
    expect(firstError(loginSchema.safeParse({ email: "not-an-email", password: "x" }))).toEqual({
      field: "email",
      message: "validation.email",
    });
  });

  it("requires an 8 character password on sign up", () => {
    const result = signupSchema.safeParse({
      full_name: "Kavin Raj",
      email: "kavin@annai-demo.org",
      password: "short",
    });
    expect(result.success).toBe(false);
    expect(firstError(result)?.message).toBe("validation.password");
  });
});

describe("support request schema", () => {
  const base = {
    requester_name: "Kavin Raj",
    contact_phone: "+91 90000 00001",
    contact_email: "kavin@annai-demo.org",
    location_city: "Tiruvannamalai",
    location_district: "Tiruvannamalai",
    category_id: UUID,
    title: "School cycle for a student",
    description: "A student travelling six kilometres each day needs a cycle to attend school regularly.",
    amount_requested: "",
    consent: "on",
  };

  it("accepts a complete request with optional amount blank", () => {
    const result = supportRequestSchema.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.amount_requested).toBeUndefined();
  });

  it("requires consent", () => {
    const result = supportRequestSchema.safeParse({ ...base, consent: "" });
    expect(result.success).toBe(false);
    expect(firstError(result)).toEqual({ field: "consent", message: "validation.consent" });
  });

  it("rejects a non-uuid category", () => {
    const result = supportRequestSchema.safeParse({ ...base, category_id: "education" });
    expect(result.success).toBe(false);
    expect(firstError(result)?.field).toBe("category_id");
  });

  it("rejects a short description", () => {
    const result = supportRequestSchema.safeParse({ ...base, description: "too short" });
    expect(result.success).toBe(false);
    expect(firstError(result)?.message).toBe("validation.text");
  });

  it("rejects a negative amount", () => {
    const result = supportRequestSchema.safeParse({ ...base, amount_requested: "-50" });
    expect(result.success).toBe(false);
    expect(firstError(result)?.message).toBe("validation.amountOptional");
  });
});

describe("pledge schema", () => {
  const base = {
    initiative_id: UUID,
    amount: "500",
    donor_name: "Kavin Raj",
    donor_email: "kavin@annai-demo.org",
    donor_type: "individual",
    anonymous: "on",
  };

  it("accepts a pledge within bounds", () => {
    expect(pledgeSchema.safeParse(base).success).toBe(true);
  });

  it("rejects amounts below 100 and above 10,00,000", () => {
    expect(firstError(pledgeSchema.safeParse({ ...base, amount: "99" }))?.message).toBe("validation.amount");
    expect(firstError(pledgeSchema.safeParse({ ...base, amount: "1000001" }))?.message).toBe("validation.amount");
  });

  it("rejects a fabricated donor type", () => {
    expect(pledgeSchema.safeParse({ ...base, donor_type: "anonymous" }).success).toBe(false);
  });
});

describe("initiative and organisation schemas", () => {
  it("defaults an empty goal to zero", () => {
    const result = initiativeSchema.safeParse({
      title_en: "Village library at Kilpennathur",
      summary_en: "A reading room with library books and study desks for students.",
      description_en: "A full description of the initiative that is long enough to pass validation.",
      category_id: UUID,
      location_city: "Kilpennathur",
      location_district: "Tiruvannamalai",
      goal_amount: "",
      beneficiaries_target: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.goal_amount).toBe(0);
      expect(result.data.beneficiaries_target).toBeUndefined();
    }
  });

  it("rejects a website without scheme", () => {
    const result = organizationSchema.safeParse({
      name: "Meenakshi Trust",
      contact_email: "contact@annai-demo.org",
      contact_phone: "+91 4175 000001",
      city: "Tiruvannamalai",
      district: "Tiruvannamalai",
      website: "meenakshi-trust.demo",
    });
    expect(result.success).toBe(false);
    expect(firstError(result)).toEqual({ field: "website", message: "validation.url" });
  });
});

describe("report and contact schemas", () => {
  it("accepts a draft report with empty totals", () => {
    const result = reportSchema.safeParse({
      title_en: "Pilot transparency report",
      summary_en: "How the pilot reviewed submissions and recorded contributions.",
      report_type: "transparency",
      total_received: "",
      total_utilized: "",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.total_received).toBe(0);
      expect(result.data.period_start).toBeUndefined();
    }
  });

  it("requires a readable contact message", () => {
    const result = contactSchema.safeParse({
      name: "Kavin Raj",
      email: "kavin@annai-demo.org",
      subject: "Partnership",
      message: "short",
    });
    expect(result.success).toBe(false);
    expect(firstError(result)?.field).toBe("message");
  });
});
