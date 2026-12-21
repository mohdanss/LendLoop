# LendLoop architecture

Every section states **what** was built and **why** it was built that way. Security-specific reasoning lives in [SECURITY.md](SECURITY.md); the two documents reference each other.

## 1. System overview

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js App Router UI]
  end
  UI -- session --> Clerk[Clerk]
  UI -- "queries / mutations (JWT)" --> Convex[(Convex)]
  Clerk -. "JWT issuer (verified by Convex)" .-> Convex
  Convex -- "HMAC-signed outbox event" --> N8N[n8n]
  N8N -- "HMAC-signed write-back / overdue fetch" --> Convex
  N8N --> Mail[Email provider or labelled log adapter]
```

| Component | Responsibility | Why this component |
|---|---|---|
| **Next.js (App Router)** | Public page, signed-in dashboard, admin console | Server-rendered public pages give SEO and a fast first paint, the signed-in area is client-side and reactive. |
| **Clerk** | Sign-up, sign-in, sessions | Identity is a solved problem and a poor place for custom code. Convex trusts only Clerk-issued JWTs. |
| **Convex** | Data, business rules, authorization, scheduled jobs, HTTP endpoints | Every rule is a server function with transactional guarantees, so authorization cannot be bypassed from the UI. |
| **n8n** | Notification delivery, daily overdue sweep | Delivery channels change often and are operations work, not product logic. Keeping them in a workflow engine means the app never imports an email SDK and a channel swap needs no deploy. |

**Boundary rule:** Convex decides *what is true and who may act*; n8n decides *how a message is delivered*. n8n never makes an authorization or eligibility decision. For overdue reminders, Convex returns the already-filtered list.

## 2. Repository layout

```
app/            Next.js routes: public (/, /browse), /dashboard/*, /admin/*
components/     UI primitives, layout shells, tool and automation components
convex/         schema, queries/mutations, HTTP endpoints, crons
convex/lib/     auth, audit log, rate limiter, outbox, availability, errors
lib/domain/     pure logic shared by UI and Convex (dates, HMAC, constants)
lib/validation/ zod schemas shared by UI and Convex
n8n/workflows/  exported workflow JSON (no secrets)
tests/          unit, Convex backend (convex-test), workflow code-node tests
```

**Why `lib/domain` and `lib/validation` are shared:** the form and the mutation validate with the *same* zod schema, so the UI error message and the server rule cannot drift. The server remains authoritative; the shared schema only removes duplication.

## 3. Data model

| Table | Purpose | Notable fields / indexes |
|---|---|---|
| `users` | Mirror of the Clerk identity | `clerkUserId` (unique lookup), `role`, `isTrustedLender` |
| `tools` | Listings | `ownerId`, `listingStatus` (`active`/`removed`), indexes by owner, status, status+category, owner+status |
| `borrowRequests` | A borrower's ask for a date range | `pending → approved/declined/cancelled` |
| `loans` | Created on approval | `scheduled → active → returned`; `by_status_and_endDate` powers overdue lookup |
| `automationEvents` | **Transactional outbox** for notifications | `eventId` (idempotency identity), `status`, `attemptCount`, `errorSummary` |
| `reminderRecords` | One row per overdue reminder attempt | unique-by-`idempotencyKey` |
| `webhookReceipts` | Inbound event IDs seen from n8n | detects replays and duplicate deliveries |
| `auditLogs` | Append-only record of privileged / lifecycle actions | IDs only, no personal data |
| `rateLimits` | Fixed-window counters per user and action | `key = action:userId` |

Design choices:

- **Dates are `YYYY-MM-DD` UTC strings, timestamps are epoch milliseconds.** A loan is a calendar-day range, not an instant. Strings sort lexicographically and compare without time-zone surprises, and "overdue" is a plain `endDate < today(UTC)` index range. The trade-off (a lender in UTC-10 sees "overdue" up to ten hours early) is accepted and documented in §8.
- **Pending requests do not reserve a tool.** Only `scheduled`/`active` loans block dates. Otherwise one borrower could lock a tool by spamming requests. Approving a request auto-declines overlapping pending ones in the same transaction, which is what prevents double-booking.
- **Removal is a soft delete** (`listingStatus = removed`) so loan and audit history never dangle. Removal is refused while a loan is open and cancels pending requests.
- **Convex validators are the schema.** Every enum (category, status, role) is a union of literals generated from `lib/domain/constants.ts`, so an invalid value cannot be written even by a buggy function.

## 4. Authentication and authorization

1. Clerk issues a JWT; Convex verifies it against `CLERK_JWT_ISSUER_DOMAIN` (`convex/auth.config.ts`).
2. `users.ensureCurrentUser` creates or refreshes the `users` row from the verified identity. **No client-supplied role is ever read.**
3. Every function begins with `requireUser` / `requireAdmin` (`convex/lib/auth.ts`), then checks ownership against the loaded document. UI hiding is cosmetic.

**Role model (least privilege):**

| Action | Owner / lender | Borrower | Other user | Admin |
|---|---|---|---|---|
| Create / edit own listing | yes | – | – | no (cannot edit others' listings) |
| Remove listing | own | – | no | **any** |
| Approve / decline request | own tool | – | no | **no** |
| Confirm pickup / mark returned | own loan | – | no | **no** |
| Cancel request | – | own pending | no | no |
| View a loan / request | involved | involved | no | **view all loans** |
| Mark trusted lender | no | no | no | yes |
| Audit log, automation status | no | no | no | yes |

*Why admin cannot approve or return loans:* the product spec grants admins three powers (remove listings, view all loans, mark trusted lenders). Letting an admin act as lender would be an undocumented, unaudited-by-design capability that makes a compromised admin account far more damaging. Admins keep what moderation needs and nothing else.

*Why the allowlist is the source of truth:* admin is granted by `ADMIN_CLERK_USER_IDS` (a Convex environment variable), not by a database edit or an in-app screen, and `hasAdminRole` requires **both** the stored role and the allowlist to agree on every call. Removing an ID revokes access on the next request, even for a session that is already open. There is deliberately no "promote to admin" mutation to attack.

## 5. Request and loan lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending: borrower requests dates
  pending --> approved: lender approves (loan created: scheduled)
  pending --> declined: lender declines / overlapping approval
  pending --> cancelled: borrower cancels / listing removed
  state "loan" as L {
    scheduled --> active: lender confirms pickup or start date reached (hourly cron)
    active --> returned: lender marks returned
    scheduled --> returned
  }
  approved --> L
```

Rules enforced in `convex/requests.ts` and `convex/loans.ts`: no borrowing your own tool, no past start date, start within 365 days, range of at most 30 days, no overlap with a `scheduled`/`active` loan, no duplicate overlapping pending request, at most 10 pending requests per borrower. *Why the caps:* without them one account can block a tool for years or flood a lender with requests.

"Overdue" is **derived** (`status ∈ {scheduled, active}` and `endDate < today`), never stored, so it cannot go stale and needs no job to maintain it.

## 6. Automation design

### 6.1 Request notifications (Convex → n8n)

```mermaid
sequenceDiagram
  participant M as Convex mutation
  participant O as automationEvents (outbox)
  participant D as dispatchEvent action
  participant N as n8n webhook
  M->>O: insert event (same transaction as the business write)
  M->>D: scheduler.runAfter(0)
  D->>N: POST signed minimal payload (10s timeout, no redirects)
  N->>N: verify HMAC + freshness, dedupe by eventId, send
  N-->>D: 200 {status}
  N->>M: signed write-back (event status)
  Note over D,N: failure → retry with backoff (max 5), then "failed" (admin can retry)
```

**Why an outbox instead of calling n8n inside the mutation:** a mutation must be transactional and fast; an HTTP call is neither. Writing the event *in the same transaction* as the business change guarantees "request exists ⇔ notification is owed". If n8n is down the request still succeeds, and a 5-minute cron plus exponential backoff delivers it later. Delivery is therefore **at-least-once**, and idempotency is handled at both ends (below).

**Data minimisation:** the payload contains `eventId, eventType, requestId, loanId, recipientEmail, toolName, requestStatus, startDate, endDate, eventTimestamp`. It does *not* contain user IDs, names, tool IDs, descriptions or the other party's identity. A test asserts the exact key set, so adding a field is a conscious, reviewed change.

### 6.2 Overdue reminders (n8n → Convex → n8n → Convex)

1. n8n cron `0 8 * * *` (UTC) calls `POST /integrations/n8n/overdue-loans` (signed) with a cursor.
2. Convex returns only loans that are *eligible now* (overdue, under the reminder cap, outside the interval, no successful reminder for today) with a **precomputed idempotency key** `overdue:{loanId}:{YYYY-MM-DD}`.
3. n8n sends each reminder and writes the outcome back. Convex rejects any key that is not exactly `{type}:{loanId}:{date}` and stores one row per key.
4. n8n follows `nextCursor` until exhausted, bounded by `OVERDUE_MAX_PAGES`, and fails loudly on a stuck cursor or hitting the bound.

*Why Convex owns eligibility:* the policy (interval, max reminders) lives next to the data and is unit-tested; the workflow stays a thin transport and can be replaced without changing behaviour.

### 6.3 Idempotency and failure handling (summary)

| Failure | Handling |
|---|---|
| n8n unreachable, 5xx, or a 2xx without an explicit `delivered`/`mock_logged` status | Convex retries with backoff, max 5, then `failed`; admin retry resets the counter |
| Email provider fails | n8n retries 3 times, answers **502** so Convex retries, then fails the run so the error workflow reports it |
| Same event delivered twice | n8n remembers event IDs for 24 h; email provider is called with `Idempotency-Key`; Convex ignores a write-back for an already-final event |
| Reminder write-back retried | `idempotencyKey` is unique; second call returns `duplicate: true` |
| Write-back fails after email sent | Workflow throws (`Assert write-backs`) so the failure is visible; Convex never saw the reminder, so the next run may re-send. This is the unavoidable at-least-once window and is documented rather than hidden |
| Reminder delivery fails | Recorded `failed` with a short summary, written to the audit log, and retried on the next daily run |
| Any workflow crashes | n8n Error Workflow posts a sanitised summary to Convex, which stores it in the audit log (visible in **Admin → Audit log**) |
| Webhook secret missing | Event marked `skipped` (not failed) so local development without n8n still works; the loan activity view says so |

### 6.4 Visibility

Each loan shows its recent automation activity (e.g. "Borrower reminder sent") from `automation.listForLoan`, which merges outbox events and reminder records. A user sees only events for loans they are part of.

## 7. Scheduled jobs

| Job | Where | Cadence | Purpose |
|---|---|---|---|
| Retry outbox | Convex cron | 5 min | Re-dispatch `pending`/`retrying` events |
| Activate due loans | Convex cron | hourly | `scheduled → active` once the start date arrives |
| Purge expired data | Convex cron | daily 03:15 UTC | Retention (§9) |
| Overdue sweep | n8n schedule | daily 08:00 UTC | Reminders |

## 8. Known limitations (stated, not hidden)

- **UTC calendar days.** "Today" is the UTC date. Correct per-neighbourhood time zones would need a stored zone per listing.
- **Overdue scan loads all overdue loans** to build a stable cursor. Fine for a neighbourhood; at scale, paginate on `(endDate, _id)` with an index range instead.
- **Public queries cannot be rate-limited inside Convex** (no caller identity). They return only name and category and are paginated; put a CDN/WAF rate limit in front in production.
- **At-least-once delivery** means a rare duplicate email is possible in the write-back-failure window described in §6.3.
- **Not exercised live:** real Clerk sign-in, Convex Cloud, and a real email provider. Logic, authorization, HMAC compatibility, idempotency and workflow wiring are covered by the test suite, and the n8n side was additionally run on a real n8n 1.82.3 against a stand-in Convex server (see README → Tests). The remaining live path needs your credentials.

## 9. Data lifecycle

| Data | Kept | Why |
|---|---|---|
| Users, tools, requests, loans, reminder records | While the account/loan exists | Business records |
| `webhookReceipts` | 7 days | Replay window is 5 minutes; a week is ample |
| `rateLimits` | 1 day after window end | Counters have no value afterwards |
| `automationEvents` (final states) | 90 days | Enough to debug delivery; removes recipient linkage |
| `auditLogs` | 365 days | Accountability; holds IDs only so it can outlive the data it describes |
| n8n execution data | Failures 7 days, successes not stored | Executions contain recipient emails |

## 10. Mapping to a production AWS stack

The design carries over to AWS directly; only the hosting changes:

| Here | On AWS |
|---|---|
| Next.js | Amplify Hosting, or ECS/Fargate behind CloudFront |
| Convex | Aurora/DynamoDB + Lambda/API Gateway (or keep Convex) |
| Clerk | Cognito with the same JWT-verification pattern |
| Outbox + Convex cron | DynamoDB/RDS outbox + EventBridge Scheduler + SQS (with DLQ) |
| n8n self-host | ECS/Fargate behind an ALB, secrets in Secrets Manager |
| Env-var secrets | Secrets Manager / SSM Parameter Store, rotated |
| Audit log | CloudTrail for infrastructure + the application `auditLogs` table |
| Logs / errors | CloudWatch + Datadog/Sentry (structured logs carry IDs, never PII) |

## 11. What I would change before running this in production

1. **Environments:** separate dev / staging / prod Convex deployments, Clerk instances and n8n with distinct secrets.
2. **Edge:** real domain + HTTPS, WAF with rate limits on public routes, and the CSP switched from report-only to enforce (`CSP_MODE=enforce`) after a staging soak.
3. **n8n:** run behind SSO or VPN, queue mode with Postgres, secrets moved to an external secret store, and the editor never exposed publicly. The Code nodes read secrets from environment variables (needed for HMAC); a vault-backed env injection is the production equivalent.
4. **Secret rotation:** support two valid signing secrets at once (current + previous) so rotation needs no downtime.
5. **Observability:** ship Convex logs to Datadog, Sentry in the Next.js app, alerts on `failed` outbox events, n8n error rate, and "no reminder run in 26 h".
6. **Email:** a real provider with SPF/DKIM/DMARC, bounce and complaint handling, unsubscribe for reminder mail.
7. **Time zones:** per-user zone for display and an explicit due-time policy.
8. **Scale:** index-range pagination for the overdue scan; a per-recipient notification digest if volume grows.
9. **Backups and DR:** Convex snapshot exports on a schedule and a rehearsed restore.
10. **Compliance posture** (if this pattern is reused in healthcare): field-level encryption for sensitive attributes, break-glass access with approval, immutable audit storage, data-subject export/erasure endpoints, and a vendor/BAA review for Clerk, Convex, n8n and the email provider.
11. **CI/CD:** already runs typecheck, lint, tests, build and a dependency audit; add preview deployments, secret scanning, and an end-to-end suite against staging.
