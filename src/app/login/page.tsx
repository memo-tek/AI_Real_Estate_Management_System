import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Building2 } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Badge, Card, CardContent, Skeleton } from "@/components/ui";
import { getAuthErrorMessage, getSafeRedirectPath } from "@/lib/auth/constants";
import { getAuthenticatedAdmin } from "@/lib/auth/require-admin";

interface LoginPageProps {
  searchParams: Promise<{ error?: string; redirectTo?: string }>;
}

async function LoginGate({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const auth = await getAuthenticatedAdmin();

  if (auth.status === "authorized") {
    redirect(getSafeRedirectPath(params.redirectTo));
  }

  const initialError =
    getAuthErrorMessage(params.error) ??
    (auth.status === "unauthorized"
      ? getAuthErrorMessage("unauthorized")
      : null);

  return (
    <LoginForm
      initialError={initialError}
      redirectTo={getSafeRedirectPath(params.redirectTo)}
    />
  );
}

function LoginFormSkeleton() {
  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
      </CardContent>
    </Card>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-6 animate-fade-in-up">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-white shadow-lg shadow-navy-900/20 ring-1 ring-white/15">
            <Building2 className="h-7 w-7 text-royal-400" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                عقاري برو
              </h1>
              <Badge variant="navy" dot>
                دخول الإدارة
              </Badge>
            </div>
            <p className="text-sm text-slate-500">
              تسجيل الدخول إلى لوحة إدارة العقارات
            </p>
          </div>
        </div>

        <Suspense fallback={<LoginFormSkeleton />}>
          <LoginGate searchParams={searchParams} />
        </Suspense>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-600 hover:text-royal-700"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
