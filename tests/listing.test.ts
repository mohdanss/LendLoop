import { describe, expect, it } from "vitest";
import { listingFieldErrors, listingSchema } from "../lib/validation/listing";

describe("listing validation", () => {
  it("accepts a complete listing", () => {
    const parsed = listingSchema.safeParse({
      name: "Cordless drill",
      category: "Power tools",
      condition: "Good",
      description: "18V drill with two batteries and a charger.",
    });
    expect(parsed.success).toBe(true);
  });

  it("returns field errors for short names and descriptions", () => {
    const errors = listingFieldErrors({
      name: "A",
      category: "Power tools",
      condition: "Good",
      description: "Too short",
    });
    expect(errors.name).toBeTruthy();
    expect(errors.description).toBeTruthy();
  });
});
