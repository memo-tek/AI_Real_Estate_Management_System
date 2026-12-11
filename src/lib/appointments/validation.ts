import { z } from "zod";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const appointmentFormSchema = z.object({
  lead_id: z.string().uuid("يرجى اختيار العميل المحتمل."),
  property_id: z.string().uuid("يرجى اختيار العقار المطلوب للمعاينة."),
  scheduled_date: z
    .string()
    .trim()
    .min(1, "يرجى تحديد تاريخ الموعد.")
    .refine(isValidCalendarDate, "صيغة تاريخ الموعد غير صحيحة."),
  scheduled_time: z
    .string()
    .trim()
    .min(1, "يرجى تحديد وقت الموعد.")
    .regex(TIME_RE, "صيغة وقت الموعد غير صحيحة (HH:MM)."),
  scheduled_at: z.string().trim().optional(),
  status: z
    .string()
    .trim()
    .min(1, "يرجى اختيار حالة الموعد.")
    .max(60, "قيمة الحالة غير صالحة."),
  notes: z.string().trim().max(4000, "الملاحظات طويلة جدًا."),
});

export type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;

export const appointmentQuickUpdateSchema = z.object({
  status: z
    .string()
    .trim()
    .min(1, "يرجى اختيار حالة الموعد.")
    .max(60, "قيمة الحالة غير صالحة."),
  notes: z.string().trim().max(4000, "الملاحظات طويلة جدًا."),
});

/**
 * Resolves a valid ISO timestamp from client-provided ISO or date+time fallback.
 */
export function resolveScheduledAtIso(
  scheduledDate: string,
  scheduledTime: string,
  clientScheduledAt?: string
): string | null {
  if (clientScheduledAt) {
    const parsedClient = new Date(clientScheduledAt);
    if (!Number.isNaN(parsedClient.getTime())) {
      return parsedClient.toISOString();
    }
  }

  const fallback = new Date(`${scheduledDate}T${scheduledTime}:00`);
  if (Number.isNaN(fallback.getTime())) {
    return null;
  }
  return fallback.toISOString();
}
