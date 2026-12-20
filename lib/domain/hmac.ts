import { HMAC_MAX_AGE_SECONDS } from "./constants";

export const HMAC_TIMESTAMP_HEADER = "x-lendloop-timestamp";
export const HMAC_EVENT_ID_HEADER = "x-lendloop-event-id";
export const HMAC_SIGNATURE_HEADER = "x-lendloop-signature";

export type SignedHeaders = {
  timestamp: string;
  eventId: string;
  signature: string;
};

function bytesToHex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function canonicalPayload(
  timestamp: string,
  eventId: string,
  rawBody: string,
): string {
  return `${timestamp}.${eventId}.${rawBody}`;
}

export async function hmacSha256Hex(
  secret: string,
  payload: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  return bytesToHex(signature);
}

export function timingSafeEqual(left: string, right: string): boolean {
  const encoder = new TextEncoder();
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  const length = Math.max(a.length, b.length);
  let mismatch = a.length === b.length ? 0 : 1;
  for (let i = 0; i < length; i += 1) {
    mismatch |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return mismatch === 0;
}

export async function signBody(
  secret: string,
  rawBody: string,
  eventId: string,
  timestampSeconds: number = Math.floor(Date.now() / 1000),
): Promise<SignedHeaders> {
  const timestamp = String(timestampSeconds);
  const signature = await hmacSha256Hex(
    secret,
    canonicalPayload(timestamp, eventId, rawBody),
  );
  return {
    timestamp,
    eventId,
    signature: `v1=${signature}`,
  };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "missing" | "expired" | "invalid" | "malformed" };

export async function verifySignedBody(options: {
  secret: string;
  rawBody: string;
  timestamp: string | null;
  eventId: string | null;
  signature: string | null;
  nowSeconds?: number;
  maxAgeSeconds?: number;
}): Promise<VerifyResult> {
  const {
    secret,
    rawBody,
    timestamp,
    eventId,
    signature,
    nowSeconds = Math.floor(Date.now() / 1000),
    maxAgeSeconds = HMAC_MAX_AGE_SECONDS,
  } = options;

  if (!timestamp || !eventId || !signature) {
    return { ok: false, reason: "missing" };
  }
  if (!/^\d+$/.test(timestamp) || !signature.startsWith("v1=")) {
    return { ok: false, reason: "malformed" };
  }

  const timestampSeconds = Number(timestamp);
  if (Math.abs(nowSeconds - timestampSeconds) > maxAgeSeconds) {
    return { ok: false, reason: "expired" };
  }

  const expected = await hmacSha256Hex(
    secret,
    canonicalPayload(timestamp, eventId, rawBody),
  );
  const provided = signature.slice(3);
  if (!timingSafeEqual(expected, provided)) {
    return { ok: false, reason: "invalid" };
  }
  return { ok: true };
}

export function signedHeaderRecord(signed: SignedHeaders): Record<string, string> {
  return {
    [HMAC_TIMESTAMP_HEADER]: signed.timestamp,
    [HMAC_EVENT_ID_HEADER]: signed.eventId,
    [HMAC_SIGNATURE_HEADER]: signed.signature,
    "content-type": "application/json",
  };
}
