import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";
import { addUtcDays, utcToday } from "../../lib/domain/dates";
import { signBody, signedHeaderRecord } from "../../lib/domain/hmac";

/** Date helper: all booking tests are relative to today so they never go stale. */
const d = (offsetDays: number) => addUtcDays(utcToday(), offsetDays);

const modules = import.meta.glob("../../convex/**/*.{ts,js}");

function asUser(subject: string, email: string, name: string) {
  return {
    subject,
    issuer: "https://clerk.test",
    tokenIdentifier: `https://clerk.test|${subject}`,
    email,
    name,
  };
}

async function seedUsers(t: ReturnType<typeof convexTest>) {
  const alice = t.withIdentity(asUser("user_alice", "alice@example.com", "Alice"));
  const bob = t.withIdentity(asUser("user_bob", "bob@example.com", "Bob"));
  await alice.mutation(api.users.ensureCurrentUser, {});
  await bob.mutation(api.users.ensureCurrentUser, {});
  return { alice, bob };
}

describe("security and business rules", () => {
  it("rejects unauthenticated listing creation", async () => {
    const t = convexTest(schema, modules);
    await expect(
      t.mutation(api.tools.create, {
        name: "Hammer",
        category: "Hand tools",
        condition: "Good",
        description: "A claw hammer with a wooden handle.",
      }),
    ).rejects.toThrow();
  });

  it("lets an owner edit a listing and blocks other users", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await alice.mutation(api.tools.create, {
      name: "Hammer",
      category: "Hand tools",
      condition: "Good",
      description: "A claw hammer with a wooden handle.",
    });

    await expect(
      bob.mutation(api.tools.update, {
        toolId,
        name: "Stolen hammer",
        category: "Hand tools",
        condition: "Fair",
        description: "Trying to edit someone else's listing.",
      }),
    ).rejects.toThrow();

    await alice.mutation(api.tools.update, {
      toolId,
      name: "Claw hammer",
      category: "Hand tools",
      condition: "Good",
      description: "A claw hammer with a wooden handle.",
    });
  });

  it("prevents deleting another user's listing", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await alice.mutation(api.tools.create, {
      name: "Ladder",
      category: "Hand tools",
      condition: "Good",
      description: "Six foot aluminum step ladder.",
    });
    await expect(bob.mutation(api.tools.remove, { toolId })).rejects.toThrow();
    await alice.mutation(api.tools.remove, { toolId });
  });

  it("hides private owner data from public queries", async () => {
    const t = convexTest(schema, modules);
    const { alice } = await seedUsers(t);
    await alice.mutation(api.tools.create, {
      name: "Tent",
      category: "Camping",
      condition: "Like new",
      description: "Two person tent with rainfly and stakes.",
    });
    const preview = await t.query(api.tools.listPublicPreview, {});
    expect(preview).toEqual([
      expect.objectContaining({ name: "Tent", category: "Camping" }),
    ]);
    expect(preview[0]).not.toHaveProperty("description");
    expect(preview[0]).not.toHaveProperty("ownerId");
    expect(JSON.stringify(preview)).not.toContain("alice@example.com");
    const listed = await t.query(api.tools.listPublic, {
      paginationOpts: { numItems: 10, cursor: null },
    });
    const detail = await t.query(api.tools.getPublic, {
      toolId: listed.page[0]!._id,
    });
    expect(detail).toEqual(
      expect.objectContaining({ name: "Tent", category: "Camping" }),
    );
    expect(detail).not.toHaveProperty("description");
    expect(detail).not.toHaveProperty("ownerId");
    expect(JSON.stringify(detail)).not.toContain("alice@example.com");
  });

  it("blocks borrowing your own tool and overlapping approved dates", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await alice.mutation(api.tools.create, {
      name: "Drill",
      category: "Power tools",
      condition: "Good",
      description: "Cordless drill with a spare battery pack.",
    });

    await expect(
      alice.mutation(api.requests.create, {
        toolId,
        startDate: d(0),
        endDate: d(1),
      }),
    ).rejects.toThrow();

    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: d(0),
      endDate: d(2),
    });
    await alice.mutation(api.requests.approve, { requestId });

    const cara = t.withIdentity(asUser("user_cara", "cara@example.com", "Cara"));
    await cara.mutation(api.users.ensureCurrentUser, {});
    await expect(
      cara.mutation(api.requests.create, {
        toolId,
        startDate: d(1),
        endDate: d(3),
      }),
    ).rejects.toThrow();
  });

  it("creates a scheduled loan on approval instead of an active loan", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await alice.mutation(api.tools.create, {
      name: "Mixer",
      category: "Kitchen",
      condition: "Good",
      description: "Stand mixer with dough hook and whisk.",
    });
    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: d(3),
      endDate: d(5),
    });
    const loanId = await alice.mutation(api.requests.approve, { requestId });
    const loan = await alice.query(api.loans.getAuthorized, { loanId });
    expect(loan?.status).toBe("scheduled");
  });

  it("prevents unrelated users from viewing requests or returning loans", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await alice.mutation(api.tools.create, {
      name: "Saw",
      category: "Power tools",
      condition: "Fair",
      description: "Circular saw with a sharp blade guard.",
    });
    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: d(3),
      endDate: d(5),
    });
    const cara = t.withIdentity(asUser("user_cara", "cara@example.com", "Cara"));
    await cara.mutation(api.users.ensureCurrentUser, {});
    await expect(
      cara.query(api.requests.getAuthorized, { requestId }),
    ).rejects.toThrow();
    await expect(
      cara.mutation(api.requests.approve, { requestId }),
    ).rejects.toThrow();

    const loanId = await alice.mutation(api.requests.approve, { requestId });
    await expect(
      bob.mutation(api.loans.markReturned, { loanId }),
    ).rejects.toThrow();
    await alice.mutation(api.loans.markReturned, { loanId });
  });

  it("blocks self-assigned admin access", async () => {
    const t = convexTest(schema, modules);
    const { alice } = await seedUsers(t);
    await expect(alice.query(api.admin.stats, {})).rejects.toThrow();
    await expect(
      alice.mutation(api.admin.setTrustedLender, {
        userId: (await alice.query(api.users.me, {}))!._id,
        isTrustedLender: true,
      }),
    ).rejects.toThrow();
  });

  it("lets an allowlisted Clerk user become admin and mark a trusted lender", async () => {
    process.env.ADMIN_CLERK_USER_IDS = "user_admin";
    const t = convexTest(schema, modules);
    const admin = t.withIdentity(
      asUser("user_admin", "admin@example.com", "Admin"),
    );
    await admin.mutation(api.users.ensureCurrentUser, {});
    const me = await admin.query(api.users.me, {});
    expect(me?.role).toBe("admin");
    const stats = await admin.query(api.admin.stats, {});
    expect(stats.totalUsers).toBe(1);

    const bob = t.withIdentity(asUser("user_bob", "bob@example.com", "Bob"));
    await bob.mutation(api.users.ensureCurrentUser, {});
    const bobUser = await bob.query(api.users.me, {});
    await admin.mutation(api.admin.setTrustedLender, {
      userId: bobUser!._id,
      isTrustedLender: true,
    });
    const updated = await bob.query(api.users.me, {});
    expect(updated?.isTrustedLender).toBe(true);
  });

  it("deduplicates reminder write-backs by idempotency key", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await alice.mutation(api.tools.create, {
      name: "Washer",
      category: "Garden",
      condition: "Good",
      description: "Electric pressure washer with two nozzles.",
    });
    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: d(0),
      endDate: d(1),
    });
    const loanId = await alice.mutation(api.requests.approve, { requestId });

    const first = await t.mutation(internal.reminders.recordReminderOutcome, {
      loanId,
      reminderType: "overdue",
      scheduledDate: d(2),
      idempotencyKey: `overdue:${loanId}:${d(2)}`,
      status: "mock_logged",
    });
    const second = await t.mutation(internal.reminders.recordReminderOutcome, {
      loanId,
      reminderType: "overdue",
      scheduledDate: d(2),
      idempotencyKey: `overdue:${loanId}:${d(2)}`,
      status: "mock_logged",
    });
    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
  });

  it("paginates overdue loans until nextCursor is exhausted", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const loanIds = await t.run(async (ctx) => {
      const users = await ctx.db.query("users").collect();
      const lender = users.find((user) => user.clerkUserId === "user_alice")!;
      const borrower = users.find((user) => user.clerkUserId === "user_bob")!;
      const now = Date.now();
      const ids = [];
      for (let index = 0; index < 27; index += 1) {
        const toolId = await ctx.db.insert("tools", {
          ownerId: lender._id,
          name: `Tool ${index + 1}`,
          category: "Hand tools",
          condition: "Good",
          description: "Seeded overdue loan tool.",
          listingStatus: "active",
          createdAt: now,
          updatedAt: now,
        });
        const requestId = await ctx.db.insert("borrowRequests", {
          toolId,
          borrowerId: borrower._id,
          lenderId: lender._id,
          startDate: "2020-01-01",
          endDate: "2020-01-02",
          status: "approved",
          createdAt: now,
          updatedAt: now,
          respondedAt: now,
        });
        ids.push(
          await ctx.db.insert("loans", {
            toolId,
            requestId,
            borrowerId: borrower._id,
            lenderId: lender._id,
            startDate: "2020-01-01",
            endDate: "2020-01-02",
            status: "active",
            approvedAt: now,
            activatedAt: now,
            createdAt: now,
            updatedAt: now,
          }),
        );
      }
      const returnedToolId = await ctx.db.insert("tools", {
        ownerId: lender._id,
        name: "Returned drill",
        category: "Power tools",
        condition: "Good",
        description: "Already returned and should not be reminded.",
        listingStatus: "active",
        createdAt: now,
        updatedAt: now,
      });
      const returnedRequestId = await ctx.db.insert("borrowRequests", {
        toolId: returnedToolId,
        borrowerId: borrower._id,
        lenderId: lender._id,
        startDate: "2020-01-01",
        endDate: "2020-01-02",
        status: "approved",
        createdAt: now,
        updatedAt: now,
        respondedAt: now,
      });
      await ctx.db.insert("loans", {
        toolId: returnedToolId,
        requestId: returnedRequestId,
        borrowerId: borrower._id,
        lenderId: lender._id,
        startDate: "2020-01-01",
        endDate: "2020-01-02",
        status: "returned",
        approvedAt: now,
        activatedAt: now,
        returnedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      return ids;
    });
    void alice;
    void bob;

    const collected: string[] = [];
    let cursor: string | undefined;
    let pages = 0;
    for (;;) {
      const page = await t.query(internal.reminders.listEligibleOverdue, {
        cursor,
        limit: 25,
      });
      pages += 1;
      collected.push(...page.loans.map((loan) => loan.loanId));
      if (!page.nextCursor) {
        break;
      }
      cursor = page.nextCursor;
    }

    expect(pages).toBe(2);
    expect(collected).toHaveLength(27);
    expect(new Set(collected).size).toBe(27);
    expect(collected.sort()).toEqual([...loanIds].map(String).sort());

    const unknown = await t.query(internal.reminders.listEligibleOverdue, {
      cursor: "not-a-loan",
      limit: 25,
    });
    expect(unknown).toMatchObject({
      loans: [],
      nextCursor: null,
      error: "unknown_cursor",
    });
  });

  it("keeps nextCursor when a page has no currently eligible reminders", async () => {
    const t = convexTest(schema, modules);
    await seedUsers(t);
    const { firstPageLoanIds } = await t.run(async (ctx) => {
      const users = await ctx.db.query("users").collect();
      const lender = users.find((user) => user.clerkUserId === "user_alice")!;
      const borrower = users.find((user) => user.clerkUserId === "user_bob")!;
      const now = Date.now();
      const ids = [];
      for (let index = 0; index < 3; index += 1) {
        const toolId = await ctx.db.insert("tools", {
          ownerId: lender._id,
          name: `Paged tool ${index + 1}`,
          category: "Hand tools",
          condition: "Good",
          description: "Seeded overdue loan tool.",
          listingStatus: "active",
          createdAt: now,
          updatedAt: now,
        });
        const requestId = await ctx.db.insert("borrowRequests", {
          toolId,
          borrowerId: borrower._id,
          lenderId: lender._id,
          startDate: "2020-01-01",
          endDate: `2020-01-0${index + 2}`,
          status: "approved",
          createdAt: now,
          updatedAt: now,
          respondedAt: now,
        });
        ids.push(
          await ctx.db.insert("loans", {
            toolId,
            requestId,
            borrowerId: borrower._id,
            lenderId: lender._id,
            startDate: "2020-01-01",
            endDate: `2020-01-0${index + 2}`,
            status: "active",
            approvedAt: now,
            activatedAt: now,
            createdAt: now,
            updatedAt: now,
          }),
        );
      }
      return { firstPageLoanIds: ids.slice(0, 2) };
    });

    const today = utcToday();
    for (const loanId of firstPageLoanIds) {
      await t.mutation(internal.reminders.recordReminderOutcome, {
        loanId,
        reminderType: "overdue",
        scheduledDate: today,
        idempotencyKey: `overdue:${loanId}:${today}`,
        status: "mock_logged",
      });
    }

    const first = await t.query(internal.reminders.listEligibleOverdue, {
      limit: 2,
    });
    expect(first.loans).toHaveLength(0);
    expect(first.nextCursor).toBeTruthy();

    const second = await t.query(internal.reminders.listEligibleOverdue, {
      cursor: first.nextCursor ?? undefined,
      limit: 2,
    });
    expect(second.loans).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
  });
});

