# LendLoop

**Borrow what you need. Lend what you don't.**

A neighbourhood tool-lending board. Neighbours list tools, request them for a date range, approve or decline, track loans to return, and get automated notifications and overdue reminders through n8n.

Built with **Next.js (App Router)**, **Clerk** (auth), **Convex** (data, rules, scheduled jobs), **n8n** (automation) and TypeScript.

| Read this | For |
|---|---|
| This README | What it does, how to run it, how to test it |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Design, data model, workflows, **why** each choice, limitations, production plan |
| [SECURITY.md](SECURITY.md) | Threat model, every security control and its reasoning, residual risks |
| [n8n/README.md](n8n/README.md) | Importing and operating the workflows |

---

## Screenshots

Public pages, captured from the running app. Signed-in screens (dashboard, requests, admin) need a Clerk session, so they are not shown here.

| Landing | Browse tools |
|---|---|
| ![Landing page](https://github.com/mohdanss/LendLoop/blob/staging/docs/screenshots/landing.png?raw=true) | ![Browse tools](https://github.com/mohdanss/LendLoop/blob/staging/docs/screenshots/browse.png?raw=true) |

![Sign in](https://github.com/mohdanss/LendLoop/blob/staging/docs/screenshots/sign-in.png?raw=true)

## What it does

**Public (no sign-in):** tagline, a read-only list of available tools showing **name and category only**, and a *Sign in to lend or borrow* button (Clerk).

**Signed-in users**
- List a tool (name, category, condition, short description); edit or remove their own listings.
- Browse all tools with availability status, filter by category, search.
- Request a tool for a date range; cancel a pending request.
- Lenders approve or decline incoming requests, confirm pickup, and mark loans returned.
- Dashboard views: **My listings**, **My requests**, **Incoming requests**, **Loans**.
- Each loan shows recent automation activity ("Borrower reminder sent").

**Admins** (granted by allowlist, see below): remove any listing, view all loans, mark a **Trusted Lender**, read the audit log and automation status. Admins deliberately **cannot** approve loans or edit other people's listings.

**Automation (n8n)**
1. **Request notifications** – when a request is created, approved, declined or cancelled, or a loan is returned, Convex sends a signed webhook; n8n notifies the right person (email via Resend, or a clearly-labelled logged mock).
2. **Overdue reminders** – n8n runs daily, fetches eligible overdue loans from a signed Convex endpoint, reminds each borrower and writes the result back idempotently.
3. **Error handler** – any failed run is reported to Convex and appears in **Admin → Audit log**.

---

## How it works

```mermaid
flowchart LR
  Browser[Next.js UI] -->|Clerk JWT| Convex[(Convex)]
  Convex -->|HMAC-signed outbox event| N8N[n8n]
  N8N -->|HMAC-signed write-back / overdue fetch| Convex
  N8N --> Mail[Email or labelled mock]
```

- **All rules live in Convex functions**, not the UI: authentication, ownership, roles, date validation, overlap checks and abuse limits. The UI only hides what you cannot do.
- **Notifications use an outbox.** A request and its "notify" event are written in one transaction; delivery is retried with backoff, so a request never fails because n8n is down.
- **Both directions are signed** (HMAC-SHA256 over timestamp + event ID + raw body, 5-minute window) with a separate secret per direction, and every write-back is idempotent.

Full detail and reasoning: [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Running it locally

### Prerequisites
Node 20+ (CI uses 22), npm, Docker (for n8n), and free accounts for **Clerk** and **Convex**. An email provider is optional.

### 1. Install
```bash
npm install
cp .env.example .env.local
cp .env.n8n.example .env.n8n
```

### 2. Clerk
1. Create a Clerk application; copy the publishable and secret keys into `.env.local`.
2. In Clerk, activate the **Convex** integration and copy the *Frontend API URL* (your JWT issuer). Make sure the token includes the `email` and `name` claims (Clerk → JWT templates → `convex`); without `email`, a user has no address for notifications.

### 3. Convex
```bash
npx convex dev        # creates/links a dev deployment, writes CONVEX_DEPLOYMENT and URLs to .env.local
```
In another terminal, set the deployment's environment variables (generate secrets with `openssl rand -hex 32`):
```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-app>.clerk.accounts.dev
npx convex env set ADMIN_CLERK_USER_IDS user_xxx          # your Clerk user ID
npx convex env set N8N_WEBHOOK_SIGNING_SECRET <random-1>
npx convex env set N8N_WRITEBACK_SECRET <random-2>
npx convex env set N8N_REQUEST_WEBHOOK_URL https://<tunnel-or-host>/webhook/lendloop-request-notifications
```
`convex dev` regenerates `convex/_generated/`. Optional demo data: `npx convex run seed:reviewData` (only runs on an empty database; demo only, never run it in production).

### 4. n8n
Fill `.env.n8n` with the **same** two secrets, `CONVEX_SITE_URL` (`https://<deployment>.convex.site`) and a random `N8N_ENCRYPTION_KEY`, then:
```bash
docker compose up -d
```
Import the three workflows, set **LendLoop Error Handler** as the error workflow on the other two, and activate the notifications and overdue workflows (not the error handler). Step-by-step: [n8n/README.md](n8n/README.md).

> Convex Cloud cannot call `localhost`. For local testing expose n8n through a tunnel (ngrok, cloudflared) and use that HTTPS URL in `N8N_REQUEST_WEBHOOK_URL`, plus set n8n's `WEBHOOK_URL` to the same host. If the URL is unset, notification events are marked **skipped** (not failed) and the app keeps working.

### 5. Start the app
```bash
npm run dev          # http://localhost:3000
```
Use `http://localhost` (a secure context) rather than a LAN IP; Clerk's session cookies need `crypto.subtle`. If another app already holds port 3000 on `localhost`, run `PORT=3100 npm run dev` and open `http://localhost:3100`. To load dev assets from another host (e.g. a LAN IP), set `ALLOWED_DEV_ORIGINS` in `.env.local`.

### Becoming admin
Add your Clerk user ID to `ADMIN_CLERK_USER_IDS` and sign in. Roles can't be set from the client or edited in-app. Removing an ID revokes admin immediately.

---

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Next.js (public) | Clerk browser SDK |
| `CLERK_SECRET_KEY` | Next.js (server) | Clerk server SDK |
| `NEXT_PUBLIC_CONVEX_URL` / `NEXT_PUBLIC_CONVEX_SITE_URL` | Next.js (public) | Convex client and HTTP origin |
| `NEXT_PUBLIC_SITE_URL` | Next.js (public) | Canonical origin for metadata/sitemap (defaults to `http://localhost:3000`) |
| `CSP_MODE` | Next.js | `report-only` (default) or `enforce` |
| `CONVEX_DEPLOYMENT` | Convex CLI | Written by `convex dev` |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Verifies Clerk JWTs |
| `ADMIN_CLERK_USER_IDS` | Convex | Comma-separated admin Clerk IDs |
| `N8N_REQUEST_WEBHOOK_URL` | Convex | n8n webhook (HTTPS required, except loopback) |
| `N8N_WEBHOOK_SIGNING_SECRET` | Convex **and** n8n | Signs Convex → n8n |
| `N8N_WRITEBACK_SECRET` | Convex **and** n8n | Signs n8n → Convex |
| `REMINDER_INTERVAL_DAYS` / `MAX_REMINDERS_PER_LOAN` | Convex | Reminder policy (defaults 3 / 4) |
| `N8N_ENCRYPTION_KEY` | n8n | Encrypts n8n's stored credentials |
| `CONVEX_SITE_URL` | n8n | Convex HTTP origin for write-backs |
| `NOTIFICATION_PROVIDER` | n8n | `log` (mock) or `resend` |
| `RESEND_API_KEY`, `NOTIFICATION_FROM_EMAIL` | n8n | Real email, optional |
| `OVERDUE_MAX_PAGES` | n8n | Upper bound for the overdue paging loop (default 40) |

Secrets live only in environment files and deployment settings. `.env*` is git-ignored except the `*.example` templates, and workflow JSON contains no secret values.

---

## Rules at a glance

- Loans are `YYYY-MM-DD` UTC calendar ranges, at most **30 days**, starting today or later, within **365 days**.
- You can't borrow your own tool, request overlapping dates, or hold more than **10 pending requests**.
- Pending requests don't reserve a tool; **approval** does (creates a `scheduled` loan and declines overlapping pending requests). Pickup (or the start date) makes it `active`; the lender marks it `returned`. **Overdue** is derived from the end date.
- Limits: 50 active listings per user; 30 listing writes/h; 20 requests/h. Reminders: one per loan per day, spaced `REMINDER_INTERVAL_DAYS`, capped at `MAX_REMINDERS_PER_LOAN`.

---

## Project commands

```bash
npm run dev         # Next.js dev server
npm run typecheck   # next typegen + tsc for the app and for convex/
npm run lint
npm test            # vitest: unit, Convex backend, workflow code
npm run build       # production build
npm run test:e2e    # Playwright smoke test of the public page (needs `npx playwright install` and `npm run build` first)
```

CI (`.github/workflows/ci.yml`) runs typecheck, lint, tests, build and a dependency audit.

## Tests

`npm test` needs no Clerk, Convex Cloud, n8n or email account. It covers:

- **Authorization:** unauthenticated access, owner-only edits, borrower/lender/outsider visibility, admin least privilege, admin revocation, self-promotion attempts.
- **Business rules:** overlap, own-tool, date limits, caps, rate limits, lifecycle transitions, public-data minimisation.
- **Integration security:** HMAC accept/reject (unsigned, stale, tampered, oversized, missing secret), payload validation, derived idempotency keys, minimal outbound payload, HTTPS-only and no-redirect dispatch.
- **Reliability:** idempotent write-backs, overdue pagination, retention, audit entries, workflow failure reporting.
- **n8n workflows:** the exported Code nodes are executed in the tests: they must accept what Convex signs, reject forgeries, send each event once, fail loudly on lost write-backs, and contain no secrets.

**Also verified by hand on a real n8n 1.82.3 container** (against a stand-in Convex server that verifies signatures independently): workflow import, webhook accept/reject (valid, replayed, wrong secret, tampered, stale), duplicate suppression, the scheduled overdue run with two-page cursor paging and per-loan write-backs, write-back retries, the 502 path when sending fails, and the error workflow reporting to Convex. That harness is not part of the repository.

Not covered: live Clerk sign-in, a run against Convex Cloud itself, and real email delivery. These need your credentials; the Playwright smoke test covers only the public page.

---

## Security decisions (summary)

Server-side authorization on every function · roles from a deployment allowlist, re-checked per call · least-privilege admin · public data limited to name + category · signed, size-limited, validated, idempotent integration calls · HTTPS-only, redirect-free outbound webhooks · derived idempotency keys · per-user rate limits and caps · append-only ID-only audit log · security headers and CSP (report-only until verified) · data-retention job · n8n bound to loopback with no stored success payloads. Each is justified in [SECURITY.md](SECURITY.md).

## What I would change to run this in production

Separate staging/prod environments and secrets; real domain, HTTPS and WAF rate limits; enforce the CSP; run n8n behind SSO/VPN on a queue-mode deployment with an external secret store; dual-secret rotation; Datadog/Sentry and alerts on failed outbox events and missed reminder runs; a real email provider with SPF/DKIM/DMARC and bounce handling; per-user time zones; index-range pagination for the overdue scan; backups with a rehearsed restore; and, for any regulated data, field-level encryption, break-glass access, immutable audit storage and vendor reviews. Details in [ARCHITECTURE.md §11](ARCHITECTURE.md#11-what-i-would-change-before-running-this-in-production).
