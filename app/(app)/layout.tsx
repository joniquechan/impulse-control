import { AppNav } from "@/components/layout/app-nav";
import { AppProviders } from "@/components/layout/app-providers";
import { ThemeSync } from "@/components/layout/theme-sync";
import { getProfile } from "@/lib/data";
import { redirect } from "next/navigation";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  return (
    <AppProviders>
      <ThemeSync theme={profile.theme} />
      <div className="min-h-screen">
        <AppNav displayName={profile.display_name} />
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </AppProviders>
  );
}
