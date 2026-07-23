"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Flag,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  Trophy,
} from "lucide-react";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/history", label: "History", icon: History },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/goals", label: "Goals", icon: Flag },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav({ displayName }: { displayName?: string | null }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="font-display text-lg font-semibold tracking-tight">
          Impulse Control
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => {
            const active = pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {displayName ? (
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {displayName}
            </span>
          ) : null}
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="icon" aria-label="Log out">
              <LogOut className="size-4" />
            </Button>
          </form>
        </div>
      </div>

      <nav
        className="flex gap-1 overflow-x-auto border-t border-border/50 px-2 py-2 md:hidden"
        aria-label="Mobile"
      >
        {links.map((link) => {
          const active = pathname.startsWith(link.href);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium",
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
