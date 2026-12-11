"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { extractStorageObjectPath } from "@/lib/properties/queries";
import { PROPERTY_IMAGES_BUCKET } from "@/lib/properties/types";
import {
  getExtensionFromMime,
  propertyFormSchema,
  toNullableNumeric,
  toNullableText,
  validateImageFiles,
} from "@/lib/properties/validation";

export interface ActionResult {
  ok: boolean;
  message: string;
  propertyId?: string;
}

const uuidSchema = z.string().uuid("معرّف غير صالح.");

type AdminSupabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

function revalidatePropertyRoutes() {
  revalidatePath("/dashboard/properties");
  revalidatePath("/dashboard/appointments");
  revalidatePath("/dashboard/analytics");
  revalidatePath("/dashboard/ai-activity");
  revalidatePath("/dashboard");
}

function parsePropertyFields(formData: FormData) {
  const raw = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    property_type: String(formData.get("property_type") ?? ""),
    listing_type: String(formData.get("listing_type") ?? ""),
    price: String(formData.get("price") ?? ""),
    area: String(formData.get("area") ?? ""),
    address: String(formData.get("address") ?? ""),
    city: String(formData.get("city") ?? ""),
    neighborhood: String(formData.get("neighborhood") ?? ""),
    google_maps_url: String(formData.get("google_maps_url") ?? ""),
    status: String(formData.get("status") ?? "available"),
  };

  const parsed = propertyFormSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "يرجى مراجعة الحقول المدخلة.",
    };
  }

  const v = parsed.data;
  return {
    ok: true as const,
    data: {
      title: v.title,
      description: toNullableText(v.description),
      property_type: v.property_type,
      listing_type: v.listing_type,
      price: toNullableNumeric(v.price),
      area: toNullableNumeric(v.area),
      address: toNullableText(v.address),
      city: toNullableText(v.city),
      neighborhood: toNullableText(v.neighborhood),
      google_maps_url: toNullableText(v.google_maps_url),
      status: v.status,
    },
  };
}

