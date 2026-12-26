import { NextResponse, type NextRequest } from "next/server";
import { getRepository } from "@/lib/data";
import { allow } from "@/lib/rate-limit";
import { contactSchema, firstError } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allow(`contact:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }
  const created = await getRepository().createContactMessage(parsed.data);
  return NextResponse.json({ id: created.id }, { status: 201 });
}
