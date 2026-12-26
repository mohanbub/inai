import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type {
  AuditLog,
  ContactMessage,
  ImpactReport,
  Initiative,
  InitiativeUpdate,
  Organization,
  Profile,
  SupportRequest,
  VolunteerApplication,
} from "@/types/domain";

export interface LocalUserRecord {
  id: string;
  email: string;
  password_hash: string;
  password_salt: string;
}

export interface LocalStore {
  users: LocalUserRecord[];
  profiles: Profile[];
  organizations: Organization[];
  support_requests: SupportRequest[];
  volunteer_applications: VolunteerApplication[];
  initiatives: Initiative[];
  initiative_updates: InitiativeUpdate[];
  impact_reports: ImpactReport[];
  contact_messages: ContactMessage[];
  audit_logs: AuditLog[];
}

export const DATA_DIR = join(process.cwd(), ".data");
export const STORE_FILE = join(DATA_DIR, "store.json");
const SECRET_FILE = join(DATA_DIR, ".secret");
export const SESSION_COOKIE = "inai_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function getSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(SECRET_FILE)) {
    writeFileSync(SECRET_FILE, randomBytes(48).toString("hex"), { mode: 0o600 });
  }
  return readFileSync(SECRET_FILE, "utf8");
}

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expected: string): boolean {
  const derived = Buffer.from(scryptSync(password, salt, 64).toString("hex"), "hex");
  const actual = Buffer.from(expected, "hex");
  return derived.length === actual.length && timingSafeEqual(derived, actual);
}

export function signSession(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  ).toString("base64url");
  const sig = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      exp?: number;
    };
    if (!data.sub || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data.sub;
  } catch {
    return null;
  }
}

