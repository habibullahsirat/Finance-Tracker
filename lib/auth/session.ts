import "server-only";

import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      console.error("Supabase user verification failed", {
        status: error.status ?? "unknown",
      });
      return null;
    }

    return data.user;
  } catch (error) {
    console.error("Supabase user verification failed", {
      errorType: error instanceof Error ? error.name : "unknown",
    });
    return null;
  }
}

export async function requireUser(nextPath = "/dashboard"): Promise<User> {
  const user = await getCurrentUser();
  if (user) return user;

  const query = new URLSearchParams({ next: nextPath });
  if (!isSupabaseConfigured()) query.set("reason", "configuration");
  redirect(`/login?${query.toString()}`);
}

export async function redirectAuthenticatedUser(): Promise<void> {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
}
