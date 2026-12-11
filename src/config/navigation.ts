import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  CalendarClock,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: LucideIcon;
  group: "core" | "intelligence";
  accent?: "royal" | "emerald";
  badge?: string;
}

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "نظرة عامة",
    description: "ملخص الأداء العقاري والمؤشرات الرئيسية",
    href: "/dashboard",
    icon: LayoutDashboard,
    group: "core",
    accent: "royal",
  },
  {
    id: "properties",
    label: "العقارات",
    description: "إدارة الوحدات العقارية والصور والأسعار",
    href: "/dashboard/properties",
    icon: Building2,
    group: "core",
    accent: "royal",
  },
  {
    id: "leads",
    label: "العملاء المحتملون",
    description: "متابعة طلبات الشراء والاستفسارات",
    href: "/dashboard/leads",
    icon: Users,
    group: "core",
    accent: "royal",
  },
  {
    id: "appointments",
    label: "المواعيد والمعاينات",
    description: "جدولة المعاينات ومتابعة الزيارات الميدانية",
    href: "/dashboard/appointments",
    icon: CalendarClock,
    group: "core",
    accent: "royal",
  },
  {
    id: "analytics",
    label: "التحليلات والتقارير",
    description: "مؤشرات المبيعات وأداء المحفظة العقارية",
    href: "/dashboard/analytics",
    icon: BarChart3,
    group: "intelligence",
    accent: "royal",
  },
  {
    id: "ai-activity",
    label: "مركز نشاط الذكاء الاصطناعي",
    description: "متابعة المهام الذكية وتنبيهات المتابعة",
    href: "/dashboard/ai-activity",
    icon: Sparkles,
    group: "intelligence",
    accent: "emerald",
    badge: "AI",
  },
  {
    id: "settings",
    label: "الإعدادات",
    description: "إعدادات الحساب وتفضيلات مساحة العمل",
    href: "/dashboard/settings",
    icon: Settings,
    group: "intelligence",
    accent: "royal",
  },
];

export function getRouteMeta(pathname: string): NavItem {
  const exact = DASHBOARD_NAV_ITEMS.find((item) => item.href === pathname);
  if (exact) return exact;

  const nested = DASHBOARD_NAV_ITEMS.find(
    (item) => item.href !== "/dashboard" && pathname.startsWith(item.href)
  );
  return nested ?? DASHBOARD_NAV_ITEMS[0];
}
