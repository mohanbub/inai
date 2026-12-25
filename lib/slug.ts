export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base.length > 0 ? base : "initiative";
}

export function uniqueSlug(input: string, suffix: string): string {
  return `${slugify(input)}-${suffix.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "annai"}`;
}
