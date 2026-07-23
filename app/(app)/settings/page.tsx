import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/settings/settings-form";
import { PageHeader } from "@/components/shared/page-header";
import { getProfile } from "@/lib/data";

export default async function SettingsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Theme, currency, profile, and account."
      />
      <SettingsForm profile={profile} />
    </div>
  );
}
