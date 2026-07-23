import { CURRENCIES, type Currency } from "@/lib/constants";

export function dollarsToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function centsToDollars(cents: number): number {
  return cents / 100;
}

export function formatMoney(
  cents: number,
  currency: Currency = "USD",
  options?: { compact?: boolean },
): string {
  const value = centsToDollars(cents);
  const formatted = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: options?.compact && Math.abs(value) >= 1000 ? 0 : 2,
    minimumFractionDigits: options?.compact && Math.abs(value) >= 1000 ? 0 : 2,
  }).format(value);

  return formatted;
}

export function currencySymbol(currency: Currency): string {
  return CURRENCIES.find((c) => c.value === currency)?.symbol ?? "$";
}

export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number.parseFloat(cleaned);
  if (Number.isNaN(value) || value < 0) return null;
  return dollarsToCents(value);
}
