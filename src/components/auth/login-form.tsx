"use client";

import { useActionState, useState } from "react";
import { AlertCircle, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { loginAction, type LoginActionState } from "@/app/login/actions";
import { Button, Card, CardContent, FormField, Input } from "@/components/ui";

interface LoginFormProps {
  initialError?: string | null;
  redirectTo?: string;
}

export function LoginForm({ initialError = null, redirectTo }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState<
    LoginActionState,
    FormData
  >(loginAction, { error: initialError });

  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const displayedError = clientError ?? state.error;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      event.preventDefault();
      setClientError("يرجى إدخال بريد إلكتروني صحيح.");
      return;
    }

    if (password.length < 6) {
      event.preventDefault();
      setClientError("كلمة المرور يجب أن لا تقل عن 6 أحرف.");
      return;
    }

    setClientError(null);
  }

  return (
    <Card>
      <CardContent className="pt-6 space-y-5">
        <div className="rounded-xl border border-royal-100 bg-royal-50/70 p-3.5 text-xs text-royal-800 flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-royal-600 shrink-0 mt-0.5" />
          <span>
            الدخول مقتصر على مسؤول النظام المصرح له فقط. يتم التحقق من الصلاحية على الخادم قبل فتح لوحة التحكم.
          </span>
        </div>

        {displayedError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
            <span>{displayedError}</span>
          </div>
        ) : null}

        <form action={formAction} onSubmit={handleSubmit} className="space-y-4" noValidate>
          {redirectTo ? (
            <input type="hidden" name="redirectTo" value={redirectTo} />
          ) : null}

          <FormField label="البريد الإلكتروني" htmlFor="login-email" required>
            <div className="relative">
              <Mail className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                dir="ltr"
                placeholder="admin@company.com"
                className="pr-10 text-left"
                required
                disabled={isPending}
                onChange={() => {
                  if (clientError) setClientError(null);
                }}
              />
            </div>
          </FormField>

          <FormField label="كلمة المرور" htmlFor="login-password" required>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                dir="ltr"
                placeholder="••••••••"
                className="pr-10 pl-10 text-left"
                required
                disabled={isPending}
                onChange={() => {
                  if (clientError) setClientError(null);
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </FormField>

          <Button type="submit" className="w-full" loading={isPending}>
            {isPending ? "جاري التحقق وتسجيل الدخول..." : "تسجيل الدخول"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