const ADMIN_ID = "user_admin";

function withEnv(values: Record<string, string | undefined>) {
  const previous: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  return () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
}

async function listing(
  user: ReturnType<ReturnType<typeof convexTest>["withIdentity"]>,
  name = "Drill",
) {
  return await user.mutation(api.tools.create, {
    name,
    category: "Power tools",
    condition: "Good",
    description: "Cordless drill with a spare battery pack.",
  });
}

describe("least privilege for admins", () => {
  it("lets admins remove listings but not act as lender or edit listings", async () => {
    const restore = withEnv({ ADMIN_CLERK_USER_IDS: ADMIN_ID });
    try {
      const t = convexTest(schema, modules);
      const { alice, bob } = await seedUsers(t);
      const admin = t.withIdentity(asUser(ADMIN_ID, "admin@example.com", "Admin"));
      await admin.mutation(api.users.ensureCurrentUser, {});

      const toolId = await listing(alice);
      const requestId = await bob.mutation(api.requests.create, {
        toolId,
        startDate: d(1),
        endDate: d(2),
      });

      await expect(admin.mutation(api.requests.approve, { requestId })).rejects.toThrow();
      await expect(admin.mutation(api.requests.decline, { requestId })).rejects.toThrow();
      await expect(
        admin.mutation(api.tools.update, {
          toolId,
          name: "Admin edit",
          category: "Other",
          condition: "Good",
          description: "Admins must not edit other people's listings.",
        }),
      ).rejects.toThrow();
      await expect(admin.query(api.tools.getMine, { toolId })).rejects.toThrow();

      const loanId = await alice.mutation(api.requests.approve, { requestId });
      await expect(admin.mutation(api.loans.markReturned, { loanId })).rejects.toThrow();
      await expect(admin.mutation(api.loans.confirmPickup, { loanId })).rejects.toThrow();
      // Viewing every loan is part of the admin role.
      expect(await admin.query(api.loans.getAuthorized, { loanId })).toBeTruthy();

      await alice.mutation(api.loans.markReturned, { loanId });
      await admin.mutation(api.admin.removeTool, { toolId });
      const preview = await t.query(api.tools.listPublicPreview, {});
      expect(preview).toHaveLength(0);
    } finally {
      restore();
    }
  });

  it("revokes admin access as soon as the ID leaves the allowlist", async () => {
    const restore = withEnv({ ADMIN_CLERK_USER_IDS: ADMIN_ID });
    try {
      const t = convexTest(schema, modules);
      const admin = t.withIdentity(asUser(ADMIN_ID, "admin@example.com", "Admin"));
      await admin.mutation(api.users.ensureCurrentUser, {});
      expect((await admin.query(api.admin.stats, {})).totalUsers).toBe(1);

      process.env.ADMIN_CLERK_USER_IDS = "";
      await expect(admin.query(api.admin.stats, {})).rejects.toThrow();
      expect((await admin.query(api.users.me, {}))?.role).toBe("user");

      await admin.mutation(api.users.ensureCurrentUser, {});
      const stored = await t.run(async (ctx) => ctx.db.query("users").first());
      expect(stored?.role).toBe("user");
    } finally {
      restore();
    }
  });
});

