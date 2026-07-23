import { formatMoney } from "@/lib/money";
import type { Currency } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function MoneyText({
  cents,
  currency,
  className,
}: {
  cents: number;
  currency: Currency;
  className?: string;
}) {
  return (
    <span className={cn("tabular-nums", className)}>
      {formatMoney(cents, currency)}
    </span>
  );
}
