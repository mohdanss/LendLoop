# LendLoop security

Each control is listed with the **threat it addresses** and the **reasoning behind the choice**. Architecture context is in [ARCHITECTURE.md](ARCHITECTURE.md). Tests that prove each control are named at the end of every section.

## 1. Threat model in one page

| Asset | Who might attack it | Main risks |
|---|---|---|
| Account identity and email addresses | Other users, outsiders | Enumeration, over-broad queries, leaking via webhooks/logs |
| Listing and loan integrity | Malicious/curious neighbours | Editing or approving others' items, double-booking, listing spam |
| Admin powers | Compromised admin, privilege escalation | Self-promotion, over-broad admin rights |
| Automation channel (Convex ⇄ n8n) | Anyone who can reach a URL | Forged events, replays, tampering, SSRF/redirect leaks |
| Availability | Scripts, bots | Request floods, unbounded data growth |

Out of scope for this project: physical security, the security of Clerk/Convex/n8n/email providers themselves (we rely on their attestations), and device compromise.

## 2. Authentication

- **Clerk** handles credentials, sessions and MFA options. *Why:* no password storage, reset or session code in this codebase to get wrong.
- Convex accepts only JWTs from the configured Clerk issuer (`convex/auth.config.ts`). With no issuer configured, **no provider is registered and every authenticated call fails closed**.
- `proxy.ts` calls `auth.protect()` on `/dashboard` and `/admin`, but that is a convenience redirect. **The real boundary is Convex**; middleware being bypassed or misconfigured exposes no data.

## 3. Authorization (enforced in Convex, not the UI)

- Every query and mutation derives identity from `ctx.auth`, never from an argument. There is no `userId` parameter anywhere that could be spoofed.
- Ownership is checked against the loaded document (`tool.ownerId`, `request.lenderId`, `loan.lenderId`, …) *inside* the function, after authentication. Failing checks throw a `ConvexError` with a generic message.
- **Roles cannot be set by clients.** There is no mutation that writes `role`. Admin comes from the `ADMIN_CLERK_USER_IDS` allowlist and is re-checked on **every** admin call (`hasAdminRole`: stored role *and* allowlist). Removing an ID revokes access immediately, without waiting for the person to sign in again, and `ensureCurrentUser` demotes the stored role and writes an audit entry.
- **Admins have least privilege.** They can remove any listing, view all loans/requests, and grant/revoke "Trusted Lender", as specified. They **cannot** edit others' listings, approve/decline requests, confirm pickups, or mark returns. *Why:* a compromised admin account then cannot silently reroute loans.
- Internal functions (`internalQuery/Mutation/Action`) are unreachable from clients. Every integration-only function is internal.
- Users see other people only as a display name and a trusted badge. Email addresses are never returned by any user-facing query; only an admin's user list includes them.

*Tests:* `least privilege for admins`, `revokes admin access…`, `blocks self-assigned admin access`, `prevents unrelated users from viewing requests or returning loans`, `prevents deleting another user's listing`.

## 4. Public surface and data minimisation

- The unauthenticated page can read exactly `{ _id, name, category }` of **active** listings (paginated). No owner, description, condition, availability, or dates. *Why:* the brief asks for "name and category only", and anything more lets a stranger profile who owns what and when they are away.
- Removed listings return `null` from public queries.
- Convex → n8n payload carries the minimum for one message (see ARCHITECTURE §6.1). User IDs, names, tool IDs, descriptions and the counter-party are excluded. The overdue endpoint returns the borrower's email because the reminder must be addressed to someone, and nothing else about them.
- The audit log stores identifiers and fixed strings only. A test asserts it contains no email or display name.
- The mock notification adapter logs subject and event type, **never the recipient address**.

*Tests:* `hides private owner data from public queries`, `sends a minimal signed payload…`, `records privileged and lifecycle actions with ids only`.

## 5. Integration security (Convex ⇄ n8n)

### 5.1 Request signing

