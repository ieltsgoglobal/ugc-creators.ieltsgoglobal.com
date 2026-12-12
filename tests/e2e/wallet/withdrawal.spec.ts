import { expect } from "@playwright/test";
import { test } from "../fixtures/creator";
import { availableBalance } from "./available-balance";

test("requesting a withdrawal holds the funds once when the same request is replayed", async ({ context, database, page, signInAsCreator }) => {
  const creator = await signInAsCreator({
    payoutDestination: "test-creator@upi",
    walletEntries: [{ kind: "CREDIT", amountPaise: 80_000 }],
  });
  const replay = await context.newPage();
  await Promise.all([page.goto("/dashboard/wallet"), replay.goto("/dashboard/wallet")]);

  await page.getByLabel("Amount (INR)").fill("200");
  await replay.getByLabel("Amount (INR)").fill("200");
  const requestId = await page.locator('input[name="requestId"]').inputValue();
  await replay.locator('input[name="requestId"]').evaluate((input, id) => {
    (input as HTMLInputElement).value = id;
  }, requestId);

  await page.getByRole("button", { name: "Request withdrawal" }).click();
  await expect(availableBalance(page, "₹600.00")).toBeVisible();
  await replay.getByRole("button", { name: "Request withdrawal" }).click();
  await expect(replay.getByText("Withdrawal requested.", { exact: false })).toBeVisible();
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
