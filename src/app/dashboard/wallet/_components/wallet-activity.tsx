import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { CreatorPanel } from "@/components/watermelon/creator-panels";
import { formatSubmissionDate } from "../../_lib/creator-data";
import { formatWalletAmount } from "../_lib/format-wallet-amount";
import type { getWalletActivity } from "../_lib/get-wallet-activity";

const statuses = { PENDING: "Pending", PAID: "Paid", REJECTED: "Rejected" };
const ledgerLabels = { CREDIT: "Credit", WITHDRAWAL_HOLD: "Withdrawal hold", WITHDRAWAL_RELEASE: "Withdrawal release" };

export function WalletActivity({ transactions, withdrawals }: Pick<Awaited<ReturnType<typeof getWalletActivity>>, "transactions" | "withdrawals">) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <CreatorPanel title="Withdrawal requests">
        {withdrawals.length === 0 ? (
          <p className="text-sm text-muted-foreground">No withdrawal requests yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {withdrawals.map((withdrawal) => (
              <li key={withdrawal.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-mono text-sm tabular-nums">{formatWalletAmount(withdrawal.amountPaise)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatSubmissionDate(withdrawal.createdAt)}</p>
                </div>
                <span className="border border-foreground/15 px-2 py-1 font-mono text-xs text-muted-foreground">{statuses[withdrawal.status]}</span>
              </li>
            ))}
          </ul>
        )}
      </CreatorPanel>

      <CreatorPanel title="Wallet ledger">
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No wallet transactions yet. Referral sales appear in Referrals, and commission credits appear here once posted.</p>
        ) : (
          <ul className="divide-y divide-border">
            {transactions.map((transaction) => (
              <li key={transaction.id} className="flex flex-wrap justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {transaction.amountPaise > 0
                      ? <ArrowDownLeft aria-hidden="true" className="size-4 text-green-700 dark:text-primary" />
                      : <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />}
                    {ledgerLabels[transaction.kind]}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatSubmissionDate(transaction.createdAt)}</p>
                </div>
                <p className="text-right font-mono text-sm tabular-nums">{formatWalletAmount(transaction.amountPaise)}</p>
              </li>
            ))}
          </ul>
        )}
      </CreatorPanel>
    </div>
  );
}
