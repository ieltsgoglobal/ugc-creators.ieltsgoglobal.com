import { expect, type Page } from "@playwright/test";
import { test } from "../fixtures/creator";
import { availableBalance } from "./available-balance";

function withdrawalForm(page: Page) {
  return page.getByRole("main").locator("form:visible")
    .filter({ has: page.getByRole("button", { name: "Request withdrawal", exact: true }) });
}

test("requesting a withdrawal holds the funds once when the same request is replayed", async ({ context, database, page, signInAsCreator }) => {
  const creator = await signInAsCreator({
    payoutDestination: "test-creator@upi",
    walletEntries: [{ kind: "CREDIT", amountPaise: 80_000 }],
  });
  const replay = await context.newPage();
  await Promise.all([page.goto("/dashboard/wallet"), replay.goto("/dashboard/wallet")]);

  const form = withdrawalForm(page);
  const replayForm = withdrawalForm(replay);
  await form.getByRole("spinbutton", { name: "Amount (INR)" }).fill("200");
  await replayForm.getByRole("spinbutton", { name: "Amount (INR)" }).fill("200");
  const requestId = await form.locator('input[name="requestId"]').inputValue();
  await replayForm.locator('input[name="requestId"]').evaluate((input, id) => {
    (input as HTMLInputElement).value = id;
  }, requestId);

  await form.getByRole("button", { name: "Request withdrawal", exact: true }).click();
  await expect(availableBalance(page, "₹600.00")).toBeVisible();
  await replayForm.getByRole("button", { name: "Request withdrawal", exact: true }).click();
  await expect(replayForm.getByRole("status")).toContainText("Withdrawal requested.");
  await expect(availableBalance(replay, "₹600.00")).toBeVisible();

  const requests = await database.creatorWithdrawalRequest.findMany({
    where: { userId: creator.id },
    select: { requestKey: true, amountPaise: true, status: true, transactions: { select: { kind: true, amountPaise: true } } },
  });
  expect(requests).toEqual([{
    requestKey: requestId,
    amountPaise: 20_000,
    status: "PENDING",
    transactions: [{ kind: "WITHDRAWAL_HOLD", amountPaise: -20_000 }],
  }]);
});
