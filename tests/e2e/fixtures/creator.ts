import { randomUUID } from "node:crypto";
import { test as base } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import jwt from "jsonwebtoken";
import { PrismaClient, type Prisma } from "../../../src/generated/prisma/client";

type WalletEntry = Pick<Prisma.CreatorWalletTransactionCreateWithoutUserInput, "kind" | "amountPaise">;

export const test = base.extend<{
  signInAsCreator: (walletEntries?: WalletEntry[]) => Promise<{ id: string }>;
}>({
  signInAsCreator: async ({ baseURL, context }, provide, testInfo) => {
    const connectionString = process.env.WALLET_TEST_DATABASE_URL;
    const secret = process.env.JWT_SECRET;
    testInfo.skip(!process.env.CI && !connectionString, "Requires the test database");
    if (!connectionString || !secret) throw new Error("Test database and session secret are required.");

    const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    try {
      await provide(async (walletEntries = []) => {
        const fixtureId = randomUUID();
        const email = `creator-${fixtureId}@example.test`;
        const creator = await database.user.create({
          data: {
            name: "Test Creator",
            googleSub: fixtureId,
            email,
            creatorProfile: { create: {
              fullName: "Test Creator", email, whatsapp: "0000000000", country: "India",
              instagramUsername: "test_creator", instagramUrl: "https://example.test/test_creator",
              age: true, terms: true, payout: true, disclosure: true, approvedAt: new Date(),
            } },
            walletTransactions: { create: walletEntries },
          },
          select: { id: true },
        });

        const token = jwt.sign({}, secret, { algorithm: "HS256", subject: creator.id, expiresIn: "5m" });
        await context.addCookies([{ name: "token", value: token, url: new URL("/", baseURL).href, httpOnly: true }]);
        return creator;
      });
    } finally {
      await database.$disconnect();
    }
  },
});
