"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { getAuthenticatedUser } from "@/lib/auth";
import { database } from "@/lib/database";

type AccountActionResult = { message: string; error?: true };

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createInstagramAccount(
  _previous: AccountActionResult | null,
  formData: FormData,
): Promise<AccountActionResult> {
  if (!(await getAuthenticatedUser())) return { error: true, message: "Sign in to add an account." };

  const usernameInput = formData.get("username");
  const username = typeof usernameInput === "string"
    ? usernameInput.trim().replace(/^@/, "").toLowerCase()
    : "";

  if (!/^[a-z0-9_.]{1,30}$/.test(username)) {
    return { error: true, message: "Enter a valid Instagram username." };
  }

  try {
    await database.instagramAccount.create({ data: { username }, select: { id: true } });
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    return { error: true, message: "That Instagram account already exists." };
  }

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  return { message: `@${username} was added and is available to assign.` };
}

export async function assignInstagramAccount(
  _previous: AccountActionResult | null,
  formData: FormData,
): Promise<AccountActionResult> {
  const accountId = formData.get("accountId");
  const creatorId = formData.get("creatorId");

  if (typeof accountId !== "string" || !accountId || typeof creatorId !== "string" || !creatorId) {
    return { error: true, message: "Choose an available account and a creator." };
  }

  const creator = await database.creatorProfile.findFirst({
    where: { id: creatorId, approvedAt: { not: null }, userId: { not: null } },
    select: { userId: true },
  });

  if (!creator?.userId) {
    return { error: true, message: "Choose an approved creator with a linked user account." };
  }

  try {
    const result = await database.instagramAccount.updateMany({
      where: { id: accountId, assignedToUserId: null },
      data: { assignedToUserId: creator.userId },
    });

    if (result.count === 0) {
      return { error: true, message: "That Instagram account is no longer available." };
    }
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    return { error: true, message: "This creator already has an Instagram account." };
  }

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  return { message: "Instagram account assigned." };
}

export async function unassignInstagramAccount(profileId: string, accountId: string): Promise<string | null> {
  if (!(await getAuthenticatedUser())) return "Sign in to unassign an account.";
  if (typeof profileId !== "string" || !profileId || typeof accountId !== "string" || !accountId) {
    return "Invalid Instagram assignment.";
  }

  const result = await database.instagramAccount.updateMany({
    where: {
      id: accountId,
      assignedToUser: { is: { creatorProfile: { is: { id: profileId, approvedAt: { not: null } } } } },
    },
    data: { assignedToUserId: null },
  });

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  return result.count ? null : "This Instagram assignment has already changed.";
}

export async function deleteInstagramAccount(accountId: string, assignedToUserId: string | null): Promise<string | null> {
  if (!(await getAuthenticatedUser())) return "Sign in to delete an account.";
  if (typeof accountId !== "string" || !accountId ||
      (assignedToUserId !== null && typeof assignedToUserId !== "string")) {
    return "Invalid Instagram account.";
  }

  const result = await database.instagramAccount.deleteMany({
    where: { id: accountId, assignedToUserId },
  });
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  return result.count ? null : "This account or its assignment has changed. Check the list and try again.";
}