describe("audit log", () => {
  it("records privileged and lifecycle actions with ids only", async () => {
    const restore = withEnv({ ADMIN_CLERK_USER_IDS: ADMIN_ID });
    try {
      const t = convexTest(schema, modules);
      const { alice, bob } = await seedUsers(t);
      const admin = t.withIdentity(asUser(ADMIN_ID, "admin@example.com", "Admin"));
      await admin.mutation(api.users.ensureCurrentUser, {});
      const toolId = await listing(alice);
      const requestId = await bob.mutation(api.requests.create, {
        toolId,
        startDate: d(1),
        endDate: d(2),
      });
      const loanId = await alice.mutation(api.requests.approve, { requestId });
      await alice.mutation(api.loans.markReturned, { loanId });
      const bobUser = await bob.query(api.users.me, {});
      await admin.mutation(api.admin.setTrustedLender, {
        userId: bobUser!._id,
        isTrustedLender: true,
      });
      await admin.mutation(api.admin.removeTool, { toolId });

      const log = await admin.query(api.admin.listAuditLogs, {
        paginationOpts: { numItems: 50, cursor: null },
      });
      const actions = log.page.map((entry) => entry.action);
      expect(actions).toEqual(
        expect.arrayContaining([
          "role.changed",
          "request.approved",
          "loan.returned",
          "lender.trust_granted",
          "listing.removed",
        ]),
      );
      const serialized = JSON.stringify(log.page);
      expect(serialized).not.toContain("@example.com");
      expect(serialized).not.toContain("Alice");
      await expect(
        alice.query(api.admin.listAuditLogs, {
          paginationOpts: { numItems: 10, cursor: null },
        }),
      ).rejects.toThrow();
    } finally {
      restore();
    }
  });
});

