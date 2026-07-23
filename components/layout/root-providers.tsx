"use client";

import { ThemeProvider } from "@/components/layout/theme-provider";
import { AppToaster } from "@/components/layout/app-toaster";

export function RootProviders({
  children,
  defaultTheme = "system",
}: {
  children: React.ReactNode;
  defaultTheme?: string;
}) {
  return (
    <ThemeProvider defaultTheme={defaultTheme}>
      {children}
      <AppToaster />
    </ThemeProvider>
  );
}
