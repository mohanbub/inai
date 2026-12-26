// Seeds DEMO DATA for development. Every record it creates is flagged
// `is_demo = true` and is presented in the UI as demo data.
//
// Usage: node scripts/seed.mjs
// Password: set DEMO_SEED_PASSWORD, or a random one is generated and printed once.
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.development.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
const DB_URL = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;

if (!SUPABASE_URL || !SERVICE_KEY || !DB_URL) {
  throw new Error("Supabase credentials are not configured in the environment");
}

const passwordProvided = Boolean(process.env.DEMO_SEED_PASSWORD);
const password =
  process.env.DEMO_SEED_PASSWORD ?? `Annai-${randomBytes(6).toString("base64url")}`;

const parsedUrl = new URL(DB_URL);
parsedUrl.searchParams.delete("sslmode");

const pool = new pg.Pool({
  connectionString: parsedUrl.toString(),
  ssl: DB_URL.includes("localhost") ? false : { rejectUnauthorized: false },
});

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const DEMO_USERS = [
  {
    key: "admin",
    email: "admin@annai-demo.org",
    full_name: "ANNAI Demo Admin",
    role: "admin",
  },
  {
    key: "org1",
    email: "org1@annai-demo.org",
    full_name: "Meenakshi Trust Coordinator",
    role: "organization",
  },
  {
    key: "org2",
    email: "org2@annai-demo.org",
    full_name: "Annamalai Collective Coordinator",
    role: "organization",
  },
  {
    key: "user",
    email: "user@annai-demo.org",
    full_name: "Kavin Raj (Demo)",
    role: "user",
  },
];

const CATEGORIES = [
  {
    slug: "education",
    name_en: "Education support",
    name_ta: "கல்வி உதவி",
    description_en: "School fees, learning materials, libraries and tutoring for students.",
    description_ta: "பள்ளிக் கட்டணம், கற்றல் பொருட்கள், நூலகங்கள் மற்றும் மாணவர்களுக்கான பயிற்சி.",
    icon: "GraduationCap",
    sort_order: 1,
  },
  {
    slug: "healthcare",
    name_en: "Health & medical",
    name_ta: "சுகாதாரம் & மருத்துவம்",
    description_en: "Treatment support, medical camps and essential health supplies.",
    description_ta: "சிகிச்சை உதவி, மருத்துவ முகாம்கள் மற்றும் அத்தியாவசிய மருந்துப் பொருட்கள்.",
    icon: "Stethoscope",
    sort_order: 2,
  },
  {
    slug: "water",
    name_en: "Water & sanitation",
    name_ta: "நீர் & சுகாதாரம்",
    description_en: "Safe drinking water, storage, toilets and hygiene facilities.",
    description_ta: "பாதுகாப்பான குடிநீர், சேமிப்பு, கழிப்பறைகள் மற்றும் சுகாதார வசதிகள்.",
    icon: "Droplets",
    sort_order: 3,
  },
  {
    slug: "livelihoods",
    name_en: "Livelihoods & skills",
    name_ta: "வாழ்வாதாரம் & திறன்கள்",
    description_en: "Skills training, tools and small enterprise support for families.",
    description_ta: "திறன் பயிற்சி, கருவிகள் மற்றும் குடும்பங்களுக்கான சிறு தொழில் ஆதரவு.",
    icon: "Sprout",
    sort_order: 4,
  },
  {
    slug: "food",
    name_en: "Food & nutrition",
    name_ta: "உணவு & ஊட்டச்சத்து",
    description_en: "Community kitchens, ration support and nutrition programmes.",
    description_ta: "சமூக சமையலறைகள், ரேஷன் உதவி மற்றும் ஊட்டச்சத்து திட்டங்கள்.",
    icon: "Utensils",
    sort_order: 5,
  },
  {
    slug: "elder-care",
    name_en: "Elder care & accessibility",
    name_ta: "முதியோர் பராமரிப்பு & அணுகல்தன்மை",
    description_en: "Support for older residents and safer, more accessible spaces.",
    description_ta: "முதியோருக்கான ஆதரவு மற்றும் பாதுகாப்பான, அணுகக்கூடிய இடங்கள்.",
    icon: "Accessibility",
    sort_order: 6,
  },
];

