import { expect, test } from "@playwright/test";

test("signed-out visitors are redirected from the wallet to sign-in", async ({ page }) => {
  await page.goto("/dashboard/wallet");
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole("heading", { name: "Creator sign-in" })).toBeVisible();
});
