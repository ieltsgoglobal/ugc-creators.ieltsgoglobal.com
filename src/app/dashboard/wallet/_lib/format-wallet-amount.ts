const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatWalletAmount(amountPaise: number) {
  return currency.format(amountPaise / 100);
}
