"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { useCountUp } from "@/hooks/use-count-up";
import { usePiggyCelebration } from "@/hooks/use-piggy-celebration";
import { formatMoney } from "@/lib/money";
import type { Currency } from "@/lib/constants";
import { PigIllustration } from "@/components/piggy-bank/pig-illustration";

type PiggyBankHeroProps = {
  totalSavedCents: number;
  currency: Currency;
};

export function PiggyBankHero({ totalSavedCents, currency }: PiggyBankHeroProps) {
  const { bounceKey, lastAmountCents, reducedMotion } = usePiggyCelebration();
  const display = useCountUp(totalSavedCents, reducedMotion ? 0 : 700);
  const [coins, setCoins] = useState<{ id: number; x: number }[]>([]);

  useEffect(() => {
    if (bounceKey === 0 || reducedMotion) return;
    const batch = Array.from({ length: 5 }, (_, i) => ({
      id: bounceKey * 10 + i,
      x: -40 + i * 20,
    }));
    setCoins(batch);
    const timer = setTimeout(() => setCoins([]), 900);
    return () => clearTimeout(timer);
  }, [bounceKey, reducedMotion]);

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col items-center text-center">
      <motion.div
        key={bounceKey}
        initial={bounceKey === 0 || reducedMotion ? false : { y: 0, scale: 1 }}
        animate={
          bounceKey === 0 || reducedMotion
            ? { y: 0, scale: 1 }
            : { y: [0, -18, 0, -8, 0], scale: [1, 1.06, 1, 1.03, 1] }
        }
        transition={{ duration: reducedMotion ? 0 : 0.65, ease: "easeOut" }}
        className="relative"
      >
        <PigIllustration className="h-44 w-44 sm:h-52 sm:w-52" />
        <AnimatePresence>
          {coins.map((coin) => (
            <motion.div
              key={coin.id}
              initial={{ opacity: 0, y: -60, x: coin.x, scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: 40, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeIn" }}
              className="pointer-events-none absolute left-1/2 top-0"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground shadow">
                {currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$"}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>

      <p className="mt-6 text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Total Saved
      </p>
      <p
        className="mt-2 font-display text-5xl font-semibold tracking-tight text-foreground sm:text-6xl"
        aria-live="polite"
      >
        {formatMoney(display, currency)}
      </p>
      {bounceKey > 0 && lastAmountCents > 0 && (
        <motion.p
          key={`gain-${bounceKey}`}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 text-sm font-medium text-primary"
        >
          +{formatMoney(lastAmountCents, currency)} resisted
        </motion.p>
      )}
    </div>
  );
}
