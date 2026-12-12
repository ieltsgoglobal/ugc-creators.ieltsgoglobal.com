import type { Metadata } from "next";
import { Ticket } from "lucide-react";
import { Suspense } from "react";
import { CreatorPageHero, CreatorPanel } from "@/components/watermelon/creator-panels";
import { getCreatorAccount } from "../_lib/creator-data";
import { SubscriptionActivity } from "./_components/subscription-activity";
import { ReferralLink } from "./referral-link";

export const metadata: Metadata = { title: "Referrals | IELTS GoGlobal" };

async function ReferralsContent() {
  const account = await getCreatorAccount();

  return (
    <SubscriptionActivity userId={account.id} summary={(referralCode) => {
      const referralUrl = referralCode ? new URL("https://ieltsgoglobal.com/") : null;
      if (referralUrl && referralCode) referralUrl.searchParams.set("ref", referralCode);

      return (
        <CreatorPanel title="Your referral link" icon={<Ticket />}>
          {referralUrl ? <ReferralLink url={referralUrl.href} /> : (
            <p className="text-sm text-muted-foreground">Your referral link hasn’t been assigned yet.</p>
          )}
        </CreatorPanel>
      );
    }} />
  );
}

export default function ReferralsPage() {
  return (
    <div className="space-y-5">
      <CreatorPageHero title="Referrals" />
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading referrals…</p>}>
        <ReferralsContent />
      </Suspense>
    </div>
  );
}
