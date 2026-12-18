import { Suspense, type ReactNode } from "react";
import { requireAdmin } from "@/lib/admin-auth";

async function AdminAccess({ children }: { children: ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p role="status">Loading admin…</p>}>
      <AdminAccess>{children}</AdminAccess>
    </Suspense>
  );
}
