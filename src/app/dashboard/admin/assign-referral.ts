"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { database } from "@/lib/database";

type AssignmentResult = { message: string; error?: true };

export async function assignReferral(_previous: AssignmentResult | null, formData: FormData): Promise<AssignmentResult> {
  await requireAdmin();
  const profileId = formData.get("profileId");
  const code = formData.get("code")?.toString().trim();
  if (!code || !/^[A-Za-z0-9_-]{1,128}$/.test(code)) {
    return { error: true, message: "Enter a referral code using letters, numbers, hyphens, or underscores." };
  }
  if (typeof profileId !== "string" || !profileId) {
    return { error: true, message: "Choose a creator." };
  }

  const profile = await database.creatorProfile.findUnique({
    where: { id: profileId, approvedAt: { not: null } },
    select: { userId: true },
  });
  if (!profile?.userId) {
    return { error: true, message: "An approved creator with a linked user account is required." };
  }
  const { userId } = profile;

  const url = new URL("https://ieltsgoglobal.com/");
  url.searchParams.set("ref", code);

  try {
    await database.creatorReferral.upsert({
      where: { userId },
      create: { userId, url: url.href, code },
      update: { url: url.href, code },
    });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
    if (error.code === "P2002") return { error: true, message: "That referral code is already assigned to another creator." };
    if (error.code === "P2003") return { error: true, message: "The selected creator is no longer available." };
    throw error;
  }

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  revalidatePath("/dashboard/referrals");
  revalidatePath("/dashboard");
  return { message: `Referral link saved: ${url.href}` };
}
