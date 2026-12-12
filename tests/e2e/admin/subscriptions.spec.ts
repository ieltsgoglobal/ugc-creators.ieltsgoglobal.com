import { expect } from "@playwright/test";
import { test } from "../fixtures/creator";

const istDay = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Kolkata" });

test("admin profiles show only their creator's subscriptions grouped by IST day", async ({ createCreator, page }) => {
  const today = new Date(`${istDay.format(new Date())}T00:00:00+05:30`);
  const midnight = new Date(today.getTime() - 86_400_000);
  const beforeMidnight = new Date(midnight.getTime() - 60_000);
  const first = await createCreator({ subscriptionDates: [beforeMidnight, midnight] });
  const second = await createCreator({ subscriptionDates: [midnight] });

  const summary = page.locator("section").filter({ has: page.getByRole("heading", { name: "Subscriptions sold", exact: true }) });
  const chart = page.getByRole("list", { name: "Daily subscription counts" });
  const dayCount = (date: Date) => chart.getByRole("listitem")
    .filter({ has: page.locator(`time[datetime="${istDay.format(date)}"]`) })
    .locator("span").first();

  await page.goto(`/dashboard/admin/profile?id=${first.profileId}`);
  await expect(summary.getByText("2", { exact: true })).toBeVisible();
  await expect(dayCount(beforeMidnight)).toHaveText("1 subscriptions");
  await expect(dayCount(midnight)).toHaveText("1 subscriptions");

  await page.goto(`/dashboard/admin/profile?id=${second.profileId}`);
  await expect(summary.getByText("1", { exact: true })).toBeVisible();
  await expect(dayCount(beforeMidnight)).toHaveText("0 subscriptions");
  await expect(dayCount(midnight)).toHaveText("1 subscriptions");
});
