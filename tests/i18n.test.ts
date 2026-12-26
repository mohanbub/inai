import { describe, expect, it } from "vitest";
import { en } from "@/i18n/dictionaries/en";
import { ta } from "@/i18n/dictionaries/ta";
import { getByPath } from "@/lib/navigation";

function keysOf(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === "object" ? keysOf(value as Record<string, unknown>, path) : [path];
  });
}

describe("i18n dictionaries", () => {
  it("has complete English/Tamil key parity", () => {
    expect(keysOf(ta).sort()).toEqual(keysOf(en).sort());
  });

  it("resolves nested translation paths", () => {
    expect(getByPath(en, "brand.tagline")).toBe("Connecting People. Creating Impact.");
    expect(getByPath(en, "nav.dashboard")).toBe("My Dashboard");
    expect(getByPath(en, "missing.key")).toBe("missing.key");
  });
});