describe("abuse limits", () => {
  it("rate limits borrow requests per user", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolIds = [];
    for (let i = 0; i < 12; i += 1) toolIds.push(await listing(alice, `Tool ${i}`));
    let created = 0;
    let blocked = 0;
    for (const toolId of toolIds) {
      try {
        await bob.mutation(api.requests.create, {
          toolId,
          startDate: d(1),
          endDate: d(2),
        });
        created += 1;
      } catch {
        blocked += 1;
      }
    }
    // Ten pending requests is the cap, whichever limit trips first.
    expect(created).toBe(10);
    expect(blocked).toBe(2);
  });

  it("rate limits listing writes and resets after the window", async () => {
    const t = convexTest(schema, modules);
    const { alice } = await seedUsers(t);
    for (let i = 0; i < 30; i += 1) await listing(alice, `Tool ${i}`);
    await expect(listing(alice, "One too many")).rejects.toThrow(/too often/);

    // Age the window out: the same user may write again.
    await t.run(async (ctx) => {
      for (const row of await ctx.db.query("rateLimits").collect()) {
        await ctx.db.patch(row._id, { windowStart: Date.now() - 2 * 60 * 60 * 1000 });
      }
    });
    await listing(alice, "After the window");
  });

  it("caps loan length and booking horizon", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await listing(alice);
    await expect(
      bob.mutation(api.requests.create, { toolId, startDate: d(1), endDate: d(45) }),
    ).rejects.toThrow(/at most 30 days/);
    await expect(
      bob.mutation(api.requests.create, { toolId, startDate: d(400), endDate: d(401) }),
    ).rejects.toThrow(/year in advance/);
    await bob.mutation(api.requests.create, {
      toolId,
      startDate: d(1),
      endDate: d(30),
    });
  });

  it("limits how many active listings one user can hold", async () => {
    const t = convexTest(schema, modules);
    const { alice } = await seedUsers(t);
    await t.run(async (ctx) => {
      const owner = (await ctx.db.query("users").collect()).find(
        (user) => user.clerkUserId === "user_alice",
      )!;
      const now = Date.now();
      for (let i = 0; i < 50; i += 1) {
        await ctx.db.insert("tools", {
          ownerId: owner._id,
          name: `Seed ${i}`,
          category: "Other",
          condition: "Good",
          description: "Seeded to reach the listing cap.",
          listingStatus: "active",
          createdAt: now,
          updatedAt: now,
        });
      }
    });
    await expect(listing(alice)).rejects.toThrow(/at most 50/);
  });
});