function seedStore(): LocalStore {
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
  const ids = {
    admin: "11111111-1111-4111-8111-111111111111",
    orgOwner: "22222222-2222-4222-8222-222222222222",
    volunteer: "33333333-3333-4333-8333-333333333333",
    resident: "44444444-4444-4444-8444-444444444444",
    org: "55555555-5555-4555-8555-555555555555",
    init1: "66666666-6666-4666-8666-666666666661",
    init2: "66666666-6666-4666-8666-666666666662",
    init3: "66666666-6666-4666-8666-666666666663",
  };

  const credentials: Array<[string, string, string, string, Profile["role"], string]> = [
    [ids.admin, "admin@local.inai", "Admin@12345", "INAI Administrator", "admin", "Tiruvannamalai"],
    [ids.orgOwner, "org@local.inai", "Org@12345", "Ananya Krishnan", "organization", "Tiruvannamalai"],
    [ids.volunteer, "volunteer@local.inai", "Volunteer@12345", "Karthik Raman", "volunteer", "Tiruvannamalai"],
    [ids.resident, "resident@local.inai", "Resident@12345", "Meena Sundaram", "user", "Tiruvannamalai"],
  ];

  const users: LocalUserRecord[] = [];
  const profiles: Profile[] = [];
  for (const [id, email, password, full_name, role, district] of credentials) {
    const { salt, hash } = hashPassword(password);
    users.push({ id, email, password_salt: salt, password_hash: hash });
    profiles.push({
      id,
      full_name,
      email,
      phone: "+91 98765 00000",
      district,
      language: "en",
      role,
      bio: null,
      skills: [],
      avatar_url: null,
      is_verified: role === "admin",
      created_at: daysAgo(40),
      updated_at: daysAgo(40),
    });
  }

  return {
    users,
    profiles,
    organizations: [
      {
        id: ids.org,
        owner_id: ids.orgOwner,
        name: "Tiruvannamalai Community Collective",
        slug: "tiruvannamalai-community-collective",
        registration_number: "TN-REG-2024-0081",
        description:
          "A local community organization coordinating education, basic-needs, and livelihood support across Tiruvannamalai district.",
        focus_areas: ["education", "community", "livelihood"],
        district: "Tiruvannamalai",
        address: "Arunachala South Street, Tiruvannamalai",
        contact_email: "hello@tccollective.example",
        contact_phone: "+91 98765 11111",
        website: null,
        verification_status: "verified",
        verification_notes: "Registration documents and field visit verified.",
        verified_by: ids.admin,
        verified_at: daysAgo(25),
        created_at: daysAgo(40),
        updated_at: daysAgo(25),
      },
    ],
    support_requests: [
      {
        id: "77777777-7777-4777-8777-777777777771",
        requester_id: ids.resident,
        title: "Study materials for village school children",
        description:
          "Seeing notebooks and workbooks for children preparing for primary school examinations in our hamlet.",
        category: "education",
        urgency: "medium",
        district: "Tiruvannamalai",
        location_detail: "Near Kilipattu village",
        needed_by: null,
        status: "open",
        privacy_level: "public",
        assigned_volunteer_id: null,
        admin_notes: null,
        created_at: daysAgo(3),
        updated_at: daysAgo(3),
      },
      {
        id: "77777777-7777-4777-8777-777777777772",
        requester_id: ids.resident,
        title: "Accessibility ramp assistance for elder resident",
        description:
          "Support needed to make a home entrance accessible for an elderly resident using a wheelchair.",
        category: "accessibility",
        urgency: "high",
        district: "Tiruvannamalai",
        location_detail: "Private address withheld",
        needed_by: null,
        status: "in_review",
        privacy_level: "limited",
        assigned_volunteer_id: null,
        admin_notes: "Reviewing with local volunteer network.",
        created_at: daysAgo(2),
        updated_at: daysAgo(1),
      },
      {
        id: "77777777-7777-4777-8777-777777777773",
        requester_id: ids.resident,
        title: "Emergency ration kit for a family",
        description: "A family in our street needs short-term grocery and essential supplies.",
        category: "basic_needs",
        urgency: "critical",
        district: "Tiruvannamalai",
        location_detail: "Private address withheld",
        needed_by: null,
        status: "matched",
        privacy_level: "limited",
        assigned_volunteer_id: ids.volunteer,
        admin_notes: "Matched with a local volunteer.",
        created_at: daysAgo(5),
        updated_at: daysAgo(2),
      },
    ],
    volunteer_applications: [],
    initiatives: [
      {
        id: ids.init1,
        organization_id: ids.org,
        title: "Reading Corners for Rural Schools",
        summary:
          "Setting up community reading corners with Tamil and English books in five Tiruvannamalai village schools.",
        description:
          "Reading Corners partners with village school teachers to create welcoming reading spaces, curate age-appropriate Tamil and English books, and train student volunteers to keep the corners active weekly.",
        category: "education",
        district: "Tiruvannamalai",
        location_detail: "Five schools around Tiruvannamalai block",
        target_beneficiaries: 450,
        start_date: "2026-02-01",
        end_date: "2026-08-31",
        status: "approved",
        admin_notes: null,
        reviewed_by: ids.admin,
        reviewed_at: daysAgo(20),
        created_at: daysAgo(30),
        updated_at: daysAgo(20),
      },
      {
        id: ids.init2,
        organization_id: ids.org,
        title: "Community Water & Sanitation Drive",
        summary:
          "Repairing hand pumps and conducting hygiene awareness sessions across three wards.",
        description:
          "A resident-led effort to restore drinking water points and run practical hygiene workshops with local health workers, prioritizing households without reliable access.",
        category: "community",
        district: "Tiruvannamalai",
        location_detail: "Municipal wards 4, 7 and 9",
        target_beneficiaries: 1200,
        start_date: "2026-01-15",
        end_date: "2026-06-30",
        status: "approved",
        admin_notes: null,
        reviewed_by: ids.admin,
        reviewed_at: daysAgo(18),
        created_at: daysAgo(28),
        updated_at: daysAgo(18),
      },
      {
        id: ids.init3,
        organization_id: ids.org,
        title: "Skill Sharing for Young Livelihoods",
        summary: "Free weekend workshops in tailoring, computer basics, and local craft skills.",
        description:
          "Volunteer artisans and graduates offer structured weekend skill sessions for youth seeking sustainable local livelihoods, with follow-up mentorship.",
        category: "livelihood",
        district: "Tiruvannamalai",
        location_detail: "Town community hall",
        target_beneficiaries: 180,
        start_date: "2026-03-01",
        end_date: "2026-09-30",
        status: "pending_review",
        admin_notes: null,
        reviewed_by: null,
        reviewed_at: null,
        created_at: daysAgo(2),
        updated_at: daysAgo(2),
      },
    ],
    initiative_updates: [
      {
        id: "88888888-8888-4888-8888-888888888881",
        initiative_id: ids.init1,
        title: "Two reading corners opened",
        body: "Bookshelves installed and 320 books catalogued with the help of 14 local volunteers. Weekly reading sessions have begun.",
        progress_percent: 40,
        reported_by: ids.orgOwner,
        verification_status: "verified",
        verified_by: ids.admin,
        verified_at: daysAgo(6),
        created_at: daysAgo(8),
        updated_at: daysAgo(6),
      },
      {
        id: "88888888-8888-4888-8888-888888888882",
        initiative_id: ids.init2,
        title: "Three hand pumps restored",
        body: "Repairs completed in wards 4 and 7 with community participation; hygiene sessions reached 210 households.",
        progress_percent: 60,
        reported_by: ids.orgOwner,
        verification_status: "verified",
        verified_by: ids.admin,
        verified_at: daysAgo(4),
        created_at: daysAgo(5),
        updated_at: daysAgo(4),
      },
    ],
    impact_reports: [
      {
        id: "99999999-9999-4999-8999-999999999991",
        title: "INAI Pilot — Community Impact Summary",
        summary:
          "Early findings from the Tiruvannamalai pilot: local verification, resident-led requests, and transparent progress reporting.",
        period_label: "2026 Q1",
        district: "Tiruvannamalai",
        metrics: {
          "Approved initiatives": 2,
          "Verified progress reports": 2,
          "Beneficiaries reached": 1650,
          "Volunteer hours": 240,
        },
        published: true,
        created_by: ids.admin,
        created_at: daysAgo(10),
        updated_at: daysAgo(10),
      },
    ],
    contact_messages: [],
    audit_logs: [],
  };
}

let queue: Promise<unknown> = Promise.resolve();

export function withStore<T>(fn: (store: LocalStore) => T | Promise<T>): Promise<T> {
  const run = async () => {
    mkdirSync(DATA_DIR, { recursive: true });
    if (!existsSync(STORE_FILE)) {
      writeFileSync(STORE_FILE, JSON.stringify(seedStore(), null, 2), { mode: 0o600 });
    }
    const store = JSON.parse(readFileSync(STORE_FILE, "utf8")) as LocalStore;
    const result = await fn(store);
    const tmp = `${STORE_FILE}.${randomUUID()}.tmp`;
    writeFileSync(tmp, JSON.stringify(store, null, 2), { mode: 0o600 });
    renameSync(tmp, STORE_FILE);
    return result;
  };
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

export function newId(): string {
  return randomUUID();
}
