import { Wallet } from "lucide-react";
import { CreatorPanel } from "@/components/watermelon/creator-panels";
import { SubscriptionActivity } from "../../../referrals/_components/subscription-activity";
import { WalletActivity } from "../../../wallet/_components/wallet-activity";
import { formatWalletAmount } from "../../../wallet/_lib/format-wallet-amount";
import { getWalletActivity } from "../../../wallet/_lib/get-wallet-activity";

export async function ProfilePerformance({ userId }: { userId: string | null }) {
  if (!userId) {
    return (
      <CreatorPanel title="Wallet and subscriptions">
        <p className="text-sm text-muted-foreground">This profile has no linked creator account.</p>
      </CreatorPanel>
    );
  }

  const { availableBalancePaise, transactions, withdrawals } = await getWalletActivity(userId);

  return (
    <>
      <SubscriptionActivity userId={userId} summary={() => (
        <CreatorPanel title="Available wallet balance" icon={<Wallet />}>
          <div className="border-l-2 border-primary/50 bg-primary/5 px-4 py-3">
            <p className="wrap-break-word font-mono text-3xl font-bold tabular-nums">{formatWalletAmount(availableBalancePaise)}</p>
          </div>
        </CreatorPanel>
      )} />
      <WalletActivity transactions={transactions} withdrawals={withdrawals} />
    </>
  );
}
