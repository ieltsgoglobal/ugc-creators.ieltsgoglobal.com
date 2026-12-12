import { database } from "@/lib/database";

export async function getWalletActivity(userId: string) {
  const where = { userId };
  const orderBy = [{ createdAt: "desc" }, { id: "desc" }] as const;
  const balance = await database.creatorWalletTransaction.aggregate({ where, _sum: { amountPaise: true } });
  const transactions = await database.creatorWalletTransaction.findMany({
    where,
    orderBy: [...orderBy],
    take: 20,
    select: { id: true, kind: true, amountPaise: true, createdAt: true },
  });
  const withdrawals = await database.creatorWithdrawalRequest.findMany({
    where,
    orderBy: [...orderBy],
    take: 20,
    select: { id: true, status: true, amountPaise: true, createdAt: true },
  });

  return { availableBalancePaise: balance._sum.amountPaise ?? 0, transactions, withdrawals };
}
