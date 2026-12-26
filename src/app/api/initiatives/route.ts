import { NextResponse, type NextRequest } from "next/server";
import { getRepository } from "@/lib/data";
import { INITIATIVE_CATEGORIES } from "@/types/domain";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") ?? undefined;
  if (category && !INITIATIVE_CATEGORIES.includes(category as (typeof INITIATIVE_CATEGORIES)[number])) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }
  const initiatives = await getRepository().listPublicInitiatives({
    category,
    district: searchParams.get("district") ?? undefined,
    q: searchParams.get("q")?.slice(0, 100) ?? undefined,
  });
  return NextResponse.json({ data: initiatives });
}
