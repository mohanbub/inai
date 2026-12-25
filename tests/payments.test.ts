import { describe, expect, it } from "vitest";
import {
  getPaymentConfig,
  parseWebhookEvent,
  signWebhookPayload,
  verifyWebhookSignature,
} from "@/lib/payments";

const SECRET = "test_webhook_secret_value_1234";
const DONATION_ID = "0b6a1f5e-9c2d-4a7b-8e31-5d9f2c7a4b60";

describe("payment configuration", () => {
  it("is disabled when nothing is configured", () => {
    const config = getPaymentConfig({});
    expect(config.configured).toBe(false);
    expect(config.provider).toBe("none");
  });

  it("refuses a short webhook secret", () => {
    const config = getPaymentConfig({
      PAYMENT_PROVIDER: "razorpay",
      PAYMENT_WEBHOOK_SECRET: "too-short",
    });
    expect(config.configured).toBe(false);
  });

  it("is enabled with a provider and a strong secret", () => {
    const config = getPaymentConfig({
      PAYMENT_PROVIDER: "Razorpay",
      PAYMENT_WEBHOOK_SECRET: SECRET,
      PAYMENT_SIGNATURE_HEADER: "X-AnnaI-Signature",
    });
    expect(config.configured).toBe(true);
    expect(config.provider).toBe("razorpay");
    expect(config.signatureHeader).toBe("x-annai-signature");
  });
});

describe("webhook signature verification", () => {
  const payload = JSON.stringify({ event: "payment.captured", amount: 1500 });

  it("signs deterministically and verifies", () => {
    const signature = signWebhookPayload(payload, SECRET);
    expect(signature).toBe(signWebhookPayload(payload, SECRET));
    expect(signature).toMatch(/^[0-9a-f]{64}$/);
    expect(verifyWebhookSignature(payload, signature, SECRET)).toBe(true);
  });

  it("accepts the sha256 prefix and upper-case hex", () => {
    const signature = signWebhookPayload(payload, SECRET);
    expect(verifyWebhookSignature(payload, `sha256=${signature.toUpperCase()}`, SECRET)).toBe(true);
  });

  it("rejects a tampered payload, wrong secret and malformed signature", () => {
    const signature = signWebhookPayload(payload, SECRET);
    expect(verifyWebhookSignature(`${payload} `, signature, SECRET)).toBe(false);
    expect(verifyWebhookSignature(payload, signature, `${SECRET}x`)).toBe(false);
    expect(verifyWebhookSignature(payload, "not-a-signature", SECRET)).toBe(false);
    expect(verifyWebhookSignature(payload, null, SECRET)).toBe(false);
    expect(verifyWebhookSignature(payload, signature, "")).toBe(false);
  });
});

describe("webhook event parsing", () => {
  it("parses a captured payment", () => {
    const result = parseWebhookEvent({
      event: "payment.captured",
      donation_id: DONATION_ID,
      payment_id: "pay_123456",
      amount: 1500,
      currency: "inr",
      gateway: "razorpay",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.event).toMatchObject({
        donationId: DONATION_ID,
        paymentId: "pay_123456",
        amount: 1500,
        currency: "INR",
        status: "captured",
        gateway: "razorpay",
      });
    }
  });

  it("accepts a JSON string body and failed payments", () => {
    const result = parseWebhookEvent(
      JSON.stringify({
        event: "payment.failed",
        donation_id: DONATION_ID,
        payment_id: "pay_999999",
        amount: "500",
        currency: "INR",
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.event.status).toBe("failed");
      expect(result.event.amount).toBe(500);
      expect(result.event.gateway).toBe("gateway");
    }
  });

  it("rejects malformed bodies", () => {
    expect(parseWebhookEvent("{not json").ok).toBe(false);
    expect(parseWebhookEvent(null).ok).toBe(false);
    expect(parseWebhookEvent([]).ok).toBe(false);
  });

  it("rejects missing or invalid fields", () => {
    const base = {
      event: "payment.captured",
      donation_id: DONATION_ID,
      payment_id: "pay_123456",
      amount: 1500,
      currency: "INR",
    };
    expect(parseWebhookEvent({ ...base, donation_id: "abc" }).ok).toBe(false);
    expect(parseWebhookEvent({ ...base, payment_id: "x" }).ok).toBe(false);
    expect(parseWebhookEvent({ ...base, amount: 0 }).ok).toBe(false);
    expect(parseWebhookEvent({ ...base, amount: "abc" }).ok).toBe(false);
    expect(parseWebhookEvent({ ...base, currency: "rupees" }).ok).toBe(false);
    expect(parseWebhookEvent({ ...base, event: "order.created" }).ok).toBe(false);
  });
});
