"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  appointmentFormSchema,
  appointmentQuickUpdateSchema,
  resolveScheduledAtIso,
} from "@/lib/appointments/validation";
import { toNullableText } from "@/lib/utils";

export interface AppointmentActionResult {
  ok: boolean;
  message: string;
  appointmentId?: string;
}

const uuidSchema = z.string().uuid("معرّف الموعد غير صالح.");

type AdminSupabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

function revalidateAppointmentRoutes() {
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/properties");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/ai-activity");
}

function parseAppointmentFields(formData: FormData) {
  const raw = {
    lead_id: String(formData.get("lead_id") ?? ""),
    property_id: String(formData.get("property_id") ?? ""),
    scheduled_date: String(formData.get("scheduled_date") ?? ""),
    scheduled_time: String(formData.get("scheduled_time") ?? ""),
    scheduled_at:
      typeof formData.get("scheduled_at") === "string"
        ? String(formData.get("scheduled_at"))
        : undefined,
    status: String(formData.get("status") ?? "pending"),
    notes: String(formData.get("notes") ?? ""),
  };

  const parsed = appointmentFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "يرجى مراجعة بيانات الموعد.",
    };
  }

  const v = parsed.data;
  const scheduledAtIso = resolveScheduledAtIso(
    v.scheduled_date,
    v.scheduled_time,
    v.scheduled_at
  );

  if (!scheduledAtIso) {
    return {
      ok: false as const,
      error: "تاريخ أو وقت الموعد غير صالح.",
    };
  }

  return {
    ok: true as const,
    data: {
      lead_id: v.lead_id,
      property_id: v.property_id,
      scheduled_at: scheduledAtIso,
      status: v.status,
      notes: toNullableText(v.notes),
    },
  };
}

async function verifyLinkedEntities(
  supabase: AdminSupabase,
  leadId: string,
  propertyId: string
): Promise<string | null> {
  const [leadRes, propRes] = await Promise.all([
    supabase.from("leads").select("id").eq("id", leadId).maybeSingle(),
    supabase
      .from("properties")
      .select("id")
      .eq("id", propertyId)
      .maybeSingle(),
  ]);

  if (leadRes.error || !leadRes.data) {
    return "العميل المختار غير موجود في قاعدة البيانات.";
  }

  if (propRes.error || !propRes.data) {
    return "العقار المختار غير موجود في قاعدة البيانات.";
  }

  return null;
}

export async function createAppointmentAction(
  formData: FormData
): Promise<AppointmentActionResult> {
  const { supabase } = await requireAdmin();

  const parsed = parseAppointmentFields(formData);
  if (!parsed.ok) {
    return { ok: false, message: parsed.error };
  }

  const linkError = await verifyLinkedEntities(
    supabase,
    parsed.data.lead_id,
    parsed.data.property_id
  );
  if (linkError) {
    return { ok: false, message: linkError };
  }

  const { data, error } = await supabase
    .from("appointments")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: "تعذر جدولة الموعد. يرجى التحقق من البيانات والمحاولة مرة أخرى.",
    };
  }

  revalidateAppointmentRoutes();
  return {
    ok: true,
    message: "تمت جدولة الموعد بنجاح.",
    appointmentId: data.id,
  };
}

export async function updateAppointmentAction(
  formData: FormData
): Promise<AppointmentActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(formData.get("id"));
  if (!idParsed.success) {
    return { ok: false, message: "معرّف الموعد غير صالح." };
  }
  const appointmentId = idParsed.data;

  const parsed = parseAppointmentFields(formData);
  if (!parsed.ok) {
    return { ok: false, message: parsed.error };
  }

  const linkError = await verifyLinkedEntities(
    supabase,
    parsed.data.lead_id,
    parsed.data.property_id
  );
  if (linkError) {
    return { ok: false, message: linkError };
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({
      ...parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", appointmentId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, message: "تعذر تحديث بيانات الموعد." };
  }

  if (!data) {
    return { ok: false, message: "الموعد المطلوب غير موجود." };
  }

  revalidateAppointmentRoutes();
  return {
    ok: true,
    message: "تم تحديث بيانات الموعد بنجاح.",
    appointmentId,
  };
}

export async function updateAppointmentStatusAndNotesAction(
  appointmentIdInput: string,
  status: string,
  notes: string
): Promise<AppointmentActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(appointmentIdInput);
  if (!idParsed.success) {
    return { ok: false, message: "معرّف الموعد غير صالح." };
  }

  const parsed = appointmentQuickUpdateSchema.safeParse({ status, notes });
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "يرجى مراجعة الحالة والملاحظات.",
    };
  }

  const { data, error } = await supabase
    .from("appointments")
    .update({
      status: parsed.data.status,
      notes: toNullableText(parsed.data.notes),
      updated_at: new Date().toISOString(),
    })
    .eq("id", idParsed.data)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, message: "تعذر تحديث حالة الموعد والملاحظات." };
  }

  if (!data) {
    return { ok: false, message: "الموعد المطلوب غير موجود." };
  }

  revalidateAppointmentRoutes();
  return {
    ok: true,
    message: "تم تحديث حالة الموعد وملاحظاته بنجاح.",
    appointmentId: idParsed.data,
  };
}

export async function deleteAppointmentAction(
  appointmentIdInput: string
): Promise<AppointmentActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(appointmentIdInput);
  if (!idParsed.success) {
    return { ok: false, message: "معرّف الموعد غير صالح." };
  }

  const { data, error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", idParsed.data)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, message: "تعذر حذف الموعد." };
  }

  if (!data) {
    return { ok: false, message: "الموعد المطلوب غير موجود أو تم حذفه مسبقًا." };
  }

  revalidateAppointmentRoutes();
  return { ok: true, message: "تم حذف الموعد بنجاح." };
}
