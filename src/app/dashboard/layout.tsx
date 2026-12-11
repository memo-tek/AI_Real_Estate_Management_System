import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/require-admin";

async function ProtectedDashboard({ children }: { children: ReactNode }) {
  const { user } = await requireAdmin();

  return (
    <DashboardShell userEmail={user.email ?? undefined}>
      {children}
    </DashboardShell>
  );
}

function DashboardLoadingFallback() {
  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden lg:block w-[272px] shrink-0 bg-navy-900 border-l border-navy-800 p-4 space-y-4">
        <Skeleton className="h-12 w-full bg-navy-800" />
        <Skeleton className="h-9 w-full bg-navy-800" />
        <Skeleton className="h-9 w-full bg-navy-800" />
        <Skeleton className="h-9 w-full bg-navy-800" />
      </div>
      <div className="flex-1 flex flex-col">
        <div className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-52" />
        </div>
        <div className="p-6 space-y-6 max-w-[1440px] w-full mx-auto">
          <Skeleton className="h-12 w-72" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardLoadingFallback />}>
      <ProtectedDashboard>{children}</ProtectedDashboard>
    </Suspense>
  );
}
