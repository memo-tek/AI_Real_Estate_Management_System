export const ADMIN_UID = "9801267c-5b7d-473e-8f96-414442638b0a" as const;

export const AUTH_ERROR_MESSAGES: Record<string, string> = {
  missing: "يرجى إدخال البريد الإلكتروني وكلمة المرور.",
  invalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  unauthorized: "هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة.",
  "session-expired": "انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.",
  "rate-limited": "محاولات تسجيل دخول متكررة. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى.",
  "server-error": "تعذر إتمام تسجيل الدخول حاليًا. يرجى المحاولة لاحقًا.",
};

export function getAuthErrorMessage(code?: string | null): string | null {
  if (!code) return null;
  return AUTH_ERROR_MESSAGES[code] ?? null;
}

export function getSafeRedirectPath(target?: string | null): string {
  if (!target) return "/dashboard";
  const trimmed = target.trim();
  if (!trimmed.startsWith("/dashboard")) return "/dashboard";
  if (trimmed.startsWith("//")) return "/dashboard";
  return trimmed;
}