describe("n8n integration endpoints", () => {
  const SECRET = "test-writeback-secret-with-enough-length";

  async function signed(path: string, body: unknown, eventId: string, overrides?: { timestamp?: number }) {
    const raw = JSON.stringify(body);
    const headers = await signBody(SECRET, raw, eventId, overrides?.timestamp);
    return { path, raw, headers: signedHeaderRecord(headers) };
  }

  async function overdueLoan(t: ReturnType<typeof convexTest>) {
    const { alice, bob } = await seedUsers(t);
    const toolId = await listing(alice);
    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: d(0),
      endDate: d(1),
    });
    return await alice.mutation(api.requests.approve, { requestId });
  }

  it("rejects unsigned, stale, tampered and oversized calls", async () => {
    const restore = withEnv({ N8N_WRITEBACK_SECRET: SECRET });
    try {
      const t = convexTest(schema, modules);
      const url = "/integrations/n8n/overdue-loans";
      expect((await t.fetch(url, { method: "POST", body: "{}" })).status).toBe(401);

      const stale = await signed(url, {}, "e1", { timestamp: Math.floor(Date.now() / 1000) - 3600 });
      expect(
        (await t.fetch(url, { method: "POST", body: stale.raw, headers: stale.headers })).status,
      ).toBe(401);

      const ok = await signed(url, { limit: 5 }, "e2");
      expect(
        (await t.fetch(url, { method: "POST", body: ok.raw, headers: ok.headers })).status,
      ).toBe(200);
      expect(
        (await t.fetch(url, { method: "POST", body: `${ok.raw} `, headers: ok.headers })).status,
      ).toBe(401);

      const big = await signed(url, { pad: "x".repeat(20_000) }, "e3");
      expect(
        (await t.fetch(url, { method: "POST", body: big.raw, headers: big.headers })).status,
      ).toBe(413);
    } finally {
      restore();
    }
  });

  it("fails closed when the write-back secret is not configured", async () => {
    const restore = withEnv({ N8N_WRITEBACK_SECRET: undefined });
    try {
      const t = convexTest(schema, modules);
      const call = await signed("/integrations/n8n/overdue-loans", {}, "e1");
      const response = await t.fetch(call.path, { method: "POST", body: call.raw, headers: call.headers });
      expect(response.status).toBe(503);
    } finally {
      restore();
    }
  });

  it("validates reminder write-backs and keeps them idempotent", async () => {
    const restore = withEnv({ N8N_WRITEBACK_SECRET: SECRET });
    try {
      const t = convexTest(schema, modules);
      const loanId = await overdueLoan(t);
      const today = utcToday();
      const body = {
        loanId,
        reminderType: "overdue",
        scheduledDate: today,
        idempotencyKey: `overdue:${loanId}:${today}`,
        status: "sent",
      };
      const path = "/integrations/n8n/reminders/writeback";
      const post = async (payload: unknown, eventId: string) => {
        const call = await signed(path, payload, eventId);
        return t.fetch(path, { method: "POST", body: call.raw, headers: call.headers });
      };

      const first = await post(body, "reminder-1");
      expect(first.status).toBe(200);
      expect((await first.json()).duplicate).toBe(false);
      const second = await post(body, "reminder-1-retry");
      expect((await second.json()).duplicate).toBe(true);
      const records = await t.run(async (ctx) => ctx.db.query("reminderRecords").collect());
      expect(records).toHaveLength(1);

      expect((await post({ ...body, status: "exploded" }, "r2")).status).toBe(400);
      expect((await post({ ...body, idempotencyKey: "overdue:other:2020-01-01" }, "r3")).status).toBe(400);
      expect((await post({ ...body, loanId: "not-a-loan-id" }, "r4")).status).toBe(400);
    } finally {
      restore();
    }
  });

  it("surfaces reported workflow failures in the audit log exactly once", async () => {
    const restore = withEnv({ N8N_WRITEBACK_SECRET: SECRET, ADMIN_CLERK_USER_IDS: ADMIN_ID });
    try {
      const t = convexTest(schema, modules);
      const admin = t.withIdentity(asUser(ADMIN_ID, "admin@example.com", "Admin"));
      await admin.mutation(api.users.ensureCurrentUser, {});
      const path = "/integrations/n8n/errors";
      const call = await signed(path, { errorSummary: "Fetch failed", executionId: "42" }, "error-42");
      for (let i = 0; i < 2; i += 1) {
        const response = await t.fetch(path, { method: "POST", body: call.raw, headers: call.headers });
        expect(response.status).toBe(200);
      }
      const log = await admin.query(api.admin.listAuditLogs, {
        paginationOpts: { numItems: 20, cursor: null },
      });
      const failures = log.page.filter((entry) => entry.action === "automation.workflow_failed");
      expect(failures).toHaveLength(1);
      expect(failures[0]!.detail).toBe("Fetch failed");
    } finally {
      restore();
    }
  });
});

