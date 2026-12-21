# LendLoop n8n workflows

These workflows handle notifications and overdue reminders. Convex remains the source of truth.

## Import

1. Copy `.env.n8n.example` to `.env.n8n` and fill in secrets.
2. Start n8n with `docker compose up -d`.
3. Open http://localhost:5678 and create the owner account.
4. Import the workflows from the n8n editor, or from the container:

```bash
docker compose exec n8n n8n import:workflow --separate --input=/workflows
```

The files are:
   - `n8n/workflows/error-handler.json`
   - `n8n/workflows/request-notifications.json`
   - `n8n/workflows/overdue-reminders.json`
5. In **LendLoop Request Notifications** and **LendLoop Overdue Reminders**, open *Settings → Error workflow* and choose **LendLoop Error Handler**. (The export cannot carry this link because n8n assigns workflow IDs on import.) Failures then appear in Convex under **Admin → Audit log**.
6. Activate **LendLoop Request Notifications** and **LendLoop Overdue Reminders**. Leave **LendLoop Error Handler** inactive: n8n runs it automatically when a linked workflow fails, and refuses to activate a workflow that has only an error trigger.
7. Copy the production webhook URL into Convex as `N8N_REQUEST_WEBHOOK_URL` (HTTPS, except `localhost`).
8. Smoke test: create a borrow request in the app. Within seconds the lender's loan/request activity shows *Request notification sent* (or *logged locally* with the mock adapter).

## Credentials and environment

n8n reads secrets from environment variables, not from the workflow JSON:

- `N8N_WEBHOOK_SIGNING_SECRET` verifies Convex → n8n requests.
- `N8N_WRITEBACK_SECRET` signs n8n → Convex requests.
- `CONVEX_SITE_URL` is the Convex HTTP actions origin, usually `https://<deployment>.convex.site`.
- `NOTIFICATION_PROVIDER=log` uses the labeled mock adapter.
- Set `NOTIFICATION_PROVIDER=resend`, `RESEND_API_KEY`, and `NOTIFICATION_FROM_EMAIL` to send real email.
- `OVERDUE_MAX_PAGES` bounds the overdue reminder page loop (default 40).

`N8N_BLOCK_ENV_ACCESS_IN_NODE` must stay `false` so Code nodes can read these values. `NODE_FUNCTION_ALLOW_BUILTIN=crypto` must stay set so Code nodes can create HMAC signatures.

## Signature format

Both directions use HMAC-SHA256 over:

```text
{timestamp}.{eventId}.{rawBody}
```

Headers:

- `x-lendloop-timestamp` Unix seconds
- `x-lendloop-event-id` unique identifier
- `x-lendloop-signature` `v1=<hex>`

Requests older than 5 minutes are rejected. Verification uses the exact raw body.

## Notification adapter

If Resend is not configured, the workflow logs a clearly marked mock notification and writes `mock_logged` back to Convex. The app shows that email was not sent.

## Reminder policy

Convex decides which loans are eligible. Defaults:

- A loan is overdue when it is `scheduled` or `active` and `endDate` is before the current UTC date.
- Returned loans are excluded.
- At most one reminder per loan per UTC day (`overdue:{loanId}:{date}`).
- Further reminders wait `REMINDER_INTERVAL_DAYS` (default 3).
- A loan receives at most `MAX_REMINDERS_PER_LOAN` reminders (default 4).

The overdue workflow requests pages of 25 loans and follows `nextCursor` until it is exhausted. An empty eligible page still continues when more overdue loans remain. The loop stops after `OVERDUE_MAX_PAGES` or if a cursor does not advance, writes that failure to Convex, and then fails the execution so it stays visible.

## Reliability and failure handling

- **Webhook responses:** `200` with `{status}` on success, `401` for a bad, stale or tampered signature (no body echoed), `502` if sending fails after 3 attempts. The run then also fails so the error workflow reports it. Convex only records a delivery when the response carries an explicit `delivered` or `mock_logged` status; anything else is retried with backoff.
- **Duplicates:** the send step keeps a 24-hour set of processed event IDs (workflow static data) and passes the event ID to the email provider as an `Idempotency-Key`. Replays and Convex retries cannot send a second email.
- **Write-backs** use deterministic event IDs and Convex ignores a write-back for an already-final event.
- **Overdue run:** every HTTP call retries 3 times with a 15 s timeout. After the reminder write-backs, an *Assert write-backs* node throws if any failed, so a reminder that was sent but not recorded is never silent. A stuck cursor or hitting `OVERDUE_MAX_PAGES` is reported to Convex and fails the run.
- **Error workflow:** posts a sanitised, 180-character summary to Convex, which stores it in the audit log. No secrets, addresses or payloads are included.
- **Privacy:** `docker-compose.yml` stores no successful executions and prunes failed ones after 7 days, because execution data contains recipient addresses.

## Security notes

- The editor is published on `127.0.0.1` only. In production put it behind SSO/VPN.
- Code nodes read secrets from environment variables (`N8N_BLOCK_ENV_ACCESS_IN_NODE=false` is required for HMAC signing). Anyone who can edit workflows can therefore read them; restrict editor access accordingly. See [SECURITY.md §5.5](../SECURITY.md).
