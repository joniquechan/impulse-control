"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

/** Sync next-themes when profile.theme changes from the server. */
export function ThemeSync({ theme }: { theme: string }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(theme);
  }, [theme, setTheme]);

  return null;
}
