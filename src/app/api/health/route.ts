import { NextResponse } from "next/server";
import { getRepository } from "@/lib/data";
import { isDonationsEnabled } from "@/lib/auth/guards";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "INAI",
    mode: getRepository().mode,
    donationsEnabled: isDonationsEnabled(),
    timestamp: new Date().toISOString(),
  });
}
