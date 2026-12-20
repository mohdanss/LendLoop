import { z } from "zod";
import {
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  TOOL_DESCRIPTION_MAX,
  TOOL_DESCRIPTION_MIN,
  TOOL_NAME_MAX,
} from "../domain/constants";

export const listingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a tool name with at least 2 characters.")
    .max(TOOL_NAME_MAX, `Keep the name under ${TOOL_NAME_MAX} characters.`),
  category: z.enum(TOOL_CATEGORIES, {
    error: "Choose a category.",
  }),
  condition: z.enum(TOOL_CONDITIONS, {
    error: "Choose a condition.",
  }),
  description: z
    .string()
    .trim()
    .min(
      TOOL_DESCRIPTION_MIN,
      `Describe the tool in at least ${TOOL_DESCRIPTION_MIN} characters.`,
    )
    .max(
      TOOL_DESCRIPTION_MAX,
      `Keep the description under ${TOOL_DESCRIPTION_MAX} characters.`,
    ),
});

export type ListingInput = z.infer<typeof listingSchema>;

export function listingFieldErrors(
  input: unknown,
): Partial<Record<keyof ListingInput, string>> {
  const parsed = listingSchema.safeParse(input);
  if (parsed.success) {
    return {};
  }
  const errors: Partial<Record<keyof ListingInput, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !(key in errors)) {
      errors[key as keyof ListingInput] = issue.message;
    }
  }
  return errors;
}
