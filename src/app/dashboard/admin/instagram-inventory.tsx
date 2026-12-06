import { Camera } from "lucide-react";
import Link from "next/link";
import { CreatorPanel } from "@/components/watermelon/creator-panels";
import { getAuthenticatedUser } from "@/lib/auth";
import { database } from "@/lib/database";
import { deleteInstagramAccount } from "./instagram-account-actions";
import { AddInstagramAccountForm } from "./instagram-account-forms";
import { ConfirmProfileAction } from "./profile/confirm-profile-action";

export async function InstagramInventory() {
  if (!(await getAuthenticatedUser())) return null;

  const accounts = await database.instagramAccount.findMany({
    orderBy: { username: "asc" },
    select: {
      id: true,
      username: true,
      assignedToUserId: true,
      assignedToUser: {
        select: {
          name: true,
          creatorProfile: { select: { id: true, approvedAt: true } },
        },
      },
    },
  });

  return (
    <CreatorPanel title="Instagram accounts" icon={<Camera />}>
      <AddInstagramAccountForm />
      {accounts.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No Instagram accounts yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {accounts.map((account) => {
            const creator = account.assignedToUser;
            const profile = creator?.creatorProfile;
            const confirmation = creator
              ? `Delete @${account.username} and remove its assignment to ${creator.name}?`
              : `Delete @${account.username} from the inventory?`;
            return (
              <li key={account.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="wrap-break-word font-medium">@{account.username}</p>
                  <p className="wrap-break-word text-sm text-muted-foreground">
                    {profile?.approvedAt && creator ? (
                      <Link href={{ pathname: "/dashboard/admin/profile", query: { id: profile.id } }}
                        className="underline underline-offset-4">
                        Assigned to {creator.name}
                      </Link>
                    ) : creator ? `Assigned to ${creator.name}` : "Available"}
                  </p>
                </div>
                <ConfirmProfileAction action={deleteInstagramAccount.bind(null, account.id, account.assignedToUserId)}
                  label="Delete" confirmation={confirmation} />
              </li>
            );
          })}
        </ul>
      )}
    </CreatorPanel>
  );
}
