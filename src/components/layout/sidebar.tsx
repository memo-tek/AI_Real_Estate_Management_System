"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  Building2,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  X,
} from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { DASHBOARD_NAV_ITEMS, type NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userEmail?: string;
}

function SidebarNavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const isEmerald = item.accent === "emerald";

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
        collapsed && "justify-center px-2",
        active
          ? isEmerald
            ? "bg-emerald-500/15 text-white border border-emerald-500/30 shadow-xs"
            : "bg-royal-600/20 text-white border border-royal-500/35 shadow-xs"
          : "text-slate-300 border border-transparent hover:bg-navy-800/90 hover:text-white"
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute right-0 top-2 bottom-2 w-1 rounded-l-full",
            isEmerald ? "bg-emerald-400" : "bg-royal-500"
          )}
        />
      ) : null}

      <Icon
        className={cn(
          "h-[18px] w-[18px] shrink-0 transition-colors",
          active
            ? isEmerald
              ? "text-emerald-400"
              : "text-royal-400"
            : "text-slate-400 group-hover:text-slate-200"
        )}
      />

      {!collapsed ? (
        <>
          <span className="truncate flex-1">{item.label}</span>
          {item.badge ? (
            <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
              {item.badge}
            </span>
          ) : null}
        </>
      ) : null}
    </Link>
  );
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userEmail,
}: SidebarProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!mobileOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseMobile();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const coreItems = DASHBOARD_NAV_ITEMS.filter((i) => i.group === "core");
  const intelligenceItems = DASHBOARD_NAV_ITEMS.filter(
    (i) => i.group === "intelligence"
  );

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname.startsWith(`${href}/`);

  const sidebarContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-navy-900 text-slate-100 select-none relative overflow-hidden">
        {/* Subtle atmospheric royal-blue glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-52 w-52 rounded-full bg-royal-600/15 blur-3xl"
        />

        {/* Brand header */}
        <div
          className={cn(
            "relative flex h-16 items-center border-b border-navy-700/80 px-4",
            isCompact ? "justify-center" : "justify-between"
          )}
        >
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-royal-500 to-royal-700 text-white shadow-md shadow-royal-950/50 ring-1 ring-white/15">
              <Building2 className="h-5 w-5" />
            </div>
            {!isCompact ? (
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-white truncate">
                    عقاري برو
                  </span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400 ring-4 ring-emerald-400/15" />
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  إدارة العقارات الذكية
                </p>
              </div>
            ) : null}
          </Link>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="إغلاق القائمة الجانبية"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-navy-800 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          ) : !isCompact ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="طي القائمة الجانبية"
              title="طي القائمة الجانبية"
              className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-navy-800 hover:text-white cursor-pointer"
            >
              <PanelRightClose className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Expand button when collapsed on desktop */}
        {isCompact ? (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="توسيع القائمة الجانبية"
              title="توسيع القائمة الجانبية"
              className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-navy-800 hover:text-white cursor-pointer"
            >
              <PanelRightOpen className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Navigation sections */}
        <nav
          aria-label="التنقل الرئيسي"
          className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
        >
          <div className="space-y-1.5">
            {!isCompact ? (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                إدارة الأعمال
              </p>
            ) : null}
            <div className="space-y-1">
              {coreItems.map((item) => (
                <SidebarNavLink
                  key={item.id}
                  item={item}
                  active={isActive(item.href)}
                  collapsed={isCompact}
                  onNavigate={onCloseMobile}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            {!isCompact ? (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                التحليلات والنظام
              </p>
            ) : (
              <div className="mx-3 border-t border-navy-700/80" />
            )}
            <div className="space-y-1">
              {intelligenceItems.map((item) => (
                <SidebarNavLink
                  key={item.id}
                  item={item}
                  active={isActive(item.href)}
                  collapsed={isCompact}
                  onNavigate={onCloseMobile}
                />
              ))}
            </div>
          </div>
        </nav>

        {/* Bottom Authenticated Admin Footer */}
        <div className="border-t border-navy-700/80 p-3">
          {!isCompact ? (
            <div className="rounded-xl border border-navy-700/80 bg-navy-800/75 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 min-w-0">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span className="truncate">مدير النظام</span>
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 shrink-0">
                  متصل
                </span>
              </div>
              {userEmail ? (
                <p
                  dir="ltr"
                  className="text-[11px] text-slate-400 truncate text-right"
                  title={userEmail}
                >
                  {userEmail}
                </p>
              ) : null}
              <LogoutButton variant="sidebar" />
            </div>
          ) : (
            <LogoutButton variant="sidebar-compact" />
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 border-l border-navy-800 transition-[width] duration-300 ease-out",
          collapsed ? "w-[84px]" : "w-[272px]"
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over RTL Drawer */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden transition-opacity duration-200",
          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        )}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-navy-950/60 backdrop-blur-xs"
          onClick={onCloseMobile}
        />
        <aside
          className={cn(
            "fixed inset-y-0 right-0 z-10 w-[280px] max-w-[85vw] shadow-2xl transition-transform duration-300 ease-out",
            mobileOpen ? "translate-x-0" : "translate-x-full"
          )}
        >
          {sidebarContent(true)}
        </aside>
      </div>
    </>
  );
}
