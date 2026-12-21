import { describe, expect, it } from "vitest";
import {
  formatRelativeTime,
  isIsoDate,
  isOverdueLoan,
  isValidBorrowRange,
  rangesOverlap,
  utcToday,
} from "../lib/domain/dates";

describe("date rules", () => {
  it("accepts real calendar dates and rejects impossible ones", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("12/20/2026")).toBe(false);
  });

  it("detects overlapping inclusive ranges", () => {
    expect(rangesOverlap("2026-04-01", "2026-04-03", "2026-04-03", "2026-04-05")).toBe(
      true,
    );
    expect(rangesOverlap("2026-04-01", "2026-04-02", "2026-04-03", "2026-04-05")).toBe(
      false,
    );
  });

  it("requires a valid ordered borrow range", () => {
    expect(isValidBorrowRange("2026-04-01", "2026-04-01")).toBe(true);
    expect(isValidBorrowRange("2026-04-03", "2026-04-01")).toBe(false);
  });

  it("marks open loans overdue after the UTC end date", () => {
    expect(isOverdueLoan("active", "2026-04-01", "2026-04-02")).toBe(true);
    expect(isOverdueLoan("returned", "2026-04-01", "2026-04-02")).toBe(false);
    expect(isOverdueLoan("scheduled", "2026-04-03", "2026-04-02")).toBe(false);
  });

  it("stores today as a UTC calendar date", () => {
    expect(utcToday(Date.parse("2026-12-20T23:30:00.000Z"))).toBe("2026-12-20");
  });

  it("formats relative time", () => {
    const now = Date.parse("2026-12-20T12:00:00.000Z");
    expect(formatRelativeTime(now - 10_000, now)).toBe("just now");
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe("5 minutes ago");
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe("3 hours ago");
    expect(formatRelativeTime(now - 2 * 86_400_000, now)).toBe("2 days ago");
    expect(formatRelativeTime(now - 60 * 86_400_000, now)).toMatch(/2026/);
  });
});
