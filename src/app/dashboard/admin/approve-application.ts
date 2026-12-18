"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { database } from "@/lib/database";

export async function approveApplication(formData: FormData) {
  await requireAdmin();
  const id = formData.get("applicationId");
  if (typeof id !== "string" || !id) throw new Error("An application ID is required.");

  await database.creatorProfile.updateMany({
    where: { id, approvedAt: null },
    data: { approvedAt: new Date() },
  });

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/admin/profile");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/application");
}
