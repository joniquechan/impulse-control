"use client";

import { PiggyCelebrationProvider } from "@/hooks/use-piggy-celebration";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <PiggyCelebrationProvider>{children}</PiggyCelebrationProvider>;
}
