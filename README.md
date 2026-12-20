# LendLoop

**Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool-sharing app. Neighbors list tools, request them for specific dates, approve or decline requests, track loans, and get automated notifications and overdue reminders.

## Product overview

The core journey is **Discover → Request → Approve → Borrow → Return**.

- Public visitors can browse tool names and categories without signing in.
- Signed-in neighbors can list tools, search and filter listings, and request dates.
- Lenders approve or decline incoming requests. Approval creates a **scheduled** loan. Pickup, or the start date, makes the loan **active**.
- Lenders mark tools returned. Overdue is derived from the loan end date.
- Administrators can inspect loans, remove listings, and mark trusted lenders.

## Architecture

```mermaid
flowchart LR
  Browser[Next.js App Router] -->|Clerk session| Clerk[Clerk]
  Browser -->|queries and mutations| Convex[Convex]
  Clerk -->|JWT| Convex
  Convex -->|HMAC signed outbox events| N8N[n8n]
  N8N -->|HMAC signed HTTP write-back| Convex
  N8N -->|email or labeled log adapter| Notify[Notification adapter]
```

- **Next.js** renders the public site, authenticated dashboard, and admin screens.
- **Clerk** handles sign-in, sign-up, sign-out, and session identity.
- **Convex** is the source of truth for users, tools, requests, loans, and automation records.
- **n8n** sends request notifications and daily overdue reminders.

Business writes and notification delivery are separate. A request can succeed even if n8n is down. Convex stores a durable outbox event and retries delivery.

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment files:

```bash
cp .env.example .env.local
cp .env.n8n.example .env.n8n
```

3. Configure Clerk:
   - Create a Clerk application.
   - Add the publishable and secret keys to `.env.local`.
   - Activate the Convex integration and copy the Frontend API URL.

4. Configure Convex:

```bash
npx convex dev
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
npx convex env set ADMIN_CLERK_USER_IDS user_your_clerk_id
npx convex env set N8N_WEBHOOK_SIGNING_SECRET replace_with_long_random_value
npx convex env set N8N_WRITEBACK_SECRET replace_with_another_long_random_value
npx convex env set N8N_REQUEST_WEBHOOK_URL https://your-reachable-n8n-host/webhook/lendloop-request-notifications
```

A Convex cloud action cannot reach n8n on `127.0.0.1`. Point `N8N_REQUEST_WEBHOOK_URL` at a host Convex can call, keep the same signing secrets in Convex and `.env.n8n`, set `CONVEX_SITE_URL` in `.env.n8n` to the real `https://<deployment>.convex.site` value, and activate the imported workflows.

After `npx convex dev`, let Convex regenerate `convex/_generated/` so the committed bootstrap types are replaced.

5. Start the Next.js app:

```bash
npm run dev
```

Start the app with `npm run dev` from this directory. Next.js listens on port 3000. On this machine Cursor occupies `127.0.0.1:3000` and `[::1]:3000`, so `http://127.0.0.1:3000` does not reach the app. The LAN address `http://192.168.18.68:3000` does return the public pages. Clerk session cookies call `crypto.subtle.digest`, which browsers expose only in a secure context. `http://localhost` is a secure context; a plain HTTP LAN address is not, so the console reports `Suffixed cookie failed due to Cannot read properties of undefined (reading 'digest')` and signed-in browsing stays locked on the LAN URL. Signed-in review needs `http://localhost` (or HTTPS). Next.js also refuses a second `next dev` in the same checkout while port 3000 is already serving this app. Set `NEXT_PUBLIC_SITE_URL` only when you have a real origin; local review falls back to `http://localhost:3000` unless `PORT` is set.

6. Start n8n:

```bash
docker compose up -d
```

7. Import the workflows from `n8n/workflows/` and follow `n8n/README.md`.

8. Run checks:

```bash
npm run typecheck
npm run lint
npm test
```

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Next.js public | Clerk browser SDK |
| `CLERK_SECRET_KEY` | Next.js server | Clerk server SDK |
| `NEXT_PUBLIC_CONVEX_URL` | Next.js public | Convex client |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Next.js public | Convex HTTP actions origin |
| `NEXT_PUBLIC_SITE_URL` | Next.js public | Canonical origin for metadata, Open Graph, robots, and sitemap. If unset, LendLoop uses `http://localhost:3000`, or `http://localhost:$PORT` when `PORT` is set |
| `CONVEX_DEPLOYMENT` | local Convex CLI | Dev deployment name |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Verify Clerk JWTs |
| `ADMIN_CLERK_USER_IDS` | Convex | Comma-separated Clerk user IDs that become admins |
| `N8N_REQUEST_WEBHOOK_URL` | Convex | n8n notification webhook. Cloud Convex cannot call `127.0.0.1`; use a URL Convex can reach |
| `N8N_WEBHOOK_SIGNING_SECRET` | Convex and n8n | Sign Convex → n8n events |
| `N8N_WRITEBACK_SECRET` | Convex and n8n | Sign n8n → Convex calls |
| `REMINDER_INTERVAL_DAYS` | Convex | Days between overdue reminders |
| `MAX_REMINDERS_PER_LOAN` | Convex | Cap on reminders per loan |
| `N8N_ENCRYPTION_KEY` | n8n | Encrypts n8n credentials at rest |
| `CONVEX_SITE_URL` | n8n | Convex HTTP actions origin for write-back |
| `NOTIFICATION_PROVIDER` | n8n | `log` or `resend` |
| `RESEND_API_KEY` | n8n | Optional email provider key |
| `NOTIFICATION_FROM_EMAIL` | n8n | From address for real email |
| `OVERDUE_MAX_PAGES` | n8n | Maximum overdue reminder pages per run (default 40) |

