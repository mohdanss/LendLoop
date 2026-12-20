import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import schema from "../../convex/schema";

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
});
