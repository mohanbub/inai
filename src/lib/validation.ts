import { z } from "zod";
import {
  AVAILABILITY_TYPES,
  INITIATIVE_CATEGORIES,
  PRIVACY_LEVELS,
  REQUEST_CATEGORIES,
  REQUEST_STATUSES,
  REQUEST_URGENCIES,
  ROLES,
  VERIFICATION_STATUSES,
} from "@/types/domain";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().nullable().transform((v) => (v === "" ? null : v ?? null));

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120),
    email: z.email().max(254).transform((v) => v.toLowerCase()),
    password: z
      .string()
      .min(8)
      .max(128)
      .regex(/[A-Za-z]/, "Password must contain a letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirm_password: z.string(),
    phone: optionalText(30),
    district: z.string().trim().min(2).max(80).default("Tiruvannamalai"),
    role: z.enum(["user", "volunteer", "organization"]),
    language: z.enum(["en", "ta"]).default("en"),
  })
  .refine((v) => v.password === v.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const loginSchema = z.object({
  email: z.email().transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: optionalText(30),
  district: z.string().trim().min(2).max(80),
  language: z.enum(["en", "ta"]),
  bio: optionalText(1000),
  skills: z.array(z.string().trim().min(1).max(40)).max(20),
});

export const supportRequestSchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(4000),
  category: z.enum(REQUEST_CATEGORIES),
  urgency: z.enum(REQUEST_URGENCIES).default("medium"),
  district: z.string().trim().min(2).max(80).default("Tiruvannamalai"),
  location_detail: optionalText(300),
  needed_by: optionalText(20),
  privacy_level: z.enum(PRIVACY_LEVELS).default("limited"),
});

export const requestStatusSchema = z.object({
  status: z.enum(REQUEST_STATUSES),
  admin_notes: optionalText(2000),
  assigned_volunteer_id: z.uuid().optional().nullable(),
});

export const organizationSchema = z.object({
  name: z.string().trim().min(2).max(160),
  registration_number: optionalText(80),
  description: z.string().trim().min(20).max(4000),
  focus_areas: z.array(z.string().trim().min(1).max(50)).max(15),
  district: z.string().trim().min(2).max(80).default("Tiruvannamalai"),
  address: optionalText(400),
  contact_email: z.email().max(254),
  contact_phone: optionalText(30),
  website: optionalText(300),
});

export const initiativeSchema = z
  .object({
    title: z.string().trim().min(5).max(180),
    summary: z.string().trim().min(20).max(500),
    description: z.string().trim().min(30).max(8000),
    category: z.enum(INITIATIVE_CATEGORIES),
    district: z.string().trim().min(2).max(80).default("Tiruvannamalai"),
    location_detail: optionalText(300),
    target_beneficiaries: z.coerce.number().int().min(0).max(1000000).default(0),
    start_date: optionalText(20),
    end_date: optionalText(20),
    submit: z.boolean().default(false),
  })
  .refine((v) => !v.start_date || !v.end_date || v.start_date <= v.end_date, {
    message: "End date must be after start date",
    path: ["end_date"],
  });

export const initiativeUpdateSchema = z.object({
  title: z.string().trim().min(5).max(160),
  body: z.string().trim().min(20).max(4000),
  progress_percent: z.coerce.number().int().min(0).max(100).default(0),
});

export const volunteerApplicationSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.email().max(254),
  phone: z.string().trim().min(6).max(30),
  district: z.string().trim().min(2).max(80).default("Tiruvannamalai"),
  areas_of_interest: z.array(z.string().trim().min(1).max(50)).min(1).max(10),
  availability: z.enum(AVAILABILITY_TYPES),
  skills: z.string().trim().max(1000).default(""),
  motivation: z.string().trim().min(20).max(2000),
});

export const impactReportSchema = z.object({
  title: z.string().trim().min(5).max(180),
  summary: z.string().trim().min(20).max(2000),
  period_label: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80).default("Tiruvannamalai"),
  metrics: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
  published: z.boolean().default(false),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(254),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(4000),
});

export const verificationSchema = z.object({
  status: z.enum(VERIFICATION_STATUSES),
  notes: optionalText(2000),
});

export const roleChangeSchema = z.object({
  role: z.enum(ROLES),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