Public variables are safe for the browser. Secrets stay in server or n8n environment files. `.env.example` and `.env.n8n.example` contain placeholders only. If `N8N_REQUEST_WEBHOOK_URL` or `N8N_WEBHOOK_SIGNING_SECRET` is unset, Convex records the notification as **skipped**, not failed. The borrow request itself still succeeds. Activate the imported n8n workflows before expecting a production webhook to answer.

## Authentication and admin provisioning

Users cannot choose their own role. On first authenticated Convex call, `users.ensureCurrentUser` creates a `user` record from the Clerk identity. If the Clerk user ID is in `ADMIN_CLERK_USER_IDS`, the server assigns `admin`. Role values from the client are ignored.

## Security decisions

- Convex verifies Clerk authentication and resolves the current user from the server-side identity.
- Every sensitive mutation checks ownership or admin role on the server.
- Public tool queries return only `_id`, name, and category.
- Authenticated tool views omit owner email and other private fields.
- HMAC-SHA256 signatures cover the timestamp, event ID, and exact raw body.
- Signatures expire after 5 minutes. Repeated write-backs are deduplicated with event IDs and reminder idempotency keys.
- Delivery is at-least-once. Retries do not create a second logical reminder for the same loan and UTC day.
- Secrets are never stored in workflow JSON or `NEXT_PUBLIC` variables.

## Data model

- `users`: Clerk identity, display name, role, trusted-lender flag
- `tools`: owner, listing fields, `active` or `removed`
- `borrowRequests`: pending, approved, declined, cancelled
- `loans`: scheduled, active, returned, cancelled
- `automationEvents`: durable outbox and notification outcomes
- `reminderRecords`: overdue reminder attempts
- `webhookReceipts`: inbound n8n event IDs for replay protection

Availability is calculated from scheduled and active loans. Pending requests do not reserve a tool.

Dates are stored as `YYYY-MM-DD` UTC calendar dates. Timestamps are stored as Unix milliseconds.

Indexes cover ownership, category, listing status, borrower and lender requests, loan status, due dates, and automation lookup.

## Request and loan lifecycle

1. A borrower creates a `pending` request.
2. The lender declines it, or approves it.
3. Approval creates a `scheduled` loan. The request stays `approved`.
4. The lender can confirm pickup, which sets the loan to `active`. A Convex cron also activates scheduled loans on or after the start date.
5. The lender marks the loan `returned`.
6. If the end date has passed and the loan is still open, the UI shows `overdue`.

Users cannot request their own tools, overlapping approved dates, or invalid ranges.

## Automation

### Request notifications

Convex writes an outbox event, signs a minimal payload, and POSTs it to n8n. n8n verifies the HMAC, identifies the recipient, and sends email if Resend is configured. Otherwise it records a labeled mock notification. The result is written back to Convex.

### Overdue reminders

A daily n8n schedule calls a protected Convex endpoint, pages through eligible overdue loans with `cursor` and `nextCursor`, sends reminders, and writes outcomes back with idempotency keys. The loop is bounded by `OVERDUE_MAX_PAGES`. If that bound is hit or a cursor does not advance, the workflow records the failure and stops.

### Error handling

The error workflow records a short failure summary without secrets. Failed Convex outbox events can be retried from the admin screen.

## Testing

`npm test` covers date rules, HMAC verification, listing validation, Convex authorization, loan lifecycle, trusted lenders, reminder idempotency, and overdue reminder pagination.

These checks do **not** require Clerk, Convex Cloud, or email credentials. Live Clerk sign-in, live Convex subscriptions, n8n execution, and real email delivery need the credentials in `.env.example`.

## What I Would Change Before Taking LendLoop to Production

- Deploy Next.js, Convex, Clerk, and n8n on managed infrastructure with separate staging and production environments.
- Put the app and n8n behind a real domain and HTTPS.
- Rotate Clerk, Convex, HMAC, and email secrets on a schedule.
- Add monitoring and alerting for failed outbox events, n8n errors, and overdue reminder gaps.
- Enable Convex backups and a documented restore drill.
- Add rate limiting and abuse prevention on request creation and public browsing.
- Configure a production email provider, SPF/DKIM, and bounce handling.
- Define data retention for requests, loans, and notification logs.
- Publish real privacy and terms pages, not placeholders.
- Restrict operational access to Convex, Clerk, and n8n dashboards.
- Add CI for typecheck, lint, tests, and preview deployments.
- Run a security review of HMAC, admin provisioning, and public data exposure.
- Load-test overlapping approvals and reminder pagination.

This repository implements the product, authorization model, outbox, HMAC integration, and workflows. Live Clerk, Convex, n8n, and email still need credentials before those paths can be exercised end to end.
