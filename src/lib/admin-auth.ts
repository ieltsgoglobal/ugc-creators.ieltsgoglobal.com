import { notFound } from "next/navigation";
import { getAuthenticatedUser } from "./auth";

export async function requireAdmin() {
  const user = await getAuthenticatedUser();
  const allowedEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!user?.email || !allowedEmails.includes(user.email.trim().toLowerCase())) {
    notFound();
  }
}
