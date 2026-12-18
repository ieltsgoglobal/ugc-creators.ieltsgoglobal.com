import Link from "next/link";
import { ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CreatorPageHero, CreatorPanel } from "@/components/watermelon/creator-panels";
import { requireAdmin } from "@/lib/admin-auth";
import { database } from "@/lib/database";
import { formatSubmissionDate } from "../_lib/creator-data";
import { approveApplication } from "./approve-application";
import { InstagramInventory } from "./instagram-inventory";
import { WithdrawalQueue } from "./withdrawal-queue";

export const metadata: Metadata = { title: "Application Admin | IELTS GoGlobal" };

export default function AdminPage() {
  return (
    <Suspense fallback={<p role="status">Loading admin…</p>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  await requireAdmin();
  return (
    <div className="space-y-5">
      <CreatorPageHero title="Creator admin" />
      <Suspense fallback={<p role="status">Loading applications…</p>}>
        <ApplicationQueue />
      </Suspense>
      <Suspense fallback={<p role="status">Loading Instagram accounts…</p>}>
        <InstagramInventory />
      </Suspense>
      <Suspense fallback={<p role="status">Loading withdrawals…</p>}>
        <WithdrawalQueue />
      </Suspense>
    </div>
  );
}

async function ApplicationQueue() {
  await connection();
  const applications = await database.creatorProfile.findMany({
    orderBy: [{ approvedAt: { sort: "asc", nulls: "first" } }, { submittedAt: "desc" }],
    select: {
      id: true,
      instagramUsername: true,
      country: true,
      niche: true,
      followers: true,
      submittedAt: true,
      approvedAt: true,
      user: { select: { archivedAt: true } },
    },
  });
  const activeApplications = applications.filter(({ user }) => !user?.archivedAt);
  const archivedApplications = applications.filter(({ user }) => user?.archivedAt);
  const approvedCount = activeApplications.filter(({ approvedAt }) => approvedAt !== null).length;

  return (
    <CreatorPanel title="Application queue" icon={<ClipboardList />}>
      <p className="mb-4 font-mono text-xs text-muted-foreground">
        {activeApplications.length - approvedCount} awaiting approval · {approvedCount} approved
      </p>
      {activeApplications.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active applications.</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {activeApplications.map((application) => (
            <li key={application.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="wrap-break-word font-semibold">@{application.instagramUsername.replace(/^@+/, "")}</p>
                <p className="mt-1 wrap-break-word text-sm text-muted-foreground">
                  {application.country}
                  {application.niche && ` · ${application.niche}`}
                  {application.followers !== null && ` · ${application.followers.toLocaleString("en")} reported followers`}
                </p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  Submitted {formatSubmissionDate(application.submittedAt)}
                </p>
              </div>
              {application.approvedAt ? (
                <Link href={{ pathname: "/dashboard/admin/profile", query: { id: application.id } }}
                  className="text-sm font-semibold underline underline-offset-4">
                  Go to profile
                </Link>
              ) : (
                <form action={approveApplication}>
                  <input type="hidden" name="applicationId" value={application.id} />
                  <button
                    type="submit"
                    aria-label={`Approve application for ${application.instagramUsername}`}
                    className="bg-primary px-4 py-2 font-mono text-xs font-bold tracking-wide text-primary-foreground uppercase hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    Approve
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {archivedApplications.length > 0 && (
        <section className="mt-6">
          <h3 className="mb-2 font-semibold">Archived</h3>
          <ul className="divide-y divide-border border-y border-border">
            {archivedApplications.map((application) => (
              <li key={application.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="wrap-break-word font-medium">@{application.instagramUsername.replace(/^@+/, "")}</span>
                <Link href={{ pathname: "/dashboard/admin/profile", query: { id: application.id } }}
                  className="text-sm font-semibold underline underline-offset-4">
                  Go to profile
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </CreatorPanel>
  );
}
