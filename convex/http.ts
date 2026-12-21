import { httpRouter } from "convex/server";
import {
  MAX_ERROR_SUMMARY_LENGTH,
  MAX_INTEGRATION_BODY_BYTES,
} from "../lib/domain/constants";
import { isIsoDate } from "../lib/domain/dates";
import {
  HMAC_EVENT_ID_HEADER,
  HMAC_SIGNATURE_HEADER,
  HMAC_TIMESTAMP_HEADER,
  verifySignedBody,
} from "../lib/domain/hmac";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

const EVENT_STATUSES = ["delivered", "mock_logged", "failed", "skipped"] as const;
const REMINDER_STATUSES = ["sent", "mock_logged", "failed", "skipped"] as const;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

type Authenticated =
  | { ok: false; response: Response }
  | { ok: true; eventId: string; body: Record<string, unknown> };

/**
 * Shared gate for every n8n -> Convex call: size cap, HMAC + freshness check on
 * the exact raw body, then JSON parse. Nothing below this runs unauthenticated.
 */
async function authenticate(request: Request): Promise<Authenticated> {
  const secret = process.env.N8N_WRITEBACK_SECRET;
  if (!secret) {
    return { ok: false, response: json({ error: "not_configured" }, 503) };
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_INTEGRATION_BODY_BYTES) {
    return { ok: false, response: json({ error: "payload_too_large" }, 413) };
  }
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).length > MAX_INTEGRATION_BODY_BYTES) {
    return { ok: false, response: json({ error: "payload_too_large" }, 413) };
  }
  const result = await verifySignedBody({
    secret,
    rawBody,
    timestamp: request.headers.get(HMAC_TIMESTAMP_HEADER),
    eventId: request.headers.get(HMAC_EVENT_ID_HEADER),
    signature: request.headers.get(HMAC_SIGNATURE_HEADER),
  });
  if (!result.ok) {
    return { ok: false, response: json({ error: result.reason }, 401) };
  }
  let body: unknown = {};
  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return { ok: false, response: json({ error: "invalid_json" }, 400) };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, response: json({ error: "invalid_payload" }, 400) };
  }
  return {
    ok: true,
    eventId: request.headers.get(HMAC_EVENT_ID_HEADER) ?? "",
    body: body as Record<string, unknown>,
  };
}

function str(value: unknown, max = 200): string | undefined {
  return typeof value === "string" && value.length > 0 && value.length <= max
    ? value
    : undefined;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]) {
  return allowed.find((candidate) => candidate === value);
}

http.route({
  path: "/integrations/n8n/overdue-loans",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const auth = await authenticate(request);
    if (!auth.ok) return auth.response;
    const { cursor, limit } = auth.body;
    if (cursor !== undefined && cursor !== null && typeof cursor !== "string") {
      return json({ error: "invalid_payload" }, 400);
    }
    if (limit !== undefined && typeof limit !== "number") {
      return json({ error: "invalid_payload" }, 400);
    }
    const result = await ctx.runQuery(internal.reminders.listEligibleOverdue, {
      cursor: (cursor as string | null | undefined) ?? undefined,
      limit: limit as number | undefined,
    });
    if ("error" in result && result.error) {
      return json(result, 400);
    }
    return json(result);
  }),
});

http.route({
  path: "/integrations/n8n/reminders/writeback",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const auth = await authenticate(request);
    if (!auth.ok) return auth.response;

    const loanRef = str(auth.body.loanId, 64);
    const reminderType = str(auth.body.reminderType, 32);
    const scheduledDate = str(auth.body.scheduledDate, 10);
    const idempotencyKey = str(auth.body.idempotencyKey, 128);
    const status = oneOf(auth.body.status, REMINDER_STATUSES);
    if (!loanRef || !reminderType || !scheduledDate || !idempotencyKey || !status) {
      return json({ error: "invalid_payload" }, 400);
    }
    if (!isIsoDate(scheduledDate)) {
      return json({ error: "invalid_payload" }, 400);
    }
    // The key is derived, not free-form: a caller cannot invent keys that
    // collide with, or suppress, reminders for a different loan or day.
    if (idempotencyKey !== `${reminderType}:${loanRef}:${scheduledDate}`) {
      return json({ error: "invalid_idempotency_key" }, 400);
    }

    const loanId = await ctx.runQuery(internal.reminders.normalizeLoanId, {
      loanId: loanRef,
    });
    if (!loanId) {
      return json({ error: "invalid_loan" }, 400);
    }
    const receipt = await ctx.runMutation(internal.automation.recordReceipt, {
      eventId: auth.eventId,
      source: "n8n-reminder",
    });
    const result = await ctx.runMutation(
      internal.reminders.recordReminderOutcome,
      {
        loanId,
        reminderType,
        scheduledDate,
        idempotencyKey,
        status,
        errorSummary: str(auth.body.errorSummary, MAX_ERROR_SUMMARY_LENGTH),
      },
    );
    return json({ ...result, duplicateDelivery: receipt.duplicate });
  }),
});

http.route({
  path: "/integrations/n8n/events/writeback",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const auth = await authenticate(request);
    if (!auth.ok) return auth.response;

    const eventId = str(auth.body.eventId, 64);
    const status = oneOf(auth.body.status, EVENT_STATUSES);
    if (!eventId || !status) {
      return json({ error: "invalid_payload" }, 400);
    }
    await ctx.runMutation(internal.automation.recordReceipt, {
      eventId: auth.eventId,
      source: "n8n-event",
    });
    const result = await ctx.runMutation(internal.automation.applyWriteback, {
      eventId,
      status,
      errorSummary: str(auth.body.errorSummary, MAX_ERROR_SUMMARY_LENGTH),
      externalExecutionId: str(auth.body.externalExecutionId, 64),
    });
    return json(result);
  }),
});

http.route({
  path: "/integrations/n8n/errors",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const auth = await authenticate(request);
    if (!auth.ok) return auth.response;

    const receipt = await ctx.runMutation(internal.automation.recordReceipt, {
      eventId: auth.eventId,
      source: "n8n-error",
    });
    // A retried error report carries the same event id: record it only once.
    if (!receipt.duplicate) {
      const errorSummary =
        str(auth.body.errorSummary, MAX_ERROR_SUMMARY_LENGTH) ??
        "Automation workflow failed";
      const executionId = str(auth.body.executionId, 64);
      await ctx.runMutation(internal.automation.recordWorkflowFailure, {
        errorSummary,
        executionId,
      });
      const eventId = str(auth.body.eventId, 64);
      if (eventId) {
        await ctx.runMutation(internal.automation.applyWriteback, {
          eventId,
          status: "failed",
          errorSummary,
          externalExecutionId: executionId,
        });
      }
    }
    return json({ ok: true });
  }),
});

export default http;
