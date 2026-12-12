import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { Suspense } from "react";
import { CreatorFrameCorners, CreatorPageHero, CreatorPanel } from "@/components/watermelon/creator-panels";
import { database } from "@/lib/database";
import { getCreatorAccount } from "../_lib/creator-data";
import { WalletActivity } from "./_components/wallet-activity";
import { formatWalletAmount } from "./_lib/format-wallet-amount";
import { getWalletActivity } from "./_lib/get-wallet-activity";
import { PayoutMethodForm } from "./payout-method-form";
import { WithdrawalForm } from "./withdrawal-form";

export const metadata: Metadata = { title: "Wallet | IELTS GoGlobal" };

async function WalletContent() {
  const user = await getCreatorAccount();
  const [activity, payout] = await Promise.all([
    getWalletActivity(user.id),
    database.creatorWallet.findUnique({ where: { userId: user.id } }),
  ]);
  const { availableBalancePaise } = activity;

  return (
    <>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="grid min-w-0 gap-5">
          <section className="relative isolate overflow-hidden border border-foreground/10 bg-background p-5 dark:bg-neutral-950 sm:p-6">
            <CreatorFrameCorners />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_100%_0%,color-mix(in_oklab,var(--color-primary)_14%,transparent),transparent_65%)]" />
            <h2 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wide text-muted-foreground uppercase">
              <Wallet aria-hidden="true" className="size-4 text-green-700 dark:text-primary" />
              Available cash balance
            </h2>
            <p className="mt-4 wrap-break-word font-mono text-4xl font-bold tracking-tight tabular-nums">
              {formatWalletAmount(availableBalancePaise)}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Credited earnings available to withdraw. Pending withdrawals are already deducted.
            </p>
          </section>
          <CreatorPanel title="Request a withdrawal">
            {payout ? (
              <>
                <div className="mb-4 border-l-2 border-primary/50 bg-primary/5 px-3 py-2">
                  <p className="font-mono text-xs text-muted-foreground">Pay out via {payout.payoutMethod === "PAYPAL" ? "PayPal" : "UPI"}</p>
                  <p className="mt-1 wrap-break-word font-mono text-sm">{payout.payoutDestination}</p>
                </div>
                <WithdrawalForm requestId={randomUUID()} availableBalancePaise={availableBalancePaise} payoutVersion={payout.updatedAt.toISOString()} />
              </>
            ) : <p className="text-sm text-muted-foreground">Save a UPI or PayPal payout method to request a withdrawal.</p>}
          </CreatorPanel>
        </div>
        <CreatorPanel title="Payout method">
          <PayoutMethodForm saved={payout} />
        </CreatorPanel>
      </div>

      <WalletActivity {...activity} />
    </>
  );
}

export default function WalletPage() {
  return (
    <div className="space-y-5">
      <CreatorPageHero title="Wallet" />
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading wallet…</p>}>
        <WalletContent />
      </Suspense>
    </div>
  );
}
