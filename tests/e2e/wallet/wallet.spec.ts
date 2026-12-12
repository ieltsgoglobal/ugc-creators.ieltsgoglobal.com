import { expect } from "@playwright/test";
import { test } from "../fixtures/creator";

test("a signed-in creator sees their balance after a withdrawal hold", async ({ page, signInAsCreator }) => {
  await signInAsCreator({ walletEntries: [
    { kind: "CREDIT", amountPaise: 100_000 },
    { kind: "WITHDRAWAL_HOLD", amountPaise: -20_000 },
  ] });

  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/dashboard/wallet");
  await expect(page).toHaveURL(/\/dashboard\/wallet$/);
  await expect(page.getByRole("heading", { name: "Available cash balance" })).toBeVisible();
  await expect(page.getByText("₹800.00", { exact: true })).toBeVisible();
  expect(pageErrors).toEqual([]);
});
