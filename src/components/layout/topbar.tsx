"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Plus, Search, Sparkles, UserCircle2 } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { getRouteMeta } from "@/config/navigation";

interface TopbarProps {
  onOpenMobileMenu: () => void;
  userEmail?: string;
}

export function Topbar({ onOpenMobileMenu, userEmail }: TopbarProps) {
  const pathname = usePathname();
  const routeMeta = getRouteMeta(pathname);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Right side (RTL start): Mobile menu + active section */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="فتح القائمة الجانبية"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>لوحة التحكم</span>
              <span>/</span>
              <span className="font-medium text-royal-600 truncate">
                {routeMeta.label}
              </span>
            </div>
            <p className="text-sm font-bold text-slate-900 truncate">
              {routeMeta.label}
            </p>
          </div>
        </div>

        {/* Center/Left tools */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Quick Search Shell */}
          <div className="relative hidden md:block w-64 lg:w-72">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="بحث سريع في لوحة التحكم"
              placeholder="ابحث عن عقار، عميل، أو موعد..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pr-9 pl-3 text-xs text-slate-800 placeholder:text-slate-400 transition-colors focus:border-royal-600 focus:bg-white focus:outline-none focus:ring-3 focus:ring-royal-500/15"
            />
          </div>

          {/* AI Activity Quick Pill */}
          <Link
            href="/dashboard/ai-activity"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100/70"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>نشاط AI</span>
          </Link>

          {/* Primary Quick Action */}
          <Link
            href="/dashboard/properties"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-royal-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-royal-700"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">إضافة عقار</span>
          </Link>

          {/* Notifications button */}
          <Link
            href="/dashboard/ai-activity"
            aria-label="التنبيهات ونشاط النظام"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Bell className="h-4 w-4" />
          </Link>

          {/* Authenticated Admin Chip + Logout */}
          <Link
            href="/dashboard/settings"
            title={userEmail || "إعدادات الحساب"}
            className="hidden lg:flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 max-w-[190px]"
          >
            <UserCircle2 className="h-5 w-5 text-royal-600 shrink-0" />
            <span dir="ltr" className="truncate">
              {userEmail || "المسؤول"}
            </span>
          </Link>

          <LogoutButton variant="topbar" />
        </div>
      </div>
    </header>
  );
}
