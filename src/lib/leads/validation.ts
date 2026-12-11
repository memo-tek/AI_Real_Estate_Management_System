import { z } from "zod";
import { isOptionalNonNegativeNumberString, toNullableNumeric } from "@/lib/utils";

function isOptionalValidEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export const leadFormSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "الاسم الكامل يجب أن لا يقل عن حرفين.")
      .max(160, "الاسم الكامل طويل جدًا."),
    phone: z
      .string()
      .trim()
      .min(6, "رقم الهاتف يجب أن لا يقل عن 6 أرقام.")
      .max(30, "رقم الهاتف طويل جدًا.")
      .regex(/^[0-9+\-\s()]+$/, "رقم الهاتف يحتوي على أحرف غير صالحة."),
    email: z
      .string()
      .refine(isOptionalValidEmail, "صيغة البريد الإلكتروني غير صحيحة."),
    budget_min: z
      .string()
      .refine(
        isOptionalNonNegativeNumberString,
        "الحد الأدنى للميزانية يجب أن يكون رقمًا موجبًا."
      ),
    budget_max: z
      .string()
      .refine(
        isOptionalNonNegativeNumberString,
        "الحد الأقصى للميزانية يجب أن يكون رقمًا موجبًا."
      ),
    preferred_property_type: z.string().trim(),
    preferred_listing_type: z.string().trim(),
    preferred_city: z.string().trim().max(120, "اسم المدينة طويل جدًا."),
    preferred_neighborhood: z.string().trim().max(120, "اسم الحي طويل جدًا."),
    source: z.string().trim(),
    status: z.string().trim().min(1, "يرجى اختيار حالة العميل."),
    notes: z.string().trim().max(4000, "الملاحظات طويلة جدًا."),
  })
  .refine(
    (data) => {
      const min = toNullableNumeric(data.budget_min);
      const max = toNullableNumeric(data.budget_max);
      if (min !== null && max !== null) {
        return max >= min;
      }
      return true;
    },
    {
      message: "الحد الأقصى للميزانية يجب أن يكون أكبر من أو يساوي الحد الأدنى.",
      path: ["budget_max"],
    }
  );

export type LeadFormValues = z.infer<typeof leadFormSchema>;
