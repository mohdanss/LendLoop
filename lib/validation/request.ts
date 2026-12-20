import { z } from "zod";
import { isIsoDate, isValidBorrowRange } from "../domain/dates";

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
  });

export type BorrowRequestInput = z.infer<typeof borrowRequestSchema>;
