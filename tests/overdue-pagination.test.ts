import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  collectPaginatedItems,
  decideNextOverduePage,
} from "../lib/domain/overdue-pagination";

function pageStore(total: number, pageSize: number) {
  const ids = Array.from({ length: total }, (_, index) => `loan-${index + 1}`);
  return async (cursor: string | null) => {
    const start = cursor ? ids.findIndex((id) => id === cursor) + 1 : 0;
    const slice = ids.slice(start, start + pageSize);
    const nextCursor =
      start + pageSize < ids.length ? slice[slice.length - 1] ?? null : null;
    return { items: slice, nextCursor };
  };
}

describe("overdue reminder pagination", () => {
  it("walks every page until nextCursor is exhausted", async () => {
    const result = await collectPaginatedItems({
      fetchPage: pageStore(27, 25),
      maxPages: 40,
    });
    expect(result.items).toHaveLength(27);
    expect(result.pagesFetched).toBe(2);
    expect(result.decision).toEqual({ action: "done", pagesFetched: 2 });
  });

  it("continues past an empty eligible page when nextCursor remains", async () => {
    const pages = [
      { items: [] as string[], nextCursor: "cursor-1" },
      { items: ["loan-26"], nextCursor: null },
    ];
    let index = 0;
    const result = await collectPaginatedItems({
      fetchPage: async () => pages[index++]!,
      maxPages: 40,
    });
    expect(result.items).toEqual(["loan-26"]);
    expect(result.pagesFetched).toBe(2);
    expect(result.decision.action).toBe("done");
  });

  it("fails when a cursor does not advance", async () => {
    const result = await collectPaginatedItems({
      fetchPage: async (cursor) => ({
        items: ["loan-1"],
        nextCursor: cursor ?? "stuck",
      }),
      maxPages: 40,
    });
    expect(result.decision).toMatchObject({
      action: "fail",
      reason: "stuck_cursor",
    });
  });

  it("fails when the page bound is hit", async () => {
    const result = await collectPaginatedItems({
      fetchPage: async (cursor) => ({
        items: [cursor ?? "loan-1"],
        nextCursor: `${cursor ?? "loan"}-next`,
      }),
      maxPages: 3,
    });
    expect(result.pagesFetched).toBe(3);
    expect(result.decision).toMatchObject({
      action: "fail",
      reason: "page_bound",
    });
  });

  it("fails visibly for an unknown cursor", () => {
    expect(
      decideNextOverduePage({
        requestedCursor: "missing",
        nextCursor: null,
        pagesFetched: 2,
        error: "unknown_cursor",
      }),
    ).toMatchObject({ action: "fail", reason: "unknown_cursor" });
  });

  it("exports a looping workflow that bounds pagination and keeps write-back", () => {
    const workflow = JSON.parse(
      readFileSync(
        path.join(process.cwd(), "n8n/workflows/overdue-reminders.json"),
        "utf8",
      ),
    ) as {
      nodes: Array<{ name: string; parameters?: { jsCode?: string } }>;
      connections: Record<string, { main: Array<Array<{ node: string }>> }>;
    };
    const names = workflow.nodes.map((node) => node.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "Init pagination",
        "Sign overdue request",
        "Fetch overdue loans",
        "Evaluate page",
        "Send reminder",
        "Write reminder outcome",
        "Advance page",
        "More pages?",
        "Record pagination failure",
        "Throw pagination failure",
      ]),
    );
    expect(workflow.connections["More pages?"]?.main[0]?.[0]?.node).toBe(
      "Sign overdue request",
    );
    const source = workflow.nodes
      .map((node) => node.parameters?.jsCode ?? "")
      .join("\n");
    expect(source).toContain("nextCursor");
    expect(source).toContain("OVERDUE_MAX_PAGES");
    expect(source).toContain("stuck_cursor");
    expect(source).toContain("page_bound");
    expect(source).toContain("idempotencyKey");
    expect(source).toContain("x-lendloop-signature");
    expect(source).toContain("/integrations/n8n/errors");
    expect(JSON.stringify(workflow)).not.toMatch(/sk_live|whsec_|BEGIN PRIVATE/);
  });
});
