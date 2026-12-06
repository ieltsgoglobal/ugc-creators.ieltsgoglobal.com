"use server";

import { revalidatePath } from "next/cache";
import { getAuthenticatedUser } from "@/lib/auth";
import { database } from "@/lib/database";

export async function setCreatorArchived(profileId: string, shouldArchive: boolean): Promise<string | null> {
  if (!(await getAuthenticatedUser())) return "Sign in to update this creator.";

  if (typeof profileId !== "string" || !profileId || typeof shouldArchive !== "boolean") return "Invalid archive request.";

  const result = await database.user.updateMany({
    where: {
      creatorProfile: { is: { id: profileId, approvedAt: { not: null } } },
      archivedAt: shouldArchive ? null : { not: null },
    },
    data: { archivedAt: shouldArchive ? new Date() : null },
  });

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  return result.count ? null : "The creator’s archive status has already changed.";
}