const ORGANIZATIONS = [
  {
    userKey: "org1",
    name: "Meenakshi Trust (Demo)",
    registration_number: "TN/DEMO/2019/0012",
    description:
      "DEMO DATA. A community trust in Tiruvannamalai working on education, water and elder care with village committees.",
    website: "https://meenakshi-trust.demo",
    contact_email: "contact@meenakshi-trust.demo",
    contact_phone: "+91 4175 000001",
    city: "Tiruvannamalai",
    district: "Tiruvannamalai",
  },
  {
    userKey: "org2",
    name: "Annamalai Community Collective (Demo)",
    registration_number: "TN/DEMO/2021/0047",
    description:
      "DEMO DATA. A women-led collective running health camps, nutrition support and livelihood training in Tiruvannamalai district.",
    website: "https://annamalai-collective.demo",
    contact_email: "hello@annamalai-collective.demo",
    contact_phone: "+91 4175 000002",
    city: "Polur",
    district: "Tiruvannamalai",
  },
];

const INITIATIVES = [
  {
    slug: "demo-village-library-kilpennathur",
    orgKey: "org1",
    category: "education",
    title_en: "Village library at Kilpennathur",
    title_ta: "கிழ்பென்னாத்தூர் கிராம நூலகம்",
    summary_en:
      "A reading room with 600 Tamil and English books, study desks and evening tuition for 120 school students.",
    summary_ta:
      "120 பள்ளி மாணவர்களுக்கான 600 தமிழ் மற்றும் ஆங்கில புத்தகங்கள், படிப்பு மேசைகள் மற்றும் மாலைப் பயிற்சியுடன் கூடிய வாசிப்பு அறை.",
    description_en:
      "DEMO DATA. The village currently has no reading space for students beyond their classrooms. The initiative sets up a community library with shelving, study desks, lighting and a small collection of Tamil and English books curated with the school's teachers.\n\nGoal: rent a two-room space for 12 months, furnish it, and run evening tuition five days a week for students in classes 6–12. Progress and spending will be reported on the ANNAI transparency page.",
    description_ta:
      "மாதிரித் தரவு. மாணவர்களுக்கு வகுப்பறையைத் தவிர வாசிப்பு இடம் இல்லை. பள்ளி ஆசிரியர்களுடன் இணைந்து தமிழ் மற்றும் ஆங்கில புத்தகங்களுடன் சமூக நூலகம் அமைக்கப்படுகிறது.\n\nஇலக்கு: 12 மாதங்களுக்கு இரண்டு அறைகள் வாடகை, தளவாடங்கள் மற்றும் 6–12 வகுப்பு மாணவர்களுக்கு வாரத்தில் ஐந்து நாட்கள் மாலைப் பயிற்சி.",
    location_city: "Kilpennathur",
    location_district: "Tiruvannamalai",
    goal_amount: 180000,
    beneficiaries_target: 120,
    donations_enabled: true,
  },
  {
    slug: "demo-mobile-eye-screening-camp",
    orgKey: "org2",
    category: "healthcare",
    title_en: "Mobile eye screening camp",
    title_ta: "அலைபேசி கண் பரிசோதனை முகாம்",
    summary_en:
      "Six screening camps across rural panchayats, with free spectacles and referral support for cataract surgery.",
    summary_ta:
      "கிராம ஊராட்சிகளில் ஆறு பரிசோதனை முகாம்கள், இலவச கண்ணாடிகள் மற்றும் கண்புரை அறுவை சிகிச்சைக்கான பரிந்துரை ஆதரவு.",
    description_en:
      "DEMO DATA. Eye camps bring screening to people who cannot travel to town. The collective partners with a district ophthalmologist to run six camps, provide reading spectacles on the spot, and help patients who need surgery reach the government hospital.\n\nGoal: camp logistics, optometrist time, spectacles and follow-up travel vouchers.",
    location_city: "Vembakkam",
    location_district: "Tiruvannamalai",
    goal_amount: 240000,
    beneficiaries_target: 600,
    donations_enabled: true,
  },
  {
    slug: "demo-rainwater-harvesting-village-school",
    orgKey: "org1",
    category: "water",
    title_en: "Rainwater harvesting for a village school",
    title_ta: "கிராமப் பள்ளிக்கு மழைநீர் சேகரிப்பு",
    summary_en:
      "Rooftop collection and a 20,000 litre tank so 340 students have water through the dry months.",
    summary_ta:
      "கூரைச் சேகரிப்பு மற்றும் 20,000 லிட்டர் தொட்டி மூலம் 340 மாணவர்களுக்கு வறட்சிக் காலத்திலும் தண்ணீர்.",
    description_en:
      "DEMO DATA. The school well runs dry for up to four months a year. The initiative installs gutter collection, filtration and a 20,000 litre storage tank, with a maintenance committee trained to clean the filter and desilt the tank.\n\nGoal: materials, plumbing labour and one year of maintenance support.",
    location_city: "Chengam",
    location_district: "Tiruvannamalai",
    goal_amount: 150000,
    beneficiaries_target: 340,
    donations_enabled: true,
  },
  {
    slug: "demo-tailoring-unit-womens-collective",
    orgKey: "org2",
    category: "livelihoods",
    title_en: "Tailoring unit for a women's collective",
    title_ta: "பெண்கள் குழுவுக்கான தையல் பிரிவு",
    summary_en:
      "Twelve sewing machines, a six-week course and a shared workspace for a self-help group of 18 women.",
    summary_ta:
      "18 பெண்கள் கொண்ட சுய உதவிக் குழுவுக்கு 12 தையல் இயந்திரங்கள், ஆறு வாரப் பயிற்சி மற்றும் பகிர்வு பணியிடம்.",
    description_en:
      "DEMO DATA. The self-help group already takes small uniform and bag orders but members share three machines. The initiative adds machines, a trainer for six weeks and basic finishing equipment so the group can take larger orders together.\n\nGoal: equipment, training stipend and a one-year workspace rental contribution.",
    location_city: "Polur",
    location_district: "Tiruvannamalai",
    goal_amount: 210000,
    beneficiaries_target: 18,
    donations_enabled: true,
  },
  {
    slug: "demo-community-kitchen-midday-meals",
    orgKey: "org2",
    category: "food",
    title_en: "Community kitchen for midday meals",
    title_ta: "மதிய உணவுக்கான சமூக சமையலறை",
    summary_en:
      "A clean cooking space serving 450 midday meals each school day with local produce sourced from farmer groups.",
    summary_ta:
      "விவசாயக் குழுக்களின் உள்ளூர் விளைபொருட்களைக் கொண்டு ஒவ்வொரு பள்ளி நாளும் 450 மதிய உணவுகளை வழங்கும் சுத்தமான சமையலறை.",
    description_en:
      "DEMO DATA. The panchayat union school cooks midday meals outdoors on firewood. The kitchen upgrades the space with a smokeless stove, steel vessels, a wash area and an insulated storage cabinet.\n\nGoal: construction and stove installation, vessels, and initial kitchen supplies.",
    location_city: "Thandarampattu",
    location_district: "Tiruvannamalai",
    goal_amount: 300000,
    beneficiaries_target: 450,
    donations_enabled: false,
  },
  {
    slug: "demo-walkway-ramps-elder-care-centre",
    orgKey: "org1",
    category: "elder-care",
    title_en: "Walkway ramps for the elder care centre",
    title_ta: "முதியோர் பராமரிப்பு மையத்திற்கு சாய்வுப் பாதைகள்",
    summary_en:
      "Ramps, handrails and a shaded rest area so older residents can move safely around the day centre.",
    summary_ta:
      "முதியோர் பகல் மையத்தில் பாதுகாப்பாக நடக்க சாய்வுப் பாதைகள், கைப்பிடிகள் மற்றும் நிழல் ஓய்விடம்.",
    description_en:
      "DEMO DATA. The day centre serves 60 older residents but its steps make the hall and washrooms hard to reach for anyone using a walker. The initiative builds gentle ramps, stainless handrails and a shaded resting area in the courtyard.\n\nGoal: civil works, handrails and courtyard seating.",
    location_city: "Tiruvannamalai",
    location_district: "Tiruvannamalai",
    goal_amount: 120000,
    beneficiaries_target: 60,
    donations_enabled: false,
  },
];