describe("outbox dispatch", () => {
  it("sends a minimal signed payload and never follows redirects", async () => {
    const restore = withEnv({
      N8N_REQUEST_WEBHOOK_URL: "https://n8n.example.test/webhook/x",
      N8N_WEBHOOK_SIGNING_SECRET: "test-signing-secret-with-enough-length",
    });
    const realFetch = globalThis.fetch;
    const calls: { url: string; init: RequestInit }[] = [];
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ status: "delivered", executionId: "7" }), {
        status: 200,
      });
    }) as typeof fetch;
    try {
      const t = convexTest(schema, modules);
      const { alice, bob } = await seedUsers(t);
      const toolId = await listing(alice);
      await bob.mutation(api.requests.create, { toolId, startDate: d(1), endDate: d(2) });
      const events = await t.run(async (ctx) => ctx.db.query("automationEvents").collect());
      await t.action(internal.automation.dispatchEvent, { automationEventId: events[0]!._id });

      // The scheduler may also run the same event, so assert on every call
      // rather than on how many there were.
      expect(calls.length).toBeGreaterThanOrEqual(1);
      for (const call of calls) {
        expect(call.init.redirect).toBe("manual");
        const body = JSON.parse(String(call.init.body));
        expect(Object.keys(body).sort()).toEqual(
          [
            "endDate", "eventId", "eventTimestamp", "eventType", "loanId",
            "recipientEmail", "requestId", "requestStatus", "startDate", "toolName",
          ].sort(),
        );
        expect(JSON.stringify(body)).not.toMatch(/Alice|Bob|description/);
      }
      const updated = await t.run(async (ctx) => ctx.db.get(events[0]!._id));
      expect(updated?.status).toBe("delivered");
    } finally {
      globalThis.fetch = realFetch;
      restore();
    }
  });

  it("does not treat a 2xx without a confirmed status as delivered", async () => {
    const restore = withEnv({
      N8N_REQUEST_WEBHOOK_URL: "https://n8n.example.test/webhook/x",
      N8N_WEBHOOK_SIGNING_SECRET: "test-signing-secret-with-enough-length",
    });
    const realFetch = globalThis.fetch;
    // An n8n run that errored before responding answers 200 with an empty body.
    globalThis.fetch = (async () => new Response("", { status: 200 })) as typeof fetch;
    try {
      const t = convexTest(schema, modules);
      const { alice, bob } = await seedUsers(t);
      const toolId = await listing(alice);
      await bob.mutation(api.requests.create, { toolId, startDate: d(1), endDate: d(2) });
      const events = await t.run(async (ctx) => ctx.db.query("automationEvents").collect());
      await t.action(internal.automation.dispatchEvent, { automationEventId: events[0]!._id });
      const updated = await t.run(async (ctx) => ctx.db.get(events[0]!._id));
      expect(updated?.status).toBe("retrying");
    } finally {
      globalThis.fetch = realFetch;
      restore();
    }
  });

  it("refuses to send over plain HTTP to a non-local host", async () => {
    const restore = withEnv({
      N8N_REQUEST_WEBHOOK_URL: "http://n8n.example.test/webhook/x",
      N8N_WEBHOOK_SIGNING_SECRET: "test-signing-secret-with-enough-length",
    });
    const realFetch = globalThis.fetch;
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}");
    }) as typeof fetch;
    try {
      const t = convexTest(schema, modules);
      const { alice, bob } = await seedUsers(t);
      const toolId = await listing(alice);
      await bob.mutation(api.requests.create, { toolId, startDate: d(1), endDate: d(2) });
      const events = await t.run(async (ctx) => ctx.db.query("automationEvents").collect());
      await t.action(internal.automation.dispatchEvent, { automationEventId: events[0]!._id });
      expect(called).toBe(false);
      const updated = await t.run(async (ctx) => ctx.db.get(events[0]!._id));
      expect(updated?.status).toBe("failed");
    } finally {
      globalThis.fetch = realFetch;
      restore();
    }
  });
});