function readUploadedFiles(formData: FormData): File[] {
  return formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

async function uploadAndInsertPropertyImages(
  supabase: AdminSupabase,
  propertyId: string,
  files: File[],
  primaryUploadIndex: number | null
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  if (files.length === 0) return { ok: true, count: 0 };

  const validationError = validateImageFiles(files);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const uploadedPaths: string[] = [];

  for (const file of files) {
    const ext = getExtensionFromMime(file.type);
    const storagePath = `properties/${propertyId}/${randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .upload(storagePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      if (uploadedPaths.length > 0) {
        await supabase.storage
          .from(PROPERTY_IMAGES_BUCKET)
          .remove(uploadedPaths)
          .catch(() => undefined);
      }
      return {
        ok: false,
        error: "فشل رفع إحدى الصور إلى التخزين الخاص. يرجى المحاولة مرة أخرى.",
      };
    }

    uploadedPaths.push(storagePath);
  }

  // If a new upload is marked primary, clear existing primary flags first
  if (primaryUploadIndex !== null) {
    await supabase
      .from("property_images")
      .update({ is_primary: false })
      .eq("property_id", propertyId);
  }

  const rowsToInsert = uploadedPaths.map((path, index) => ({
    property_id: propertyId,
    image_url: path,
    is_primary: primaryUploadIndex === index,
  }));

  const { error: insertImagesError } = await supabase
    .from("property_images")
    .insert(rowsToInsert);

  if (insertImagesError) {
    await supabase.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .remove(uploadedPaths)
      .catch(() => undefined);
    return {
      ok: false,
      error: "تم رفع الملفات لكن تعذر حفظ بيانات الصور في قاعدة البيانات.",
    };
  }

  return { ok: true, count: uploadedPaths.length };
}

export async function createPropertyAction(
  formData: FormData
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const parsedFields = parsePropertyFields(formData);
  if (!parsedFields.ok) {
    return { ok: false, message: parsedFields.error };
  }

  const files = readUploadedFiles(formData);
  const fileError = validateImageFiles(files);
  if (fileError) {
    return { ok: false, message: fileError };
  }

  const rawPrimaryIndex = formData.get("primaryUploadIndex");
  const parsedIndex =
    typeof rawPrimaryIndex === "string" && rawPrimaryIndex.trim() !== ""
      ? Number(rawPrimaryIndex)
      : 0;
  const primaryUploadIndex =
    files.length > 0
      ? Number.isInteger(parsedIndex) && parsedIndex >= 0 && parsedIndex < files.length
        ? parsedIndex
        : 0
      : null;

  const { data: createdProperty, error: insertError } = await supabase
    .from("properties")
    .insert(parsedFields.data)
    .select("id")
    .single();

  if (insertError || !createdProperty) {
    return {
      ok: false,
      message: "تعذر إضافة العقار. تأكد من صحة البيانات وصلاحيات الحساب.",
    };
  }

  const uploadResult = await uploadAndInsertPropertyImages(
    supabase,
    createdProperty.id,
    files,
    primaryUploadIndex
  );

  if (!uploadResult.ok) {
    await supabase.from("properties").delete().eq("id", createdProperty.id);
    return { ok: false, message: uploadResult.error };
  }

  revalidatePropertyRoutes();
  return {
    ok: true,
    message: "تمت إضافة العقار بنجاح.",
    propertyId: createdProperty.id,
  };
}

export async function updatePropertyAction(
  formData: FormData
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(formData.get("id"));
  if (!idParsed.success) {
    return { ok: false, message: "معرّف العقار غير صالح." };
  }
  const propertyId = idParsed.data;

  const parsedFields = parsePropertyFields(formData);
  if (!parsedFields.ok) {
    return { ok: false, message: parsedFields.error };
  }

  const files = readUploadedFiles(formData);
  const fileError = validateImageFiles(files);
  if (fileError) {
    return { ok: false, message: fileError };
  }

  const { data: existingProp, error: findError } = await supabase
    .from("properties")
    .select("id")
    .eq("id", propertyId)
    .maybeSingle();

  if (findError || !existingProp) {
    return { ok: false, message: "العقار المطلوب غير موجود." };
  }

  const { error: updateError } = await supabase
    .from("properties")
    .update({
      ...parsedFields.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", propertyId);

  if (updateError) {
    return { ok: false, message: "تعذر تحديث بيانات العقار." };
  }

  // Handle optional primary image selection among existing images
  const existingPrimaryIdRaw = formData.get("primaryExistingImageId");
  const existingPrimaryId =
    typeof existingPrimaryIdRaw === "string" && existingPrimaryIdRaw.trim() !== ""
      ? existingPrimaryIdRaw.trim()
      : null;

  if (existingPrimaryId) {
    const validImgId = uuidSchema.safeParse(existingPrimaryId);
    if (validImgId.success) {
      await supabase
        .from("property_images")
        .update({ is_primary: false })
        .eq("property_id", propertyId);
      await supabase
        .from("property_images")
        .update({ is_primary: true })
        .eq("id", validImgId.data)
        .eq("property_id", propertyId);
    }
  }

  if (files.length > 0) {
    // Check if property currently has a primary image
    const { data: currentImages } = await supabase
      .from("property_images")
      .select("id, is_primary")
      .eq("property_id", propertyId);

    const hasPrimary = (currentImages ?? []).some((img) => img.is_primary);
    const rawPrimaryIndex = formData.get("primaryUploadIndex");
    const parsedIndex =
      typeof rawPrimaryIndex === "string" && rawPrimaryIndex.trim() !== ""
        ? Number(rawPrimaryIndex)
        : null;

    let primaryUploadIndex: number | null = null;
    if (
      parsedIndex !== null &&
      Number.isInteger(parsedIndex) &&
      parsedIndex >= 0 &&
      parsedIndex < files.length
    ) {
      primaryUploadIndex = parsedIndex;
    } else if (!hasPrimary && !existingPrimaryId) {
      primaryUploadIndex = 0;
    }

    const uploadResult = await uploadAndInsertPropertyImages(
      supabase,
      propertyId,
      files,
      primaryUploadIndex
    );

    if (!uploadResult.ok) {
      return { ok: false, message: uploadResult.error };
    }
  }

  revalidatePropertyRoutes();
  return {
    ok: true,
    message: "تم تحديث بيانات العقار بنجاح.",
    propertyId,
  };
}

export async function deletePropertyAction(
  propertyIdInput: string
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(propertyIdInput);
  if (!idParsed.success) {
    return { ok: false, message: "معرّف العقار غير صالح." };
  }
  const propertyId = idParsed.data;

  const { data: images } = await supabase
    .from("property_images")
    .select("id, image_url")
    .eq("property_id", propertyId);

  const storagePaths = (images ?? [])
    .map((img) => extractStorageObjectPath(img.image_url))
    .filter((p): p is string => Boolean(p));

  if ((images ?? []).length > 0) {
    const { error: delImagesError } = await supabase
      .from("property_images")
      .delete()
      .eq("property_id", propertyId);

    if (delImagesError) {
      return { ok: false, message: "تعذر حذف صور العقار المرتبطة." };
    }
  }

  const { error: delPropError } = await supabase
    .from("properties")
    .delete()
    .eq("id", propertyId);

  if (delPropError) {
    return { ok: false, message: "تعذر حذف العقار من قاعدة البيانات." };
  }

  if (storagePaths.length > 0) {
    await supabase.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .remove(storagePaths)
      .catch(() => undefined);
  }

  revalidatePropertyRoutes();
  return { ok: true, message: "تم حذف العقار وصوره بنجاح." };
}

export async function uploadPropertyImagesAction(
  formData: FormData
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const idParsed = uuidSchema.safeParse(formData.get("propertyId"));
  if (!idParsed.success) {
    return { ok: false, message: "معرّف العقار غير صالح." };
  }
  const propertyId = idParsed.data;

  const files = readUploadedFiles(formData);
  if (files.length === 0) {
    return { ok: false, message: "يرجى اختيار صورة واحدة على الأقل." };
  }

  const { data: existingImages } = await supabase
    .from("property_images")
    .select("id, is_primary")
    .eq("property_id", propertyId);

  const hasPrimary = (existingImages ?? []).some((img) => img.is_primary);
  const rawPrimaryIndex = formData.get("primaryUploadIndex");
  const parsedIndex =
    typeof rawPrimaryIndex === "string" && rawPrimaryIndex.trim() !== ""
      ? Number(rawPrimaryIndex)
      : null;

  const primaryUploadIndex =
    parsedIndex !== null &&
    Number.isInteger(parsedIndex) &&
    parsedIndex >= 0 &&
    parsedIndex < files.length
      ? parsedIndex
      : !hasPrimary
        ? 0
        : null;

  const uploadResult = await uploadAndInsertPropertyImages(
    supabase,
    propertyId,
    files,
    primaryUploadIndex
  );

  if (!uploadResult.ok) {
    return { ok: false, message: uploadResult.error };
  }

  revalidatePropertyRoutes();
  return {
    ok: true,
    message: `تم رفع ${uploadResult.count} ${uploadResult.count === 1 ? "صورة" : "صور"} بنجاح.`,
    propertyId,
  };
}

export async function setPrimaryPropertyImageAction(
  propertyIdInput: string,
  imageIdInput: string
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const propParsed = uuidSchema.safeParse(propertyIdInput);
  const imgParsed = uuidSchema.safeParse(imageIdInput);
  if (!propParsed.success || !imgParsed.success) {
    return { ok: false, message: "معرّف غير صالح." };
  }

  const propertyId = propParsed.data;
  const imageId = imgParsed.data;

  const { data: targetImage, error: findError } = await supabase
    .from("property_images")
    .select("id")
    .eq("id", imageId)
    .eq("property_id", propertyId)
    .maybeSingle();

  if (findError || !targetImage) {
    return { ok: false, message: "الصورة المحددة غير موجودة لهذا العقار." };
  }

  const { error: resetError } = await supabase
    .from("property_images")
    .update({ is_primary: false })
    .eq("property_id", propertyId);

  if (resetError) {
    return { ok: false, message: "تعذر تحديث الصورة الرئيسية." };
  }

  const { error: setError } = await supabase
    .from("property_images")
    .update({ is_primary: true })
    .eq("id", imageId)
    .eq("property_id", propertyId);

  if (setError) {
    return { ok: false, message: "تعذر تعيين الصورة الرئيسية." };
  }

  revalidatePropertyRoutes();
  return { ok: true, message: "تم تعيين الصورة الرئيسية بنجاح." };
}

export async function deletePropertyImageAction(
  propertyIdInput: string,
  imageIdInput: string
): Promise<ActionResult> {
  const { supabase } = await requireAdmin();

  const propParsed = uuidSchema.safeParse(propertyIdInput);
  const imgParsed = uuidSchema.safeParse(imageIdInput);
  if (!propParsed.success || !imgParsed.success) {
    return { ok: false, message: "معرّف غير صالح." };
  }

  const propertyId = propParsed.data;
  const imageId = imgParsed.data;

  const { data: targetImage, error: findError } = await supabase
    .from("property_images")
    .select("id, image_url, is_primary")
    .eq("id", imageId)
    .eq("property_id", propertyId)
    .maybeSingle();

  if (findError || !targetImage) {
    return { ok: false, message: "الصورة المطلوبة غير موجودة." };
  }

  const { error: deleteError } = await supabase
    .from("property_images")
    .delete()
    .eq("id", imageId)
    .eq("property_id", propertyId);

  if (deleteError) {
    return { ok: false, message: "تعذر حذف الصورة من قاعدة البيانات." };
  }

  const storagePath = extractStorageObjectPath(targetImage.image_url);
  if (storagePath) {
    await supabase.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .remove([storagePath])
      .catch(() => undefined);
  }

  // If the deleted image was primary, promote the oldest remaining image
  if (targetImage.is_primary) {
    const { data: remaining } = await supabase
      .from("property_images")
      .select("id")
      .eq("property_id", propertyId)
      .order("created_at", { ascending: true })
      .limit(1);

    if (remaining && remaining.length > 0) {
      await supabase
        .from("property_images")
        .update({ is_primary: true })
        .eq("id", remaining[0].id);
    }
  }

  revalidatePropertyRoutes();
  return { ok: true, message: "تم حذف الصورة بنجاح." };
}