const VERIFIED_DONATIONS = [
  { slug: "demo-village-library-kilpennathur", amount: 45000, name: "A. Selvam (Demo)", email: "selvam@annai-demo.org", gateway: "demo_seed", payment: "DEMO-PAY-1001" },
  { slug: "demo-village-library-kilpennathur", amount: 25000, name: "Kavitha Sundaram (Demo)", email: "kavitha@annai-demo.org", gateway: "demo_seed", payment: "DEMO-PAY-1002" },
  { slug: "demo-mobile-eye-screening-camp", amount: 60000, name: "Sri Raman Traders (Demo)", email: "raman@annai-demo.org", gateway: "demo_seed", payment: "DEMO-PAY-1003" },
  { slug: "demo-rainwater-harvesting-village-school", amount: 37500, name: "Anonymous donor (Demo)", email: "anon@annai-demo.org", gateway: "demo_seed", payment: "DEMO-PAY-1004" },
  { slug: "demo-tailoring-unit-womens-collective", amount: 50000, name: "Tiruvannamalai CSR Circle (Demo)", email: "csr@annai-demo.org", gateway: "demo_seed", payment: "DEMO-PAY-1005" },
];

const REPORTS = [
  {
    title_en: "Pilot transparency report — first quarter (DEMO)",
    title_ta: "முன்னோடி வெளிப்படைத்தன்மை அறிக்கை — முதல் காலாண்டு (மாதிரி)",
    summary_en:
      "DEMO DATA. How the Tiruvannamalai pilot reviewed submissions, verified organisations and recorded demo contributions during its first quarter.",
    summary_ta:
      "மாதிரித் தரவு. முதல் காலாண்டில் திருவண்ணாமலை முன்னோடித் திட்டம் சமர்ப்பிப்புகளை மதிப்பாய்வு செய்து, அமைப்புகளைச் சரிபார்த்து, மாதிரி நன்கொடைகளைப் பதிவு செய்த விதம்.",
    content_en:
      "This sample report exists to demonstrate the reporting structure. All figures come from demo records marked in the platform and do not describe real community activity.\n\n1. Submissions — organisations submitted demo initiatives for review; every initiative was checked before publication.\n2. Verification — demo organisations were reviewed and marked verified before their initiatives could be submitted.\n3. Contributions — demo contributions were recorded as verified only after a reference was attached, and appear in the transparency ledger.\n\nNo public fundraising took place during this period.",
    content_ta: "மாதிரித் தரவு.",
    report_type: "transparency",
    period_start: "2026-01-01",
    period_end: "2026-03-31",
    total_received: 217500,
    total_utilized: 96500,
    is_demo: true,
  },
  {
    title_en: "Utilisation report — village library (DEMO)",
    title_ta: "பயன்பாட்டு அறிக்கை — கிராம நூலகம் (மாதிரி)",
    summary_en:
      "DEMO DATA. Illustrates how a utilisation report breaks down spending for one initiative.",
    summary_ta:
      "மாதிரித் தரவு. ஒரு முயற்சிக்கான செலவினங்களைப் பயன்பாட்டு அறிக்கை எவ்வாறு விவரிக்கிறது என்பதைக் காட்டுகிறது.",
    content_en:
      "Sample structure for an initiative-level utilisation report. Rent and furnishings account for the largest share; books and lighting follow. Figures are illustrative demo values only.",
    content_ta: "மாதிரித் தரவு.",
    report_type: "utilization",
    period_start: "2026-02-01",
    period_end: "2026-04-30",
    total_received: 70000,
    total_utilized: 42000,
    is_demo: true,
    initiativeSlug: "demo-village-library-kilpennathur",
  },
];

