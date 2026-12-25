import { NextResponse } from "next/server";
import {
  getPaymentConfig,
  parseWebhookEvent,
  verifyWebhookSignature,
} from "@/lib/payments";
import { createAdminClient, hasServiceRole } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 100_000;

/**
 * Signed payment notification endpoint.
 *
 * A donation becomes `verified` only here (HMAC-verified, server-side, with
 * amount + currency re-checked by the database) or through an admin recording
 * proof of an offline payment. Browser requests cannot mark a donation paid.
 */
export async function POST(request: Request) {
  const config = getPaymentConfig();

  if (!config.configured || !config.webhookSecret) {
    return NextResponse.json(
      { error: "Payment gateway is not configured" },
      { status: 503 },
    );
  }
  if (!hasServiceRole()) {
    return NextResponse.json(
      { error: "Server-side verification is unavailable" },
      { status: 503 },
    );
  }

  const raw = await request.text();
  if (raw.length === 0 || raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Invalid payload size" }, { status: 400 });
  }

  const signature =
    request.headers.get(config.signatureHeader) ??
    request.headers.get("x-annai-signature");

  if (!verifyWebhookSignature(raw, signature, config.webhookSecret)) {
    console.log("[v0] payment webhook rejected: signature mismatch");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const parsed = parseWebhookEvent(raw);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const event = parsed.event;

  try {
    const supabase = createAdminClient();

    if (event.status === "failed" || event.status === "refunded") {
      const { error } = await supabase
        .from("donations")
        .update({
          status: event.status,
          payment_gateway: event.gateway,
          gateway_payment_id: event.paymentId,
        })
        .eq("id", event.donationId)
        .in(
          "status",
          event.status === "failed" ? ["pending", "pledged"] : ["verified"],
        );

      if (error) {
        console.log("[v0] webhook status update failed", error.code);
        return NextResponse.json({ error: "Update failed" }, { status: 500 });
      }
      return NextResponse.json({ ok: true, outcome: event.status });
    }

    const { data, error } = await supabase.rpc("record_verified_donation", {
      p_donation_id: event.donationId,
      p_gateway: event.gateway,
      p_gateway_payment_id: event.paymentId,
      p_paid_amount: event.amount,
      p_currency: event.currency,
    });

    if (error) {
      console.log("[v0] webhook verification rejected", error.code, error.message);
      return NextResponse.json({ error: "Verification rejected" }, { status: 400 });
    }

    return NextResponse.json({ ok: true, outcome: data === false ? "already_verified" : "verified" });
  } catch (error) {
    console.log("[v0] webhook error", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
