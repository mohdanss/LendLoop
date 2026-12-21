import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { signBody } from "../lib/domain/hmac";

type WorkflowNode = {
  name: string;
  type: string;
  parameters: Record<string, unknown>;
  retryOnFail?: boolean;
  onError?: string;
};
type Workflow = {
  nodes: WorkflowNode[];
  connections: Record<string, { main: { node: string }[][] }>;
  settings: Record<string, unknown>;
};

const dir = join(__dirname, "..", "n8n", "workflows");
const names = ["request-notifications", "overdue-reminders", "error-handler"];
const load = (name: string): Workflow =>
  JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8"));
const node = (workflow: Workflow, name: string) =>
  workflow.nodes.find((candidate) => candidate.name === name)!;

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (
  ...args: string[]
) => (...values: unknown[]) => Promise<{ json: Record<string, unknown> }[]>;

/** Runs an n8n Code node body with the globals n8n provides, stubbed. */
async function runCodeNode(
  code: string,
  context: {
    json?: Record<string, unknown>;
    env?: Record<string, string>;
    items?: { json: Record<string, unknown> }[];
    staticData?: Record<string, unknown>;
  },
) {
  const fn = new AsyncFunction(
    "require",
    "$json",
    "$env",
    "$input",
    "$getWorkflowStaticData",
    "$execution",
    "fetch",
    "console",
    code,
  );
  const items = context.items ?? [{ json: context.json ?? {} }];
  const staticData = context.staticData ?? {};
  return await fn(
    createRequire(import.meta.url),
    context.json ?? {},
    context.env ?? {},
    { first: () => items[0], all: () => items },
    () => staticData,
    { id: "exec-1" },
    async () => new Response("{}", { status: 200 }),
    { log: () => {} },
  );
}

describe("n8n workflow exports", () => {
  it.each(names)("%s is valid JSON with consistent connections", (name) => {
    const workflow = load(name);
    const known = new Set(workflow.nodes.map((n) => n.name));
    for (const [from, outputs] of Object.entries(workflow.connections)) {
      expect(known.has(from)).toBe(true);
      for (const branch of outputs.main) {
        for (const target of branch) expect(known.has(target.node)).toBe(true);
      }
    }
  });

  it.each(names)("%s contains no secrets or hard-coded hosts", (name) => {
    const text = readFileSync(join(dir, `${name}.json`), "utf8");
    expect(text).not.toMatch(/re_[A-Za-z0-9]{16,}|sk_(live|test)_|whsec_|Bearer [A-Za-z0-9]{20,}/);
    expect(text).not.toMatch(/https?:\/\/[a-z0-9-]+\.(convex\.(site|cloud)|clerk\.)/i);
    // Credentials must come from the environment, not literals in code.
    expect(text).toContain("$env.");
  });

  it("every outbound HTTP call retries and has a timeout", () => {
    for (const name of names) {
      for (const n of load(name).nodes.filter((x) => x.type === "n8n-nodes-base.httpRequest")) {
        expect(n.retryOnFail, `${name}/${n.name}`).toBe(true);
        expect((n.parameters.options as { timeout?: number }).timeout).toBeGreaterThan(0);
      }
    }
  });

  it("a failed send answers 502 and still fails the execution", () => {
    const workflow = load("request-notifications");
    expect(node(workflow, "Send notification").onError).toBe("continueErrorOutput");
    const branches = workflow.connections["Send notification"]!.main;
    expect(branches[1]![0]!.node).toBe("Build failure response");
    const respond = node(workflow, "Respond 502");
    expect((respond.parameters.options as { responseCode: number }).responseCode).toBe(502);
    expect(workflow.connections["Respond 502"]!.main[0]![0]!.node).toBe("Fail execution");
  });

  it("the notification webhook answers 401 for bad signatures", () => {
    const workflow = load("request-notifications");
    const webhook = node(workflow, "Webhook");
    expect(webhook.parameters.responseMode).toBe("responseNode");
    const reject = node(workflow, "Respond 401");
    expect((reject.parameters.options as { responseCode: number }).responseCode).toBe(401);
  });
});

