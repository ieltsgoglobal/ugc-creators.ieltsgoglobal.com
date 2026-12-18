import { Camera, ClipboardList, Link2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CreatorPageHero, CreatorPanel } from "@/components/watermelon/creator-panels";
import { requireAdmin } from "@/lib/admin-auth";
import { database } from "@/lib/database";
import { formatSubmissionDate } from "../../_lib/creator-data";
import { AddInstagramAccountForm, AssignInstagramAccountForm } from "../instagram-account-forms";
import { ProfileUploads } from "./profile-uploads";
import { unassignInstagramAccount } from "../instagram-account-actions";
import { setCreatorArchived } from "./set-creator-archived";
import { ConfirmProfileAction } from "./confirm-profile-action";
import { ReferralAssignmentForm } from "../referral-assignment-form";
import { ProfilePerformance } from "./_components/profile-performance";

export const metadata: Metadata = { title: "Creator Profile Admin | IELTS GoGlobal" };

type ProfilePageProps = { searchParams: Promise<{ id?: string | string[] }> };
type DetailValue = string | number | boolean | null;

function ProfileFields({ fields }: { fields: [string, DetailValue][] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="wrap-break-word font-medium">
            {typeof value === "boolean" ? (value ? "Yes" : "No") : (value ?? "—")}
          </dd>
        </div>
      ))}
    </dl>
  );
}

async function ProfileDetails({ searchParams }: ProfilePageProps) {
  await requireAdmin();
  const { id } = await searchParams;
  if (typeof id !== "string" || !id) notFound();

  const profile = await database.creatorProfile.findUnique({
    where: { id, approvedAt: { not: null } },
    include: {
      user: {
        select: {
          assignedInstagramAccount: { select: { id: true, username: true } },
          archivedAt: true,
          creatorReferral: { select: { code: true, url: true } },
        },
      },
    },
  });
  if (!profile?.approvedAt) notFound();

  const assignedAccount = profile.user?.assignedInstagramAccount;
  const referral = profile.user?.creatorReferral;
  const availableAccounts = profile.user && !assignedAccount
    ? await database.instagramAccount.findMany({
        where: { assignedToUserId: null },
        orderBy: { username: "asc" },
        select: { id: true, username: true },
      })
    : [];

  return (
    <div className="space-y-5">
      <Link href="/dashboard/admin" className="inline-block text-sm font-semibold underline underline-offset-4">
        Back to admin
      </Link>
      <CreatorPageHero title={profile.fullName} />
      {profile.user && (
        <div className="flex flex-wrap items-start gap-3">
          {profile.user.archivedAt && <span className="border border-border px-2 py-1 text-sm">Archived</span>}
          <ConfirmProfileAction
            action={setCreatorArchived.bind(null, profile.id, !profile.user.archivedAt)}
            label={profile.user.archivedAt ? "Restore creator" : "Archive creator"}
            confirmation={profile.user.archivedAt ? undefined : "Archive this creator and remove them from the active queue?"}
          />
        </div>
      )}
      <Suspense fallback={<p role="status">Loading wallet and subscriptions…</p>}>
        <ProfilePerformance userId={profile.userId} />
      </Suspense>
      <CreatorPanel title="Application details" icon={<ClipboardList />}>
        <div className="space-y-5">
          <section>
            <h3 className="mb-3 font-semibold">Contact</h3>
            <ProfileFields fields={[
              ["Full name", profile.fullName], ["Email", profile.email],
              ["WhatsApp", profile.whatsapp], ["Country", profile.country],
            ]} />
          </section>
          <section className="border-t border-border pt-4">
            <h3 className="mb-3 font-semibold">Social profiles</h3>
            <ProfileFields fields={[
              ["Submitted Instagram handle", profile.instagramUsername], ["Instagram URL", profile.instagramUrl],
              ["Reported followers", profile.followers?.toLocaleString("en") ?? null], ["Other platforms", profile.platforms],
              ["Niche", profile.niche], ["Content language", profile.language], ["Audience country", profile.audienceCountry],
            ]} />
          </section>
          <section className="border-t border-border pt-4">
            <h3 className="mb-3 font-semibold">Promotion</h3>
            <ProfileFields fields={[
              ["Promotional experience", profile.promotionalExperience], ["Comfortable on camera", profile.onCamera],
              ["Videos per week", profile.weeklyVideos], ["Already has an Instagram account for IELTS GoGlobal promotion", profile.promotionAccount],
            ]} />
          </section>
          <section className="border-t border-border pt-4">
            <h3 className="mb-3 font-semibold">Agreements and status</h3>
            <ProfileFields fields={[
              ["Age requirement confirmed", profile.age], ["Terms accepted", profile.terms],
              ["Payout terms accepted", profile.payout], ["Disclosure agreed", profile.disclosure],
              ["Submitted", formatSubmissionDate(profile.submittedAt)], ["Approved", formatSubmissionDate(profile.approvedAt)],
            ]} />
          </section>
        </div>
      </CreatorPanel>
      {profile.userId && <ProfileUploads profileId={profile.id} userId={profile.userId} />}
      {profile.user ? (
        <>
          <CreatorPanel title="Instagram account" icon={<Camera />}>
            {assignedAccount ? (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-sm">Assigned to this creator: <strong>@{assignedAccount.username}</strong></p>
                <ConfirmProfileAction action={unassignInstagramAccount.bind(null, profile.id, assignedAccount.id)}
                  label="Unassign account" confirmation={`Unassign @${assignedAccount.username} from this creator?`} />
              </div>
            ) : (
              <AssignInstagramAccountForm creatorId={profile.id}
                accounts={availableAccounts.map(({ id, username }) => ({ id, label: `@${username}` }))} />
            )}
            <details className="mt-4 border-t border-border pt-4">
              <summary className="cursor-pointer font-semibold">Add Instagram account</summary>
              <div className="mt-3"><AddInstagramAccountForm /></div>
            </details>
          </CreatorPanel>
          <CreatorPanel title="Referral link" icon={<Link2 />}>
            <ReferralAssignmentForm key={profile.id} profileId={profile.id} code={referral?.code ?? null} url={referral?.url ?? null} />
          </CreatorPanel>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          This profile needs a linked user account before you can assign Instagram or save a referral code.
        </p>
      )}
    </div>
  );
}

export default function ProfilePage(props: ProfilePageProps) {
  return (
    <Suspense fallback={<p role="status">Loading profile…</p>}>
      <ProfileDetails {...props} />
    </Suspense>
  );
}
