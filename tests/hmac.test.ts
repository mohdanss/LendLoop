import { describe, expect, it } from "vitest";
import { signBody, verifySignedBody } from "../lib/domain/hmac";

const secret = "test-signing-secret";
const body = JSON.stringify({ eventId: "evt_1", eventType: "request.created" });

describe("HMAC signatures", () => {
  it("accepts a valid signature", async () => {
    const signed = await signBody(secret, body, "evt_1", 1_800_000_000);
    const result = await verifySignedBody({
      secret,
      rawBody: body,
      timestamp: signed.timestamp,
      eventId: signed.eventId,
      signature: signed.signature,
      nowSeconds: 1_800_000_010,
    });
    expect(result).toEqual({ ok: true });
  });

  it("rejects an invalid signature", async () => {
    const signed = await signBody(secret, body, "evt_1", 1_800_000_000);
    const result = await verifySignedBody({
      secret,
      rawBody: body,
      timestamp: signed.timestamp,
      eventId: signed.eventId,
      signature: "v1=deadbeef",
      nowSeconds: 1_800_000_010,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("invalid");
  });

  it("rejects an expired timestamp", async () => {
    const signed = await signBody(secret, body, "evt_1", 1_800_000_000);
    const result = await verifySignedBody({
      secret,
      rawBody: body,
      timestamp: signed.timestamp,
      eventId: signed.eventId,
      signature: signed.signature,
      nowSeconds: 1_800_000_000 + 301,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("expired");
  });
});
