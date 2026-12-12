import { expect } from "@playwright/test";
import { test } from "../fixtures/creator";

test("a referral conversion records the subscription and credits the creator's wallet", async ({ createCreator, database, request }) => {
  const creator = await createCreator({ subscriptionDates: [] });
  const referral = await database.creatorReferral.findUniqueOrThrow({
    where: { userId: creator.id },
    select: { id: true, code: true },
  });
  const subscribedAt = "2026-12-01T14:30:00+05:30";

  const response = await request.post("/api/v1/referrals/conversions", {
    data: { referralCode: referral.code, paidAmount: 999.50, currency: "INR", subscribedAt },
  });

  expect(response.status()).toBe(201);
  expect(await response.json()).toEqual({ status: "recorded" });

  const subscriptions = await database.subscription.findMany({
    where: { creatorReferralId: referral.id },
    select: { paidAmountMinor: true, currency: true, subscribedAt: true },
  });
  expect(subscriptions).toEqual([
    { paidAmountMinor: 99_950, currency: "INR", subscribedAt: new Date("2026-12-01T09:00:00.000Z") },
  ]);

  const walletEntries = await database.creatorWalletTransaction.findMany({
    where: { userId: creator.id },
    select: { kind: true, amountPaise: true },
  });
  expect(walletEntries).toEqual([{ kind: "CREDIT", amountPaise: 99_950 }]);
});
