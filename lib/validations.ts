import { z } from "zod";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{6,20}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Messages are i18n keys; server actions translate them with the request locale.
function uuidField(message = "validation.required") {
  return z.string().trim().regex(UUID_RE, { message });
}

function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, { message: "validation.text" })
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));
}

function optionalNumber() {
  return z.preprocess(
    (value) =>
      typeof value === "string"
        ? value.trim() === ""
          ? undefined
          : Number(value)
        : value,
    z
      .number({ message: "validation.number" })
      .positive({ message: "validation.amountOptional" })
      .max(100000000, { message: "validation.amountOptional" })
      .optional(),
  );
}

function numberWithMin(min: number, max: number, message: string, fallback = 0) {
  return z.preprocess(
    (value) =>
      typeof value === "string"
        ? value.trim() === ""
          ? fallback
          : Number(value)
        : value === undefined || value === null
          ? fallback
          : value,
    z.number({ message }).min(min, { message }).max(max, { message }),
  );
}

const trimmedName = z
  .string()
  .trim()
  .min(2, { message: "validation.name" })
  .max(120, { message: "validation.name" });

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(160, { message: "validation.email" })
  .regex(EMAIL_RE, { message: "validation.email" });

const phoneField = z.string().trim().regex(PHONE_RE, { message: "validation.phone" });

const titleField = z
  .string()
  .trim()
  .min(4, { message: "validation.title" })
  .max(160, { message: "validation.title" });

const summaryField = z
  .string()
  .trim()
  .min(10, { message: "validation.summary" })
  .max(400, { message: "validation.summary" });

const localityField = (message: string) =>
  z.string().trim().min(2, { message }).max(80, { message });

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, { message: "validation.required" }).max(72),
});

export const signupSchema = z.object({
  full_name: trimmedName,
  email: emailField,
  password: z
    .string()
    .min(8, { message: "validation.password" })
    .max(72, { message: "validation.password" }),
});

export const profileSchema = z.object({
  full_name: trimmedName,
  phone: z
    .string()
    .trim()
    .max(20, { message: "validation.phone" })
    .refine((value) => value === "" || PHONE_RE.test(value), {
      message: "validation.phone",
    })
    .transform((value) => (value === "" ? undefined : value)),
  city: optionalText(80),
});

export const supportRequestSchema = z.object({
  requester_name: trimmedName,
  contact_phone: phoneField,
  contact_email: emailField,
  location_city: localityField("validation.name"),
  location_district: localityField("validation.district"),
  category_id: uuidField("validation.category"),
  title: titleField,
  description: z
    .string()
    .trim()
    .min(20, { message: "validation.text" })
    .max(4000, { message: "validation.text" }),
  amount_requested: optionalNumber(),
  consent: z.literal("on", { message: "validation.consent" }),
});

export const contactSchema = z.object({
  name: trimmedName,
  email: emailField,
  subject: z
    .string()
    .trim()
    .min(2, { message: "validation.title" })
    .max(160, { message: "validation.title" }),
  message: z
    .string()
    .trim()
    .min(10, { message: "validation.text" })
    .max(4000, { message: "validation.text" }),
});

export const pledgeSchema = z.object({
  initiative_id: uuidField("validation.required"),
  amount: z.preprocess(
    (value) => (typeof value === "string" ? Number(value) : value),
    z
      .number({ message: "validation.amount" })
      .min(100, { message: "validation.amount" })
      .max(1000000, { message: "validation.amount" }),
  ),
  donor_name: trimmedName,
  donor_email: emailField,
  donor_type: z.enum(["individual", "organization"], {
    message: "validation.required",
  }),
  anonymous: z.string().optional(),
});

export const organizationSchema = z.object({
  name: trimmedName.max(160, { message: "validation.name" }),
  registration_number: optionalText(60),
  description: optionalText(4000),
  contact_email: emailField,
  contact_phone: phoneField,
  city: localityField("validation.name"),
  district: localityField("validation.district"),
  website: z
    .string()
    .trim()
    .max(200, { message: "validation.url" })
    .refine((value) => value === "" || URL_RE.test(value), {
      message: "validation.url",
    })
    .transform((value) => (value === "" ? undefined : value)),
});

export const initiativeSchema = z.object({
  title_en: titleField,
  title_ta: optionalText(160),
  summary_en: summaryField,
  summary_ta: optionalText(400),
  description_en: z
    .string()
    .trim()
    .min(20, { message: "validation.text" })
    .max(8000, { message: "validation.text" }),
  description_ta: optionalText(8000),
  category_id: uuidField("validation.category"),
  location_city: localityField("validation.name"),
  location_district: localityField("validation.district"),
  goal_amount: numberWithMin(0, 100000000, "validation.goal"),
  beneficiaries_target: optionalNumber(),
});

export const reportSchema = z.object({
  title_en: z
    .string()
    .trim()
    .min(4, { message: "validation.title" })
    .max(180, { message: "validation.title" }),
  title_ta: optionalText(180),
  summary_en: z
    .string()
    .trim()
    .min(10, { message: "validation.summary" })
    .max(600, { message: "validation.summary" }),
  summary_ta: optionalText(600),
  content_en: optionalText(8000),
  content_ta: optionalText(8000),
  report_type: z.enum(["transparency", "utilization", "annual"], {
    message: "validation.required",
  }),
  initiative_id: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && UUID_RE.test(value) ? value : undefined)),
  period_start: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && DATE_RE.test(value) ? value : undefined)),
  period_end: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && DATE_RE.test(value) ? value : undefined)),
  total_received: numberWithMin(0, 100000000, "validation.amount"),
  total_utilized: numberWithMin(0, 100000000, "validation.amount"),
  publish: z.string().optional(),
});

export const reviewInitiativeSchema = z.object({
  id: uuidField(),
  decision: z.enum(["approve", "reject", "archive", "complete", "enable_donations", "disable_donations"], {
    message: "validation.required",
  }),
  notes: optionalText(2000),
});

export const requestStatusSchema = z.object({
  id: uuidField(),
  status: z.enum(
    ["submitted", "under_review", "info_requested", "approved", "rejected", "fulfilled", "closed"],
    { message: "validation.required" },
  ),
  notes: optionalText(2000),
});

export const verifyDonationSchema = z.object({
  id: uuidField(),
  reference: z
    .string()
    .trim()
    .min(3, { message: "validation.reference" })
    .max(120, { message: "validation.reference" }),
  note: optionalText(500),
});

export const roleSchema = z.object({
  user_id: uuidField(),
  role: z.enum(["user", "organization", "admin"], { message: "validation.required" }),
});

export const messageStatusSchema = z.object({
  id: uuidField(),
  status: z.enum(["new", "read", "archived"], { message: "validation.required" }),
});

export const organizationDecisionSchema = z.object({
  id: uuidField(),
  decision: z.enum(["verify", "suspend"], { message: "validation.required" }),
});

export const documentSchema = z.object({
  kind: z.enum(["supporting_document", "registration_certificate", "report", "image"]),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type SupportRequestInput = z.infer<typeof supportRequestSchema>;
export type InitiativeInput = z.infer<typeof initiativeSchema>;
