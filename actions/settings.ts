"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CURRENCIES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { ALLOWED_TIMEZONES } from "@/lib/timezones";
import type { Currency } from "@/lib/constants";
import type { ThemePreference } from "@/types/database";

export type SettingsResult = { error?: string; success?: boolean };

const settingsSchema = z.object({
  displayName: z.string().trim().max(80).optional().nullable(),
  currency: z.enum(CURRENCIES.map((c) => c.value) as [Currency, ...Currency[]]),
  theme: z.enum(["system", "light", "dark"]),
  timezone: z.enum(ALLOWED_TIMEZONES),
});

export async function updateSettings(input: {
  displayName?: string | null;
  currency: Currency;
  theme: ThemePreference;
  timezone: string;
}): Promise<SettingsResult> {
  try {
    const parsed = settingsSchema.parse(input);
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Unauthorized" };

    const { data, error } = await supabase
      .from("profiles")
      .update({
        display_name: parsed.displayName || null,
        currency: parsed.currency,
        theme: parsed.theme,
        timezone: parsed.timezone,
      })
      .eq("id", user.id)
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Profile not found. Try signing out and back in." };

    revalidatePath("/", "layout");
    return { success: true };
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid input" };
    }
    return {
      error: e instanceof Error ? e.message : "Failed to update settings",
    };
  }
}

export async function deleteAccount(): Promise<SettingsResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const steps: { label: string; error: string | null }[] = [];

  {
    const { error } = await supabase
      .from("user_achievements")
      .delete()
      .eq("user_id", user.id);
    steps.push({ label: "achievements", error: error?.message ?? null });
  }
  {
    const { error } = await supabase.from("goals").delete().eq("user_id", user.id);
    steps.push({ label: "goals", error: error?.message ?? null });
  }
  {
    const { error } = await supabase.from("entries").delete().eq("user_id", user.id);
    steps.push({ label: "entries", error: error?.message ?? null });
  }
  {
    const { data, error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", user.id)
      .select("id")
      .maybeSingle();
    if (error) steps.push({ label: "profile", error: error.message });
    else if (!data) {
      steps.push({
        label: "profile",
        error:
          "Could not delete profile (missing DELETE policy?). Re-run supabase/schema.sql.",
      });
    } else {
      steps.push({ label: "profile", error: null });
    }
  }

  const failed = steps.filter((s) => s.error);
  if (failed.length) {
    return {
      error: `Partial delete failed (${failed.map((f) => f.label).join(", ")}): ${failed[0]?.error}`,
    };
  }

  await supabase.auth.signOut();
  redirect("/");
}