describe("request-notifications code nodes", () => {
  const secret = "n8n-signing-secret-with-enough-length";
  const workflow = load("request-notifications");
  const payload = {
    eventId: "evt-1",
    eventType: "request.created",
    toolName: "Drill",
    eventTimestamp: Date.now(),
    recipientEmail: "lender@example.com",
    startDate: "2030-01-01",
    endDate: "2030-01-02",
  };

  async function verify(options: { secret?: string; tamper?: boolean; ageSeconds?: number }) {
    const raw = JSON.stringify(payload);
    const signed = await signBody(
      options.secret ?? secret,
      raw,
      payload.eventId,
      Math.floor(Date.now() / 1000) - (options.ageSeconds ?? 0),
    );
    const result = await runCodeNode(
      node(workflow, "Verify HMAC").parameters.jsCode as string,
      {
        json: {
          rawBody: options.tamper ? `${raw} ` : raw,
          headers: {
            "x-lendloop-timestamp": signed.timestamp,
            "x-lendloop-event-id": signed.eventId,
            "x-lendloop-signature": signed.signature,
          },
        },
        env: { N8N_WEBHOOK_SIGNING_SECRET: secret },
      },
    );
    return result[0]!.json;
  }

  it("accepts a payload signed the way Convex signs it", async () => {
    expect((await verify({})).ok).toBe(true);
  });

  it("rejects wrong secret, tampered body and stale timestamps", async () => {
    expect((await verify({ secret: "another-secret-entirely-different" })).ok).toBe(false);
    expect((await verify({ tamper: true })).ok).toBe(false);
    expect((await verify({ ageSeconds: 3600 })).reason).toBe("expired");
  });

  it("sends each event at most once, even when delivered twice", async () => {
    const staticData: Record<string, unknown> = {};
    const code = node(workflow, "Send notification").parameters.jsCode as string;
    const json = { ...payload, subject: "s", text: "t", audience: "lender" };
    const first = await runCodeNode(code, { json, env: {}, staticData });
    const second = await runCodeNode(code, { json, env: {}, staticData });
    expect(first[0]!.json.status).toBe("mock_logged");
    expect(first[0]!.json.duplicate).toBeUndefined();
    expect(second[0]!.json.duplicate).toBe(true);
  });

  it("uses a deterministic write-back event id so replays are detectable", async () => {
    const code = node(workflow, "Sign write-back").parameters.jsCode as string;
    const env = { N8N_WRITEBACK_SECRET: "wb-secret", CONVEX_SITE_URL: "https://x.convex.site" };
    const json = { eventId: "evt-9", status: "delivered" };
    const a = await runCodeNode(code, { json, env });
    const b = await runCodeNode(code, { json, env });
    const headers = (r: typeof a) => (r[0]!.json.headers as Record<string, string>)["x-lendloop-event-id"];
    expect(headers(a)).toBe("writeback-evt-9");
    expect(headers(b)).toBe(headers(a));
  });
});

describe("overdue-reminders code nodes", () => {
  const workflow = load("overdue-reminders");

  it("fails the run loudly when a write-back did not land", async () => {
    const code = node(workflow, "Assert write-backs").parameters.jsCode as string;
    const good = { json: { ok: true } };
    await expect(runCodeNode(code, { items: [good, good] })).resolves.toHaveLength(2);
    await expect(
      runCodeNode(code, { items: [good, { json: { error: "boom" } }] }),
    ).rejects.toThrow(/1 of 2 reminder write-backs failed/);
  });

  it("derives the idempotency key Convex expects", async () => {
    const code = node(workflow, "Sign reminder write-back").parameters.jsCode as string;
    const loan = {
      loanId: "loan1",
      reminderType: "overdue",
      scheduledDate: "2030-01-05",
      idempotencyKey: "overdue:loan1:2030-01-05",
      status: "sent",
    };
    const out = await runCodeNode(code, {
      items: [{ json: loan }],
      env: { N8N_WRITEBACK_SECRET: "wb", CONVEX_SITE_URL: "https://x.convex.site" },
    });
    const body = JSON.parse(out[0]!.json.body as string);
    expect(body.idempotencyKey).toBe(`${body.reminderType}:${body.loanId}:${body.scheduledDate}`);
  });
});

describe("error-handler code node", () => {
  it("summarises failures usefully without leaking emails or tokens", async () => {
    const workflow = load("error-handler");
    const out = await runCodeNode(
      node(workflow, "Sanitize error").parameters.jsCode as string,
      {
        json: {
          workflow: { name: "LendLoop Request Notifications" },
          execution: {
            id: "77",
            lastNodeExecuted: "Send notification",
            error: {
              message:
                "Email provider failed for lender@example.com using key re_abcdefghijklmnopqrstuvwxyz0123",
            },
          },
        },
      },
    );
    const summary = String(out[0]!.json.errorSummary);
    expect(summary).toContain("LendLoop Request Notifications / Send notification");
    expect(summary).toContain("Email provider failed");
    expect(summary).not.toContain("lender@example.com");
    expect(summary).not.toContain("re_abcdefghijklmnopqrstuvwxyz0123");
    expect(summary.length).toBeLessThanOrEqual(180);
    expect(out[0]!.json.receiptId).toBe("error-77");
  });
});
