import { expect, test } from "@playwright/test";

test("public landing and browse pages work without authentication", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Borrow what you need. Lend what you don't.",
    }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Browse tools" }).first().click();
  await expect(page.getByRole("heading", { name: "Browse tools" })).toBeVisible();
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "About LendLoop" })).toBeVisible();
});

test("dashboard asks for Clerk and Convex when credentials are missing", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Connect Clerk and Convex" }),
  ).toBeVisible();
});
