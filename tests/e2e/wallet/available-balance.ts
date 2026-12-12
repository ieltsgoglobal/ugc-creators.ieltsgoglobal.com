import type { Page } from "@playwright/test";

export function availableBalance(page: Page, amount: string) {
  return page.getByRole("main").locator("section:visible")
    .filter({ has: page.getByRole("heading", { name: "Available cash balance", exact: true }) })
    .getByText(amount, { exact: true });
}