Both directions use HMAC-SHA256 over `"{timestamp}.{eventId}.{rawBody}"`, sent as `x-lendloop-timestamp`, `x-lendloop-event-id`, `x-lendloop-signature: v1=<hex>`.

| Choice | Reason |
|---|---|
| Sign the **raw bytes**, not parsed JSON | Re-serialisation changes bytes; signing the raw body means any tamper breaks the signature |
| Include timestamp and event ID in the signed string | Prevents re-using a signature with a different ID or time |
| 5-minute freshness window | Bounds replay of a captured request |
| Constant-time comparison | Avoids leaking the signature through timing |
| `v1=` prefix | Allows a future algorithm change without a flag day |
| **Two different secrets**, one per direction | Compromise of one direction (e.g. the n8n write-back secret) cannot forge events in the other |
| Fail closed | A missing secret returns `503`; it never accepts unsigned traffic |

### 5.2 Inbound hardening (`convex/http.ts`)

- Body size capped at 16 KB (declared and actual) before any parsing; `413` otherwise.
- JSON parsed only after the signature verifies, so unauthenticated callers never reach the parser.
- Every field is type-checked, length-limited and enum-checked; bad input returns `400`, not a server error.
- Reminder **idempotency keys are derived, not trusted**: the key must equal `{reminderType}:{loanId}:{scheduledDate}`. A caller cannot invent a key that collides with, or suppresses, another loan's reminder. The loan ID must normalise to a real `loans` document.
- Error text stored from n8n is truncated to 200 characters.
- Responses are `cache-control: no-store`.

### 5.3 Outbound hardening (`automation.dispatchEvent`)

- **HTTPS required** for the webhook URL (loopback `http` allowed for local development only). A mistaken `http://` URL would otherwise send recipient emails and a valid signature in cleartext.
- `redirect: "manual"`: a redirect would replay the signed body to a host nobody configured.
- 10-second timeout so a hung n8n cannot pin an action.

### 5.4 Replay and duplicate delivery

- Signature freshness limits the replay window to 5 minutes.
- `webhookReceipts` records each inbound event ID; duplicates are detectable and logged.
- n8n keeps a 24-hour set of processed event IDs and calls the email provider with `Idempotency-Key = eventId`, so a replay cannot send a second email.
- All Convex write-backs are idempotent by construction (final states are not overwritten; reminder keys are unique).

### 5.5 Secrets

- Secrets exist only in environment variables (Convex deployment env, `.env.n8n`, hosting env). `.env*` is git-ignored except the two `*.example` files with placeholders.
- Exported workflow JSON contains no secret values; a test scans for common key formats and literal Convex/Clerk hostnames.
- Only `NEXT_PUBLIC_*` values (publishable Clerk key, Convex URLs) reach the browser; they are designed to be public.
- **Known trade-off:** n8n Code nodes need `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` to read the HMAC secrets, which means anyone able to edit workflows can read all env vars. Mitigations: the n8n editor is bound to loopback and must sit behind SSO/VPN in production, and its owner account is the only editor. A vault-backed injection is the production recommendation.

*Tests:* `rejects unsigned, stale, tampered and oversized calls`, `fails closed when the write-back secret is not configured`, `validates reminder write-backs and keeps them idempotent`, `refuses to send over plain HTTP…`, plus the workflow tests (`accepts a payload signed the way Convex signs it`, `rejects wrong secret, tampered body and stale timestamps`, `sends each event at most once…`, `contains no secrets or hard-coded hosts`).

## 6. Abuse resistance

| Control | Limit | Reason |
|---|---|---|
| Borrow requests per user | 20 / hour and 10 pending | Stops request floods against one lender |
| Listing writes per user | 30 / hour | Stops listing spam |
| Active listings per user | 50 | Bounds data and browse noise |
| Loan length / horizon | ≤ 30 days, ≤ 365 days ahead | Prevents blocking a tool indefinitely |
| Manual outbox retries | 10 / hour | Retry button cannot be used to spam a recipient |
| Overdue reminders | interval + max per loan + one per loan per day | Reminders cannot become harassment |
| Text lengths | name 80, description 500 | Bounds storage and rendering |

