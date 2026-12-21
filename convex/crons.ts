import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "retry automation outbox",
  { minutes: 5 },
  internal.automation.retryPending,
  {},
);

crons.interval(
  "activate due loans",
  { hours: 1 },
  internal.loansInternal.activateDueLoans,
  {},
);

crons.daily(
  "purge expired operational data",
  { hourUTC: 3, minuteUTC: 15 },
  internal.retention.purgeExpired,
  {},
);

export default crons;
