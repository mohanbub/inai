import { NextResponse, type NextRequest } from "next/server";
import { getRepository } from "@/lib/data";
import { getCurrentUser } from "@/lib/auth/guards";
import { supportRequestSchema, firstError } from "@/lib/validation";
import { allow } from "@/lib/rate-limit";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const data = await getRepository().listRequestsForUser(user.id);
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!allow(`request:${user.id}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many requests submitted. Try again later." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = supportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }
  const created = await getRepository().createRequest(user.id, parsed.data);
  return NextResponse.json({ data: created }, { status: 201 });
}
