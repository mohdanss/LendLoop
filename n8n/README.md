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
5. In each workflow, set the error workflow to **LendLoop Error Handler**.
6. Activate the workflows.
7. Copy the production webhook URL into Convex as `N8N_REQUEST_WEBHOOK_URL`.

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

## Failure handling

Transient HTTP failures retry with bounded attempts. Permanent failures stay visible in n8n execution history and can be written back to Convex. The error workflow strips secrets and personal details before recording a short summary.
