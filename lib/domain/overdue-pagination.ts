export const DEFAULT_OVERDUE_PAGE_LIMIT = 25;
export const DEFAULT_OVERDUE_MAX_PAGES = 40;

export type OverduePageDecision =
  | { action: "continue"; cursor: string; pagesFetched: number }
  | { action: "done"; pagesFetched: number }
  | {
      action: "fail";
      reason: "stuck_cursor" | "page_bound" | "unknown_cursor";
      pagesFetched: number;
      message: string;
    };

export function decideNextOverduePage(input: {
  requestedCursor: string | null;
  nextCursor: string | null;
  pagesFetched: number;
  maxPages?: number;
  error?: string | null;
}): OverduePageDecision {
  const pagesFetched = input.pagesFetched;
  const maxPages = input.maxPages ?? DEFAULT_OVERDUE_MAX_PAGES;

  if (input.error === "unknown_cursor") {
    return {
      action: "fail",
      reason: "unknown_cursor",
      pagesFetched,
      message: "Overdue reminder pagination received an unknown cursor",
    };
  }

  if (!input.nextCursor) {
    return { action: "done", pagesFetched };
  }

  if (input.nextCursor === input.requestedCursor) {
    return {
      action: "fail",
      reason: "stuck_cursor",
      pagesFetched,
      message: "Overdue reminder pagination cursor did not advance",
    };
  }

  if (pagesFetched >= maxPages) {
    return {
      action: "fail",
      reason: "page_bound",
      pagesFetched,
      message: `Overdue reminder pagination stopped after ${maxPages} pages`,
    };
  }

  return {
    action: "continue",
    cursor: input.nextCursor,
    pagesFetched,
  };
}

export async function collectPaginatedItems<T>(options: {
  fetchPage: (cursor: string | null) => Promise<{
    items: T[];
    nextCursor: string | null;
    error?: string | null;
  }>;
  maxPages?: number;
}): Promise<{
  items: T[];
  pagesFetched: number;
  decision: OverduePageDecision;
}> {
  const items: T[] = [];
  let cursor: string | null = null;
  let pagesFetched = 0;
  const maxPages = options.maxPages ?? DEFAULT_OVERDUE_MAX_PAGES;

  while (pagesFetched < maxPages) {
    const page = await options.fetchPage(cursor);
    pagesFetched += 1;
    items.push(...page.items);
    const decision = decideNextOverduePage({
      requestedCursor: cursor,
      nextCursor: page.nextCursor,
      pagesFetched,
      maxPages,
      error: page.error,
    });
    if (decision.action !== "continue") {
      return { items, pagesFetched, decision };
    }
    cursor = decision.cursor;
  }

  return {
    items,
    pagesFetched,
    decision: {
      action: "fail",
      reason: "page_bound",
      pagesFetched,
      message: `Overdue reminder pagination stopped after ${maxPages} pages`,
    },
  };
}
