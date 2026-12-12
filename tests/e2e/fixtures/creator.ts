import { randomUUID } from "node:crypto";
import { test as base } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import jwt from "jsonwebtoken";
import { PrismaClient, type Prisma } from "../../../src/generated/prisma/client";

type WalletEntry = Pick<Prisma.CreatorWalletTransactionCreateWithoutUserInput, "kind" | "amountPaise">;
type CreatorOptions = {
  walletEntries?: WalletEntry[];
  payoutDestination?: string;
  subscriptionDates?: Date[];
};
type TestCreator = { id: string; name: string; profileId: string };

export const test = base.extend<{
  database: PrismaClient;
  createCreator: (options?: CreatorOptions) => Promise<TestCreator>;
  signInAsCreator: (options?: CreatorOptions) => Promise<TestCreator>;
}>({
  database: async ({}, provide, testInfo) => {
    const connectionString = process.env.WALLET_TEST_DATABASE_URL;
    testInfo.skip(!process.env.CI && !connectionString, "Requires the test database");
    if (!connectionString) throw new Error("Test database is required.");

    const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    try {
      await provide(database);
    } finally {
      await database.$disconnect();
    }
  },
  createCreator: async ({ database }, provide) => {
    await provide(async ({ walletEntries = [], payoutDestination, subscriptionDates } = {}) => {
      const fixtureId = randomUUID();
      const email = `creator-${fixtureId}@example.test`;
      const name = `Test Creator ${fixtureId}`;
      const creator = await database.user.create({
        data: {
          name,
          googleSub: fixtureId,
          email,
          creatorProfile: { create: {
            fullName: name, email, whatsapp: "0000000000", country: "India",
            instagramUsername: "test_creator", instagramUrl: "https://example.test/test_creator",
            age: true, terms: true, payout: true, disclosure: true, approvedAt: new Date(),
          } },
          walletTransactions: { create: walletEntries },
          creatorWallet: payoutDestination ? { create: { payoutMethod: "UPI", payoutDestination } } : undefined,
          creatorReferral: subscriptionDates ? { create: {
            url: `https://example.test/?ref=${fixtureId}`,
            code: fixtureId,
            subscriptions: { create: subscriptionDates.map((createdAt) => ({
              currency: "INR", paidAmountMinor: 10_000, subscribedAt: createdAt, createdAt,
            })) },
          } } : undefined,
        },
        select: { id: true, name: true, creatorProfile: { select: { id: true } } },
      });
      if (!creator.creatorProfile) throw new Error("Test creator profile was not created.");
      return { id: creator.id, name: creator.name, profileId: creator.creatorProfile.id };
    });
  },
  signInAsCreator: async ({ baseURL, context, createCreator }, provide) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("Test session secret is required.");

    await provide(async (options) => {
      const creator = await createCreator(options);
      const token = jwt.sign({}, secret, { algorithm: "HS256", subject: creator.id, expiresIn: "5m" });
      await context.addCookies([{ name: "token", value: token, url: new URL("/", baseURL).href, httpOnly: true }]);
      return creator;
    });
  },
});