async function listAllUsers() {
  const all = [];
  let page = 1;
  while (page <= 20) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    all.push(...data.users);
    if (data.users.length < 1000) break;
    page += 1;
  }
  return all;
}

async function ensureUsers(client) {
  const existing = await listAllUsers();
  const result = {};

  for (const spec of DEMO_USERS) {
    let user = existing.find(
      (candidate) => candidate.email?.toLowerCase() === spec.email.toLowerCase(),
    );
    if (!user) {
      const { data, error } = await admin.auth.admin.createUser({
        email: spec.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: spec.full_name, locale: "en" },
      });
      if (error || !data.user) {
        throw new Error(`createUser ${spec.email}: ${error?.message ?? "unknown"}`);
      }
      user = data.user;
      console.log(`created user ${spec.email}`);
    } else {
      const { error } = await admin.auth.admin.updateUserById(user.id, {
        password,
        email_confirm: true,
      });
      if (error) {
        throw new Error(`updateUser ${spec.email}: ${error.message}`);
      }
      console.log(`user exists  ${spec.email} (password refreshed)`);
    }
    result[spec.key] = user;
  }

  await client.query("begin");
  await client.query("select set_config('annai.privileged', 'on', true)");
  for (const spec of DEMO_USERS) {
    const user = result[spec.key];
    await client.query(
      "update public.profiles set full_name = $1, role = $2, city = 'Tiruvannamalai' where id = $3",
      [spec.full_name, spec.role, user.id],
    );
  }
  await client.query("commit");

  return result;
}

