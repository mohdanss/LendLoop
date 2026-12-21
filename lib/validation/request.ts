import { z } from "zod";
import { MAX_LOAN_DAYS } from "../domain/constants";
import { daysBetween, isIsoDate, isValidBorrowRange } from "../domain/dates";

export const borrowRequestSchema = z
  .object({
    startDate: z
      .string()
      .refine(isIsoDate, "Choose a valid start date."),
    endDate: z.string().refine(isIsoDate, "Choose a valid end date."),
  })
  .refine((value) => isValidBorrowRange(value.startDate, value.endDate), {
    message: "The start date must be on or before the end date.",
    path: ["endDate"],
  })
  .refine(
    (value) =>
      !isValidBorrowRange(value.startDate, value.endDate) ||
      daysBetween(value.startDate, value.endDate) + 1 <= MAX_LOAN_DAYS,
    {
      message: `Loans can last at most ${MAX_LOAN_DAYS} days.`,
      path: ["endDate"],
    },
  );

export type BorrowRequestInput = z.infer<typeof borrowRequestSchema>;
