import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";
import { utcToday } from "../../lib/domain/dates";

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
        startDate: "2026-12-21",
        endDate: "2026-12-22",
      }),
    ).rejects.toThrow();

    const requestId = await bob.mutation(api.requests.create, {
      toolId,
      startDate: "2026-12-21",
      endDate: "2026-12-23",
    });
    await alice.mutation(api.requests.approve, { requestId });

    const cara = t.withIdentity(asUser("user_cara", "cara@example.com", "Cara"));
    await cara.mutation(api.users.ensureCurrentUser, {});
    await expect(
      cara.mutation(api.requests.create, {
        toolId,
        startDate: "2026-12-22",
        endDate: "2026-12-24",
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
      startDate: "2026-12-24",
      endDate: "2026-12-26",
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
      startDate: "2026-12-24",
      endDate: "2026-12-26",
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
      startDate: "2026-12-21",
      endDate: "2026-12-22",
    });
    const loanId = await alice.mutation(api.requests.approve, { requestId });

    const first = await t.mutation(internal.reminders.recordReminderOutcome, {
      loanId,
      reminderType: "overdue",
      scheduledDate: "2026-12-23",
      idempotencyKey: `overdue:${loanId}:2026-12-23`,
      status: "mock_logged",
    });
    const second = await t.mutation(internal.reminders.recordReminderOutcome, {
      loanId,
      reminderType: "overdue",
      scheduledDate: "2026-12-23",
      idempotencyKey: `overdue:${loanId}:2026-12-23`,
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
