import { Prisma } from "@/generated/prisma/client";
import { database } from "@/lib/database";
import { conversionSchema } from "./_lib/conversion-schema";

export async function POST(request: Request) {
  const result = conversionSchema.safeParse(await request.json().catch(() => null));
  if (!result.success) return Response.json({ error: "Invalid conversion" }, { status: 400 });

  const { referralCode, paidAmount, currency } = result.data;
  const paidAmountMinor = Math.round(paidAmount * 100);
  const subscribedAt = new Date(result.data.subscribedAt);
  const referral = await database.creatorReferral.findUnique({
    where: { code: referralCode },
    select: { id: true, userId: true },
  });
  if (!referral) return Response.json({ error: "Unknown referral" }, { status: 404 });
  try {
    await database.$transaction([
      database.subscription.create({
        data: { creatorReferralId: referral.id, subscribedAt, paidAmountMinor, currency },
      }),
      database.creatorWalletTransaction.create({
        data: { userId: referral.userId, kind: "CREDIT", amountPaise: paidAmountMinor },
      }),
    ]);
    return Response.json({ status: "recorded" }, { status: 201 });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
    if (error.code === "P2003") {
      return Response.json({ error: "Unknown referral" }, { status: 404 });
    }
    throw error;
  }
}
