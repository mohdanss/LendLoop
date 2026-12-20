import { httpRouter } from "convex/server";
import {
  HMAC_EVENT_ID_HEADER,
  HMAC_SIGNATURE_HEADER,
  HMAC_TIMESTAMP_HEADER,
  verifySignedBody,
} from "../lib/domain/hmac";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function authenticate(request: Request, rawBody: string) {
  const secret = process.env.N8N_WRITEBACK_SECRET;
  if (!secret) {
    return { ok: false as const, response: json({ error: "not_configured" }, 503) };
  }
  const result = await verifySignedBody({
    secret,
    rawBody,
    timestamp: request.headers.get(HMAC_TIMESTAMP_HEADER),
    eventId: request.headers.get(HMAC_EVENT_ID_HEADER),
    signature: request.headers.get(HMAC_SIGNATURE_HEADER),
  });
  if (!result.ok) {
    const status = result.reason === "expired" ? 401 : 401;
    return {
      ok: false as const,
      response: json({ error: result.reason }, status),
    };
  }
  return {
    ok: true as const,
    eventId: request.headers.get(HMAC_EVENT_ID_HEADER) ?? "",
  };
}

http.route({
  path: "/integrations/n8n/overdue-loans",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const auth = await authenticate(request, rawBody);
    if (!auth.ok) return auth.response;

    let body: { cursor?: string | null; limit?: number } = {};
    try {
      body = rawBody ? (JSON.parse(rawBody) as typeof body) : {};
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const result = await ctx.runQuery(internal.reminders.listEligibleOverdue, {
      cursor: body.cursor ?? undefined,
      limit: body.limit,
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
    const rawBody = await request.text();
    const auth = await authenticate(request, rawBody);
    if (!auth.ok) return auth.response;

    const receipt = await ctx.runMutation(internal.automation.recordReceipt, {
      eventId: auth.eventId,
      source: "n8n-reminder",
    });

    let body: {
      loanId?: string;
      reminderType?: string;
      scheduledDate?: string;
      idempotencyKey?: string;
      status?: "sent" | "mock_logged" | "failed" | "skipped";
      errorSummary?: string;
    };
    try {
      body = JSON.parse(rawBody) as typeof body;
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    if (
      !body.loanId ||
      !body.reminderType ||
      !body.scheduledDate ||
      !body.idempotencyKey ||
      !body.status
    ) {
      return json({ error: "invalid_payload" }, 400);
    }

    const loanId = await ctx.runQuery(internal.reminders.normalizeLoanId, {
      loanId: body.loanId,
    });
    if (!loanId) {
      return json({ error: "invalid_loan" }, 400);
    }
    const result = await ctx.runMutation(
      internal.reminders.recordReminderOutcome,
      {
        loanId,
        reminderType: body.reminderType,
        scheduledDate: body.scheduledDate,
        idempotencyKey: body.idempotencyKey,
        status: body.status,
        errorSummary: body.errorSummary,
      },
    );
    return json({ ...result, duplicateDelivery: receipt.duplicate });
  }),
});

http.route({
  path: "/integrations/n8n/events/writeback",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const auth = await authenticate(request, rawBody);
    if (!auth.ok) return auth.response;
    await ctx.runMutation(internal.automation.recordReceipt, {
      eventId: auth.eventId,
      source: "n8n-event",
    });

    let body: {
      eventId?: string;
      status?: "delivered" | "mock_logged" | "failed" | "skipped";
      errorSummary?: string;
      externalExecutionId?: string;
    };
    try {
      body = JSON.parse(rawBody) as typeof body;
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    if (!body.eventId || !body.status) {
      return json({ error: "invalid_payload" }, 400);
    }
    const result = await ctx.runMutation(internal.automation.applyWriteback, {
      eventId: body.eventId,
      status: body.status,
      errorSummary: body.errorSummary,
      externalExecutionId: body.externalExecutionId,
    });
    return json(result);
  }),
});

http.route({
  path: "/integrations/n8n/errors",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const auth = await authenticate(request, rawBody);
    if (!auth.ok) return auth.response;
    await ctx.runMutation(internal.automation.recordReceipt, {
      eventId: auth.eventId,
      source: "n8n-error",
    });
    let body: { eventId?: string; errorSummary?: string; executionId?: string };
    try {
      body = JSON.parse(rawBody) as typeof body;
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    if (body.eventId) {
      await ctx.runMutation(internal.automation.applyWriteback, {
        eventId: body.eventId,
        status: "failed",
        errorSummary: body.errorSummary ?? "Automation workflow failed",
        externalExecutionId: body.executionId,
      });
    }
    return json({ ok: true });
  }),
});

export default http;