describe("data retention", () => {
  it("purges expired operational data and keeps business records", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const toolId = await listing(alice);
    await bob.mutation(api.requests.create, { toolId, startDate: d(1), endDate: d(2) });
    await t.run(async (ctx) => {
      const old = Date.now() - 400 * 24 * 60 * 60 * 1000;
      await ctx.db.insert("auditLogs", {
        actorType: "system",
        action: "role.changed",
        targetType: "user",
        createdAt: old,
      });
      const [event] = await ctx.db.query("automationEvents").collect();
      await ctx.db.patch(event!._id, { status: "delivered", createdAt: old });
    });
    const purged = await t.mutation(internal.retention.purgeExpired, {});
    expect(purged.audit).toBe(1);
    expect(purged.events).toBe(1);
    const requests = await t.run(async (ctx) => ctx.db.query("borrowRequests").collect());
    expect(requests).toHaveLength(1);
  });
});

describe("browse", () => {
  it("filters by name, category and availability and flags own listings", async () => {
    const t = convexTest(schema, modules);
    const { alice, bob } = await seedUsers(t);
    const drill = await listing(alice, "Cordless drill");
    await alice.mutation(api.tools.create, {
      name: "Garden rake",
      category: "Garden",
      condition: "Good",
      description: "Steel garden rake with a long handle.",
    });
    const requestId = await bob.mutation(api.requests.create, {
      toolId: drill,
      startDate: d(0),
      endDate: d(1),
    });
    await alice.mutation(api.requests.approve, { requestId });

    const page = { numItems: 20, cursor: null };
    const all = await bob.query(api.tools.browse, { paginationOpts: page });
    expect(all.page).toHaveLength(2);
    expect(all.page.every((tool) => tool.isOwnListing === false)).toBe(true);
    expect((await alice.query(api.tools.browse, { paginationOpts: page })).page[0]!.isOwnListing).toBe(true);

    const search = await bob.query(api.tools.browse, { paginationOpts: page, search: "RAKE" });
    expect(search.page.map((tool) => tool.name)).toEqual(["Garden rake"]);
    const garden = await bob.query(api.tools.browse, { paginationOpts: page, category: "Garden" });
    expect(garden.page).toHaveLength(1);
    const onLoan = await bob.query(api.tools.browse, { paginationOpts: page, availability: "on_loan" });
    expect(onLoan.page.map((tool) => tool.name)).toEqual(["Cordless drill"]);
    const free = await bob.query(api.tools.browse, { paginationOpts: page, availability: "available" });
    expect(free.page.map((tool) => tool.name)).toEqual(["Garden rake"]);
    for (const tool of all.page) {
      expect(tool).not.toHaveProperty("ownerId");
      expect(JSON.stringify(tool)).not.toContain("@example.com");
    }
  });
});
