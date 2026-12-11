import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { ADMIN_UID } from "@/lib/auth/constants";
import { createClient } from "@/lib/supabase/server";

export type AdminAuthResult =
  | {
      status: "authorized";
      user: User;
      supabase: Awaited<ReturnType<typeof createClient>>;
    }
  | {
      status: "unauthenticated" | "unauthorized";
      user: null;
      supabase: Awaited<ReturnType<typeof createClient>>;
    };

export async function getAuthenticatedAdmin(): Promise<AdminAuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { status: "unauthenticated", user: null, supabase };
  }

  if (user.id !== ADMIN_UID) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return { status: "unauthorized", user: null, supabase };
  }

  return { status: "authorized", user, supabase };
}

export async function requireAdmin(): Promise<{
  user: User;
  supabase: Awaited<ReturnType<typeof createClient>>;
}> {
  const auth = await getAuthenticatedAdmin();

  if (auth.status === "unauthenticated") {
    redirect("/login");
  }

  if (auth.status !== "authorized") {
    redirect("/login?error=unauthorized");
  }

  return { user: auth.user, supabase: auth.supabase };
}
