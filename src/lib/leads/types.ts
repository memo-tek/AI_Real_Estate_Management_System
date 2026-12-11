import type { BadgeVariant } from "@/components/ui";

export const LEAD_STATUS_OPTIONS = [
  { value: "new", label: "جديد" },
  { value: "contacted", label: "تم التواصل" },
  { value: "qualified", label: "مؤهل" },
  { value: "viewing", label: "معاينة مجدولة" },
  { value: "negotiation", label: "قيد التفاوض" },
  { value: "won", label: "صفقة مغلقة" },
  { value: "lost", label: "غير مهتم" },
] as const;

export const LEAD_SOURCE_OPTIONS = [
  { value: "chatbot", label: "المساعد الذكي" },
  { value: "website", label: "الموقع الإلكتروني" },
  { value: "whatsapp", label: "واتساب" },
  { value: "phone", label: "اتصال هاتفي" },
  { value: "social", label: "تواصل اجتماعي" },
  { value: "referral", label: "توصية / إحالة" },
  { value: "walk_in", label: "زيارة مباشرة" },
  { value: "other", label: "أخرى" },
] as const;

export const LEAD_SORT_OPTIONS = [
  { value: "newest", label: "الأحدث أولًا" },
  { value: "oldest", label: "الأقدم أولًا" },
  { value: "budget_desc", label: "الميزانية: الأعلى أولًا" },
  { value: "budget_asc", label: "الميزانية: الأقل أولًا" },
  { value: "name_asc", label: "الاسم: أ - ي" },
] as const;

export type LeadSortKey = (typeof LEAD_SORT_OPTIONS)[number]["value"];

export interface LeadRow {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  budget_min: number | null;
  budget_max: number | null;
  preferred_property_type: string | null;
  preferred_listing_type: string | null;
  preferred_city: string | null;
  preferred_neighborhood: string | null;
  source: string | null;
  status: string;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface LeadQueryFilters {
  q?: string;
  status?: string;
  source?: string;
  preferred_property_type?: string;
  sort?: LeadSortKey;
  page?: number;
  pageSize?: number;
}

export interface LeadStats {
  total: number;
  newCount: number;
  activeCount: number;
  wonCount: number;
}

export function getLeadStatusLabel(status: string): string {
  return (
    LEAD_STATUS_OPTIONS.find((opt) => opt.value === status)?.label ?? status
  );
}

export function getLeadSourceLabel(source: string | null): string {
  if (!source) return "غير محدد";
  return (
    LEAD_SOURCE_OPTIONS.find((opt) => opt.value === source)?.label ?? source
  );
}

export function getLeadStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "new":
      return "primary";
    case "contacted":
    case "viewing":
      return "navy";
    case "qualified":
    case "negotiation":
      return "warning";
    case "won":
      return "success";
    case "lost":
      return "danger";
    default:
      return "default";
  }
}