async function seedCategories(client) {
  for (const category of CATEGORIES) {
    await client.query(
      `insert into public.categories (slug, name_en, name_ta, description_en, description_ta, icon, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (slug) do update set
         name_en = excluded.name_en,
         name_ta = excluded.name_ta,
         description_en = excluded.description_en,
         description_ta = excluded.description_ta,
         icon = excluded.icon,
         sort_order = excluded.sort_order`,
      [
        category.slug,
        category.name_en,
        category.name_ta,
        category.description_en,
        category.description_ta,
        category.icon,
        category.sort_order,
      ],
    );
  }
  const { rows } = await client.query("select id, slug from public.categories");
  return new Map(rows.map((row) => [row.slug, row.id]));
}

async function seedOrganizations(client, users, adminUser) {
  const orgIds = {};
  for (const org of ORGANIZATIONS) {
    const owner = users[org.userKey];
    const { rows } = await client.query(
      `insert into public.organizations
         (owner_id, name, registration_number, description, website, contact_email, contact_phone, city, district, status, verified_at, verified_by, is_demo)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'verified', now(), $10, true)
       on conflict (owner_id) do update set
         name = excluded.name,
         registration_number = excluded.registration_number,
         description = excluded.description,
         website = excluded.website,
         contact_email = excluded.contact_email,
         contact_phone = excluded.contact_phone,
         city = excluded.city,
         district = excluded.district,
         status = 'verified',
         verified_at = coalesce(public.organizations.verified_at, now()),
         verified_by = $10,
         is_demo = true
       returning id`,
      [
        owner.id,
        org.name,
        org.registration_number,
        org.description,
        org.website,
        org.contact_email,
        org.contact_phone,
        org.city,
        org.district,
        adminUser.id,
      ],
    );
    orgIds[org.userKey] = rows[0].id;
  }
  return orgIds;
}

async function seedInitiatives(client, users, orgIds, categoryIds) {
  for (const item of INITIATIVES) {
    const owner = users[item.orgKey];
    await client.query(
      `insert into public.initiatives
         (slug, title_en, title_ta, summary_en, summary_ta, description_en, description_ta,
          category_id, organization_id, created_by, location_city, location_district,
          status, goal_amount, beneficiaries_target, donations_enabled, is_demo,
          reviewed_by, reviewed_at, published_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'published',$13,$14,$15,true,$16, now(), now())
       on conflict (slug) do nothing`,
      [
        item.slug,
        item.title_en,
        item.title_ta ?? "",
        item.summary_en,
        item.summary_ta ?? "",
        item.description_en,
        item.description_ta ?? "",
        categoryIds.get(item.category),
        orgIds[item.orgKey],
        owner.id,
        item.location_city,
        item.location_district,
        item.goal_amount,
        item.beneficiaries_target,
        item.donations_enabled,
        users.admin.id,
      ],
    );
  }

  const { rows } = await client.query(
    "select id, slug from public.initiatives where is_demo = true",
  );
  return Object.fromEntries(rows.map((row) => [row.slug, row.id]));
}

async function seedDonations(client, initiativeIds, user) {
  for (const donation of VERIFIED_DONATIONS) {
    const initiativeId = initiativeIds[donation.slug];
    if (!initiativeId) continue;

    const existing = await client.query(
      "select id from public.donations where gateway_payment_id = $1",
      [donation.payment],
    );
    if (existing.rows.length > 0) continue;

    const { rows } = await client.query(
      `insert into public.donations
         (initiative_id, donor_id, donor_name, donor_email, donor_type, amount, status,
          payment_gateway, gateway_payment_id, is_demo, verified_at, notes)
       values ($1, null, $2, $3, 'individual', $4, 'verified', $5, $6, true, now(),
               'DEMO DATA — recorded for development only. No payment was collected.')
       returning id`,
      [initiativeId, donation.name, donation.email, donation.amount, donation.gateway, donation.payment],
    );

    await client.query(
      `insert into public.donation_records
         (donation_id, initiative_id, entry_type, amount, direction, description, metadata)
       values ($1, $2, 'receipt', $3, 'in', 'DEMO DATA — verified contribution record', $4::jsonb)`,
      [
        rows[0].id,
        initiativeId,
        donation.amount,
        JSON.stringify({ demo: true, payment_id: donation.payment }),
      ],
    );
  }

  // One open pledge from the demo supporter (not a payment).
  const pledgeInitiative = initiativeIds["demo-mobile-eye-screening-camp"];
  if (pledgeInitiative) {
    const existing = await client.query(
      "select id from public.donations where donor_id = $1 and notes like 'DEMO DATA%'",
      [user.id],
    );
    if (existing.rows.length === 0) {
      await client.query(
        `insert into public.donations
           (initiative_id, donor_id, donor_name, donor_email, donor_type, amount, status, payment_gateway, is_demo, notes)
         values ($1, $2, 'Kavin Raj (Demo)', 'user@annai-demo.org', 'individual', 2500, 'pledged', 'none', true,
                 'DEMO DATA — non-transactional pledge. No payment has been collected.')`,
        [pledgeInitiative, user.id],
      );
    }
  }
}

