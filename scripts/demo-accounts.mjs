// Shared by scripts/seed.mjs and scripts/purge-demo.mjs.
// These accounts are for development only. Purge them before going live.
export const DEMO_USERS = [
  {
    key: "admin",
    email: "admin@inai-demo.org",
    full_name: "INAI Demo Admin",
    role: "admin",
  },
  {
    key: "org1",
    email: "org1@inai-demo.org",
    full_name: "Meenakshi Trust Coordinator",
    role: "organization",
  },
  {
    key: "org2",
    email: "org2@inai-demo.org",
    full_name: "Annamalai Collective Coordinator",
    role: "organization",
  },
  {
    key: "user",
    email: "user@inai-demo.org",
    full_name: "Kavin Raj (Demo)",
    role: "user",
  },
];

export const DEMO_EMAILS = DEMO_USERS.map((user) => user.email);
