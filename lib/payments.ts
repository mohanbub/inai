import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Provider-agnostic payment architecture.
 *
 * ANNAI never stores card data. A payment gateway is configured entirely
 * through environment variables, and a contribution only becomes `verified`
 * when this server verifies a signed payment notification and the database's
 * `record_verified_donation` checks amount + currency against the stored
 * record. Public fundraising stays off until that configuration exists.
 */

const MIN_SECRET_LENGTH = 16;
const DEFAULT_SIGNATURE_HEADER = "x-annai-signature";

export type PaymentConfig = {
  provider: string;
  webhookSecret: string | null;
  apiKey: string | null;
  signatureHeader: string;
  configured: boolean;
};

export function getPaymentConfig(
  env: Record<string, string | undefined> = process.env,
): PaymentConfig {
  const provider = (env.PAYMENT_PROVIDER ?? "").trim().toLowerCase();
  const webhookSecret = (env.PAYMENT_WEBHOOK_SECRET ?? "").trim();
  const apiKey = (env.PAYMENT_GATEWAY_API_KEY ?? "").trim();
  const signatureHeader = (env.PAYMENT_SIGNATURE_HEADER ?? DEFAULT_SIGNATURE_HEADER)
    .trim()
    .toLowerCase();
  return {
    provider: provider || "none",
    webhookSecret: webhookSecret || null,
    apiKey: apiKey || null,
    signatureHeader,
    configured:
      provider !== "" &&
      provider !== "none" &&
      webhookSecret.length >= MIN_SECRET_LENGTH,
  };
}

export function signWebhookPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signature: string | null | undefined,
  secret: string,
): boolean {
  if (!payload || !signature || !secret) return false;
  const provided = signature.trim().replace(/^sha256=/i, "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(provided)) return false;
  const expected = signWebhookPayload(payload, secret);
  const providedBytes = Buffer.from(provided, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  if (providedBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(providedBytes, expectedBytes);
}

export type WebhookEventStatus = "captured" | "failed" | "refunded";

export type PaymentWebhookEvent = {
  donationId: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: WebhookEventStatus;
  gateway: string;
};

export type WebhookParseResult =
  | { ok: true; event: PaymentWebhookEvent }
  | { ok: false; error: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Expected signed payload:
 * {
 *   "event": "payment.captured" | "payment.failed" | "payment.refunded",
 *   "donation_id": "<uuid>",
 *   "payment_id": "pay_123",
 *   "amount": 1500,
 *   "currency": "INR"
 * }
 */
export function parseWebhookEvent(body: unknown): WebhookParseResult {
  let raw: unknown = body;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return { ok: false, error: "Invalid JSON body" };
    }
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Invalid payload" };
  }
  const record = raw as Record<string, unknown>;

  const donationId = typeof record.donation_id === "string" ? record.donation_id.trim() : "";
  if (!UUID_RE.test(donationId)) {
    return { ok: false, error: "A valid donation_id is required" };
  }

  const paymentId = typeof record.payment_id === "string" ? record.payment_id.trim() : "";
  if (paymentId.length < 3) {
    return { ok: false, error: "A payment_id is required" };
  }

  const amount = typeof record.amount === "string" ? Number(record.amount) : record.amount;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: "A positive amount is required" };
  }

  const currency = typeof record.currency === "string" ? record.currency.trim().toUpperCase() : "";
  if (!/^[A-Z]{3}$/.test(currency)) {
    return { ok: false, error: "A three-letter currency is required" };
  }

  const eventName = typeof record.event === "string" ? record.event.toLowerCase() : "";
  const statusMap: Record<string, WebhookEventStatus> = {
    "payment.captured": "captured",
    "payment.failed": "failed",
    "payment.refunded": "refunded",
  };
  const status = statusMap[eventName];
  if (!status) {
    return { ok: false, error: "Unsupported payment event" };
  }

  const gateway =
    typeof record.gateway === "string" && record.gateway.trim().length > 0
      ? record.gateway.trim()
      : "gateway";

  return {
    ok: true,
    event: { donationId, paymentId, amount, currency, status, gateway },
  };
}
