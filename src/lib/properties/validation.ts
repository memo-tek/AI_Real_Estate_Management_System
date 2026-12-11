import { z } from "zod";

export const MAX_PROPERTY_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMAGES_PER_UPLOAD = 10;

export const ALLOWED_PROPERTY_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function isOptionalNonNegativeNumberString(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0;
}

function isOptionalValidHttpUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const propertyFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "اسم العقار يجب أن لا يقل عن حرفين.")
    .max(200, "اسم العقار طويل جدًا (الحد الأقصى 200 حرف)."),
  description: z
    .string()
    .trim()
    .max(4000, "الوصف يجب أن لا يتجاوز 4000 حرف."),
  property_type: z
    .string()
    .trim()
    .min(1, "يرجى اختيار نوع العقار."),
  listing_type: z
    .string()
    .trim()
    .min(1, "يرجى اختيار نوع العرض."),
  price: z
    .string()
    .refine(isOptionalNonNegativeNumberString, "السعر يجب أن يكون رقمًا موجبًا صحيحًا."),
  area: z
    .string()
    .refine(isOptionalNonNegativeNumberString, "المساحة يجب أن تكون رقمًا موجبًا صحيحًا."),
  address: z
    .string()
    .trim()
    .max(250, "العنوان يجب أن لا يتجاوز 250 حرفًا."),
  city: z
    .string()
    .trim()
    .max(120, "اسم المدينة يجب أن لا يتجاوز 120 حرفًا."),
  neighborhood: z
    .string()
    .trim()
    .max(120, "اسم الحي/المنطقة يجب أن لا يتجاوز 120 حرفًا."),
  google_maps_url: z
    .string()
    .refine(isOptionalValidHttpUrl, "رابط خرائط جوجل يجب أن يكون رابطًا صحيحًا يبدأ بـ https:// أو http://"),
  status: z
    .string()
    .trim()
    .min(1, "يرجى اختيار حالة العقار."),
});

export type PropertyFormValues = z.infer<typeof propertyFormSchema>;

export function toNullableText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function toNullableNumeric(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function validateImageFiles(files: File[]): string | null {
  if (files.length > MAX_IMAGES_PER_UPLOAD) {
    return `يمكنك رفع ${MAX_IMAGES_PER_UPLOAD} صور كحد أقصى في المرة الواحدة.`;
  }

  for (const file of files) {
    if (!ALLOWED_PROPERTY_IMAGE_TYPES.has(file.type)) {
      return `الملف "${file.name}" غير مدعوم. الأنواع المسموحة: JPG، PNG، WebP.`;
    }
    if (file.size > MAX_PROPERTY_IMAGE_BYTES) {
      return `حجم الصورة "${file.name}" يتجاوز الحد الأقصى (5 ميجابايت).`;
    }
  }

  return null;
}

export function getExtensionFromMime(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}
