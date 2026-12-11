"use client";

import { useFormStatus } from "react-dom";
import { Loader2, LogOut } from "lucide-react";
import { logoutAction } from "@/app/auth/actions";
import { cn } from "@/lib/utils";

interface LogoutButtonProps {
  variant?: "sidebar" | "sidebar-compact" | "topbar";
  className?: string;
}

function LogoutSubmitButton({
  variant = "sidebar",
  className,
}: LogoutButtonProps) {
  const { pending } = useFormStatus();

  if (variant === "sidebar-compact") {
    return (
      <button
        type="submit"
        disabled={pending}
        title="تسجيل الخروج"
        aria-label="تسجيل الخروج"
        className={cn(
          "flex h-10 w-full items-center justify-center rounded-xl bg-navy-800 text-slate-300 transition-colors hover:bg-red-600/90 hover:text-white disabled:opacity-60 cursor-pointer",
          className
        )}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LogOut className="h-4 w-4" />
        )}
      </button>
    );
  }

  if (variant === "topbar") {
    return (
      <button
        type="submit"
        disabled={pending}
        aria-label="تسجيل الخروج"
        title="تسجيل الخروج"
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 cursor-pointer",
          className
        )}
      >
        {pending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <LogOut className="h-3.5 w-3.5" />
        )}
        <span className="hidden sm:inline">خروج</span>
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "flex w-full items-center justify-center gap-1.5 rounded-lg bg-navy-700/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-red-600/90 hover:text-white disabled:opacity-60 cursor-pointer",
        className
      )}
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <LogOut className="h-3.5 w-3.5" />
      )}
      <span>{pending ? "جاري الخروج..." : "تسجيل الخروج"}</span>
    </button>
  );
}

export function LogoutButton(props: LogoutButtonProps) {
  return (
    <form action={logoutAction}>
      <LogoutSubmitButton {...props} />
    </form>
  );
}
