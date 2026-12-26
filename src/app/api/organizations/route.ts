import { NextResponse } from "next/server";
import { getRepository } from "@/lib/data";

export async function GET() {
  const organizations = await getRepository().listVerifiedOrganizations();
  return NextResponse.json({ data: organizations });
}
