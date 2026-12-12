import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import type { PrismaClient } from "../../../src/generated/prisma/client";
import { test } from "../fixtures/creator";
import { availableBalance } from "../wallet/available-balance";

async function seedPendingWithdrawal(database: PrismaClient, userId: string) {
  return database.creatorWithdrawalRequest.create({
    data: {
      userId,
      requestKey: randomUUID(),
      amountPaise: 20_000,
      transactions: { create: { kind: "WITHDRAWAL_HOLD", amountPaise: -20_000, user: { connect: { id: userId } } } },
    },
    select: { id: true },
  });
}

function withdrawalRow(page: Page, creatorName: string) {
  return page.getByRole("listitem").filter({ has: page.getByText(creatorName, { exact: true }) });
}

test("rejecting a pending withdrawal returns the held amount once", async ({ context, database, page, signInAsCreator }) => {
  const creator = await signInAsCreator({ walletEntries: [{ kind: "CREDIT", amountPaise: 80_000 }] });
  const withdrawal = await seedPendingWithdrawal(database, creator.id);
  const replay = await context.newPage();
  await Promise.all([page.goto("/dashboard/admin"), replay.goto("/dashboard/admin")]);

  const row = withdrawalRow(page, creator.name);
  const retry = withdrawalRow(replay, creator.name).getByRole("button", { name: "Reject & return funds" });
  await expect(retry).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Reject & return funds" }).click();
  await expect(row.getByText("Rejected · Funds returned")).toBeVisible();

  replay.once("dialog", (dialog) => dialog.accept());
  const [response] = await Promise.all([
    replay.waitForResponse((response) => response.request().method() === "POST" && new URL(response.url()).pathname === "/dashboard/admin"),
    retry.click(),
  ]);
  expect(response.ok()).toBe(true);
  await expect(withdrawalRow(replay, creator.name).getByText("Rejected · Funds returned")).toBeVisible();

  await page.goto("/dashboard/wallet");
  await expect(availableBalance(page, "₹800.00")).toBeVisible();
  const releases = await database.creatorWalletTransaction.findMany({
    where: { withdrawalRequestId: withdrawal.id, kind: "WITHDRAWAL_RELEASE" },
    select: { amountPaise: true },
  });
  expect(releases).toEqual([{ amountPaise: 20_000 }]);
});

test("marking a withdrawal paid keeps the held amount out of the balance", async ({ database, page, signInAsCreator }) => {
  const creator = await signInAsCreator({ walletEntries: [{ kind: "CREDIT", amountPaise: 80_000 }] });
  const withdrawal = await seedPendingWithdrawal(database, creator.id);
  await page.goto("/dashboard/admin");

  const row = withdrawalRow(page, creator.name);
  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Mark paid" }).click();
  await expect(row.getByText("Paid", { exact: true })).toBeVisible();

  await page.goto("/dashboard/wallet");
  await expect(availableBalance(page, "₹600.00")).toBeVisible();
  expect(await database.creatorWalletTransaction.count({
    where: { withdrawalRequestId: withdrawal.id, kind: "WITHDRAWAL_RELEASE" },
  })).toBe(0);
});
