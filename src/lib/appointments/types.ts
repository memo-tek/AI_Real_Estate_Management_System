import type { BadgeVariant } from "@/components/ui";

export const APPOINTMENT_STATUS_OPTIONS = [
  { value: "pending", label: "قيد الانتظار" },
  { value: "confirmed", label: "مؤكد" },
  { value: "scheduled", label: "مجدول" },
  { value: "completed", label: "مكتمل" },
  { value: "cancelled", label: "ملغي" },
  { value: "no_show", label: "لم يحضر" },
] as const;

export const APPOINTMENT_TIMEFRAME_OPTIONS = [
  { value: "all", label: "كل الأوقات" },
  { value: "upcoming", label: "المواعيد القادمة" },
  { value: "today", label: "مواعيد اليوم" },
  { value: "past", label: "المواعيد السابقة" },
] as const;

export const APPOINTMENT_SORT_OPTIONS = [
  { value: "scheduled_desc", label: "الموعد: الأحدث أولًا" },
  { value: "scheduled_asc", label: "الموعد: الأقدم / الأقرب" },
  { value: "newest", label: "تاريخ الإنشاء: الأحدث" },
  { value: "oldest", label: "تاريخ الإنشاء: الأقدم" },
] as const;

export type AppointmentSortKey =
  (typeof APPOINTMENT_SORT_OPTIONS)[number]["value"];

export type AppointmentTimeframe =
  (typeof APPOINTMENT_TIMEFRAME_OPTIONS)[number]["value"];

export interface AppointmentRow {
  id: string;
  lead_id: string;
  property_id: string;
  scheduled_at: string;
  status: string;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AppointmentLeadOption {
  id: string;
  full_name: string;
  phone: string;
  status: string;
}

export interface AppointmentPropertyOption {
  id: string;
  title: string;
  city: string | null;
  neighborhood: string | null;
  status: string;
  listing_type: string;
  price: number | null;
}

export interface AppointmentWithRelations extends AppointmentRow {
  lead: AppointmentLeadOption | null;
  property: AppointmentPropertyOption | null;
}

export interface AppointmentQueryFilters {
  q?: string;
  status?: string;
  timeframe?: AppointmentTimeframe;
  lead_id?: string;
  property_id?: string;
  sort?: AppointmentSortKey;
  page?: number;
  pageSize?: number;
}

export interface AppointmentStats {
  total: number;
  pendingCount: number;
  todayCount: number;
  completedCount: number;
}

export function getAppointmentStatusLabel(status: string): string {
  return (
    APPOINTMENT_STATUS_OPTIONS.find((opt) => opt.value === status)?.label ??
    status
  );
}

export function getAppointmentStatusBadgeVariant(
  status: string
): BadgeVariant {
  switch (status) {
    case "pending":
      return "warning";
    case "confirmed":
    case "scheduled":
      return "primary";
    case "completed":
      return "success";
    case "cancelled":
    case "no_show":
      return "danger";
    default:
      return "default";
  }
}
