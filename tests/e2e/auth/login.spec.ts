import { expect, test } from "@playwright/test";

test("signed-out visitors are redirected from the wallet to sign-in", async ({ page }) => {
  await page.goto("/dashboard/wallet");
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole("heading", { name: "Creator sign-in" })).toBeVisible();
});

test("an invalid session cannot open the wallet", async ({ baseURL, context, page }) => {
  await context.addCookies([{ name: "token", value: "invalid-session", url: new URL("/", baseURL).href, httpOnly: true }]);

  await page.goto("/dashboard/wallet");
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole("heading", { name: "Creator sign-in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Available cash balance" })).toBeHidden();
});