async function seedReports(client, initiativeIds, adminUser) {
  for (const report of REPORTS) {
    const existing = await client.query(
      "select id from public.reports where title_en = $1",
      [report.title_en],
    );
    if (existing.rows.length > 0) continue;

    await client.query(
      `insert into public.reports
         (title_en, title_ta, summary_en, summary_ta, content_en, content_ta, report_type,
          initiative_id, period_start, period_end, total_received, total_utilized, status,
          is_demo, published_at, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'published', $13, now(), $14)`,
      [
        report.title_en,
        report.title_ta,
        report.summary_en,
        report.summary_ta,
        report.content_en,
        report.content_ta,
        report.report_type,
        report.initiativeSlug ? initiativeIds[report.initiativeSlug] ?? null : null,
        report.period_start,
        report.period_end,
        report.total_received,
        report.total_utilized,
        report.is_demo,
        adminUser.id,
      ],
    );
  }
}

async function seedSupportRequests(client, categoryIds, user) {
  const existing = await client.query(
    "select id from public.support_requests where user_id = $1 and title like '[DEMO]%'",
    [user.id],
  );
  if (existing.rows.length > 0) return;

  await client.query(
    `insert into public.support_requests
       (user_id, requester_name, contact_phone, contact_email, location_city, location_district,
        category_id, title, description, amount_requested, status, consent, created_at)
     values ($1, 'Kavin Raj (Demo)', '+91 90000 00001', 'user@annai-demo.org', 'Tiruvannamalai', 'Tiruvannamalai',
             $2, '[DEMO] School cycle for a Class 10 student',
             'DEMO DATA. Sample request used for development: a student travelling 6 km to school each day needs a cycle to attend regularly. No real person is represented.',
             9500, 'under_review', true, now() - interval '2 days')`,
    [user.id, categoryIds.get("education")],
  );
}

async function seedNotifications(client, user) {
  const existing = await client.query(
    "select id from public.notifications where user_id = $1 and type = 'demo_seed'",
    [user.id],
  );
  if (existing.rows.length > 0) return;

  await client.query(
    `insert into public.notifications (user_id, title_en, title_ta, body_en, body_ta, link, type)
     values
       ($1, 'Welcome to the ANNAI demo', 'அன்னை மாதிரி பயன்பாட்டிற்கு வருக',
        'This workspace includes clearly labelled demo data for development and testing.',
        'இந்த செயல்பாட்டில் வளர்ச்சி மற்றும் சோதனைக்கான மாதிரித் தரவு குறிக்கப்பட்டுள்ளது.',
        '/dashboard/requests', 'demo_seed'),
       ($1, 'Support request updated', 'உதவி கோரிக்கை புதுப்பிக்கப்பட்டது',
        'Your demo request is under review by the ANNAI team.',
        'உங்கள் மாதிரி கோரிக்கை ANNAI குழுவால் மதிப்பாய்வு செய்யப்படுகிறது.',
        '/dashboard/requests', 'demo_seed')`,
    [user.id],
  );
}

async function main() {
  const client = await pool.connect();
  try {
    const users = await ensureUsers(client);
    const categoryIds = await seedCategories(client);
    const orgIds = await seedOrganizations(client, users, users.admin);
    const initiativeIds = await seedInitiatives(client, users, orgIds, categoryIds);
    await seedDonations(client, initiativeIds, users.user);
    await seedReports(client, initiativeIds, users.admin);
    await seedSupportRequests(client, categoryIds, users.user);
    await seedNotifications(client, users.user);
    console.log(`Demo initiatives present: ${Object.keys(initiativeIds).length}.`);

    console.log("\nDemo accounts (all data is DEMO DATA):");
    for (const spec of DEMO_USERS) {
      console.log(`  ${spec.role.padEnd(12)} ${spec.email}`);
    }
    if (passwordProvided) {
      console.log("  Password: DEMO_SEED_PASSWORD from the environment.");
    } else {
      console.log(`  Password: ${password}`);
      console.log("  (generated once for this run — set DEMO_SEED_PASSWORD to choose your own)");
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
