"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ADMIN_UID,
  AUTH_ERROR_MESSAGES,
  getSafeRedirectPath,
} from "@/lib/auth/constants";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "يرجى إدخال البريد الإلكتروني.")
    .email("صيغة البريد الإلكتروني غير صحيحة."),
  password: z
    .string()
    .min(6, "كلمة المرور يجب أن لا تقل عن 6 أحرف."),
  redirectTo: z.string().optional(),
});

export interface LoginActionState {
  error: string | null;
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo:
      typeof formData.get("redirectTo") === "string"
        ? formData.get("redirectTo")
        : undefined,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return { error: firstIssue ?? AUTH_ERROR_MESSAGES.missing };
  }

  const { email, password, redirectTo } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.status === 429) {
      return { error: AUTH_ERROR_MESSAGES["rate-limited"] };
    }
    return { error: AUTH_ERROR_MESSAGES.invalid };
  }

  const user = data.user;
  if (!user || user.id !== ADMIN_UID) {
    await supabase.auth.signOut().catch(() => undefined);
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return { error: AUTH_ERROR_MESSAGES.unauthorized };
  }

  revalidatePath("/", "layout");
  redirect(getSafeRedirectPath(redirectTo));
}
