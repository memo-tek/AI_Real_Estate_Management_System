"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { leadFormSchema } from "@/lib/leads/validation";
import { toNullableNumeric, toNullableText } from "@/lib/utils";

export interface LeadActionResult {
  ok: boolean;
  message: string;
  leadId?: string;
}

const uuidSchema = z.string().uuid("معرّف العميل غير صالح.");

function revalidateLeadRoutes() {
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/analytics");
}

function parseLeadFields(formData: FormData) {
  const raw = {
    full_name: String(formData.get("full_name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    budget_min: String(formData.get("budget_min") ?? ""),
    budget_max: String(formData.get("budget_max") ?? ""),
    preferred_property_type: String(
      formData.get("preferred_property_type") ?? ""
    ),
    preferred_listing_type: String(
      formData.get("preferred_listing_type") ?? ""
    ),
    preferred_city: String(formData.get("preferred_city") ?? ""),
    preferred_neighborhood: String(
      formData.get("preferred_neighborhood") ?? ""
    ),
    source: String(formData.get("source") ?? "chatbot"),
    status: String(formData.get("status") ?? "new"),
    notes: String(formData.get("notes") ?? ""),
  };

  const parsed = leadFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "يرجى مراجعة بيانات العميل.",
    };
  }

  const v = parsed.data;
  return {
    ok: true as const,
    data: {
      full_name: v.full_name,
      phone: v.phone,
      email: toNullableText(v.email),
      budget_min: toNullableNumeric(v.budget_min),
      budget_max: toNullableNumeric(v.budget_max),
      preferred_property_type: toNullableText(v.preferred_property_type),
      preferred_listing_type: toNullableText(v.preferred_listing_type),
      preferred_city: toNullableText(v.preferred_city),
      preferred_neighborhood: toNullableText(v.preferred_neighborhood),
      source: toNullableText(v.source) ?? "chatbot",
      status: v.status,
      notes: toNullableText(v.notes),
    },
  };
}

export async function createLeadAction(
  formData: FormData
): Promise<LeadActionResult> {
  const { supabase } = await requireAdmin();

  const parsed = parseLeadFields(formData);
  if (!parsed.ok) {
    return { ok: false, message: parsed.error };
  }

  const { data, error } = await supabase
    .from("leads")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: "تعذر إضافة العميل المحتمل. يرجى المحاولة مرة أخرى.",
    };
  }

  revalidateLeadRoutes();
  return {
    ok: true,
    message: "تمت إضافة العميل المحتمل بنجاح.",
    leadId: data.id,
  };
}

const quickUpdateSchema = z.object({
  status: z
    .string()
    .trim()
    .min(1, "يرجى تحديد حالة العميل.")
    .max(60, "قيمة الحالة غير صالحة."),
  notes: z.string().trim().max(4000, "الملاحظات طويلة جدًا."),
});

export async function updateLeadAction(
  formData: FormData
): Promise<LeadActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(formData.get("id"));
  if (!idParsed.success) {
    return { ok: false, message: "معرّف العميل غير صالح." };
  }
  const leadId = idParsed.data;

  const parsed = parseLeadFields(formData);
  if (!parsed.ok) {
    return { ok: false, message: parsed.error };
  }

  const { data, error } = await supabase
    .from("leads")
    .update({
      ...parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", leadId)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, message: "تعذر تحديث بيانات العميل." };
  }

  if (!data) {
    return { ok: false, message: "العميل المطلوب غير موجود." };
  }

  revalidateLeadRoutes();
  return {
    ok: true,
    message: "تم تحديث بيانات العميل بنجاح.",
    leadId,
  };
}

export async function updateLeadStatusAndNotesAction(
  leadIdInput: string,
  status: string,
  notes: string
): Promise<LeadActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(leadIdInput);
  if (!idParsed.success) {
    return { ok: false, message: "معرّف العميل غير صالح." };
  }

  const parsed = quickUpdateSchema.safeParse({ status, notes });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "يرجى مراجعة الحالة والملاحظات.",
    };
  }

  const { data, error } = await supabase
    .from("leads")
    .update({
      status: parsed.data.status,
      notes: toNullableText(parsed.data.notes),
      updated_at: new Date().toISOString(),
    })
    .eq("id", idParsed.data)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, message: "تعذر حفظ الحالة والملاحظات." };
  }

  if (!data) {
    return { ok: false, message: "العميل المطلوب غير موجود." };
  }

  revalidateLeadRoutes();
  return {
    ok: true,
    message: "تم تحديث حالة العميل وملاحظاته بنجاح.",
    leadId: idParsed.data,
  };
}

export async function deleteLeadAction(
  leadIdInput: string
): Promise<LeadActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(leadIdInput);
  if (!idParsed.success) {
    return { ok: false, message: "معرّف العميل غير صالح." };
  }

  const { data, error } = await supabase
    .from("leads")
    .delete()
    .eq("id", idParsed.data)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        message:
          "لا يمكن حذف هذا العميل لوجود مواعيد مرتبطة به. احذف المواعيد المرتبطة أولًا.",
      };
    }
    return { ok: false, message: "تعذر حذف العميل المحتمل." };
  }

  if (!data) {
    return { ok: false, message: "العميل المطلوب غير موجود أو تم حذفه مسبقًا." };
  }

  revalidateLeadRoutes();
  return { ok: true, message: "تم حذف العميل المحتمل بنجاح." };
}
