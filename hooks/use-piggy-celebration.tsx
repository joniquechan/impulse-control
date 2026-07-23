"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import confetti from "canvas-confetti";

type PiggyCelebrationContextValue = {
  celebrate: (amountCents?: number) => void;
  bounceKey: number;
  lastAmountCents: number;
  reducedMotion: boolean;
};

const PiggyCelebrationContext = createContext<PiggyCelebrationContextValue | null>(
  null,
);

export function PiggyCelebrationProvider({ children }: { children: ReactNode }) {
  const [bounceKey, setBounceKey] = useState(0);
  const [lastAmountCents, setLastAmountCents] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const celebrate = useCallback(
    (amountCents = 0) => {
      setLastAmountCents(amountCents);
      setBounceKey((k) => k + 1);

      if (!reducedMotion) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.35 },
          colors: ["#5B8A72", "#E8C872", "#F4EFE6", "#2F4A3C"],
        });
      }
    },
    [reducedMotion],
  );

  const value = useMemo(
    () => ({ celebrate, bounceKey, lastAmountCents, reducedMotion }),
    [celebrate, bounceKey, lastAmountCents, reducedMotion],
  );

  return (
    <PiggyCelebrationContext.Provider value={value}>
      {children}
    </PiggyCelebrationContext.Provider>
  );
}

export function usePiggyCelebration() {
  const ctx = useContext(PiggyCelebrationContext);
  if (!ctx) {
    throw new Error("usePiggyCelebration must be used within PiggyCelebrationProvider");
  }
  return ctx;
}