The limiter is a fixed-window counter stored in Convex. Because mutations are serializable the check-then-increment cannot be raced past the limit. React escapes all rendered text; no `dangerouslySetInnerHTML` is used.

*Tests:* `rate limits listing writes…`, `rate limits borrow requests per user`, `caps loan length and booking horizon`, `limits how many active listings…`.

## 7. Auditability

`auditLogs` is append-only (no mutation updates or deletes entries except the retention job). It records: role changes, listing removal (and whether owner or admin did it), trusted-lender grants/revocations, request approve/decline, loan pickup/return, manual automation retries, reminder delivery failures, and n8n workflow failures. Each entry has actor type and ID, action, target type and ID, a short fixed detail and a timestamp. It is readable only by admins (**Admin → Audit log**).

*Why identifiers only:* it can then be retained for a year, longer than the personal data it refers to, without becoming a second copy of that data.

## 8. Transport and browser hardening

- Response headers (all routes): `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, microphone, geolocation, payment, USB disabled), `Cross-Origin-Opener-Policy: same-origin`. `X-Powered-By` is removed.
- **Content-Security-Policy** is generated by Clerk's middleware helper so Clerk's required sources are merged correctly, plus `connect-src` for the Convex HTTPS and WebSocket origins, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
  **It ships in report-only mode by default** (`CSP_MODE=report-only`). *Why:* an enforced CSP that has not been exercised against a real Clerk + Convex deployment can break sign-in; report-only gives the data to tighten it safely. Set `CSP_MODE=enforce` after a staging soak. This is the one control that is intentionally not yet blocking.
- n8n's editor port is bound to `127.0.0.1` in `docker-compose.yml`.

## 9. Data retention and privacy

See ARCHITECTURE §9 for the full table. A daily job deletes expired receipts, counters, delivery records and audit entries in bounded batches. n8n is configured to **not store successful executions** and to prune failures after 7 days, because executions contain recipient addresses. The privacy page describes what is stored and for how long.

*Test:* `purges expired operational data and keeps business records`.

## 10. Supply chain and delivery

- Lockfile committed; CI runs `npm ci`, typecheck, lint, tests, a production build, and `npm audit --omit=dev --audit-level=high` on every push and pull request.
- n8n image is pinned to a specific version, not `latest`.
- No secrets in CI; the workflow has read-only repository permissions.

## 11. Residual risks and next steps

| Risk | Status |
|---|---|
| Public queries are not rate-limited by the app | Needs edge/WAF limits in production |
| CSP not yet enforcing | Switch after staging verification |
| Workflow editors can read n8n env vars | Restrict editor access; adopt a secret store |
| Secret rotation needs a brief overlap | Add dual-secret verification |
| Duplicate email possible if a write-back fails after sending | Inherent to at-least-once delivery; visible, not silent |
| Overdue endpoint returns borrower emails to anyone holding a fresh signed request | Requires the secret; TLS prevents capture; short validity window |
| No MFA enforcement for admins | Enforce in Clerk for allowlisted users |

## 12. Note for the application email (security / privacy consideration)

> In a clinician-facing product the same pattern I used in LendLoop would apply to protected data: **authorise on the server, minimise what leaves the system, and make every privileged action auditable.** In LendLoop the admin role is granted from a deployment allowlist and re-verified on every call, admins cannot perform lender actions, outbound automation payloads contain only the fields one message needs (no identifiers, no free text), and the audit log stores IDs only so it can be retained longer than the data it describes. In a healthcare setting I would add field-level encryption for clinical attributes, break-glass access that is reviewed after the fact, immutable audit storage (e.g. CloudTrail plus write-once logs), explicit retention and erasure workflows, and a BAA and sub-processor review for every vendor in the path, including the workflow engine.
