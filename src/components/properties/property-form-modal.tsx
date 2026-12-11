"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createPropertyAction,
  deletePropertyImageAction,
  updatePropertyAction,
} from "@/app/dashboard/properties/actions";
import {
  ImageUploadPicker,
  revokeQueuedPreviews,
  type QueuedImageFile,
} from "@/components/properties/image-upload-picker";
import {
  Button,
  FormField,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import {
  LISTING_TYPE_OPTIONS,
  PROPERTY_STATUS_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  type PropertyImageWithUrl,
  type PropertyWithImages,
} from "@/lib/properties/types";
import {
  propertyFormSchema,
  type PropertyFormValues,
} from "@/lib/properties/validation";
import { cn } from "@/lib/utils";

interface PropertyFormModalProps {
  open: boolean;
  onClose: () => void;
  property: PropertyWithImages | null;
  onSuccess: () => void;
}

function getDefaults(property: PropertyWithImages | null): PropertyFormValues {
  return {
    title: property?.title ?? "",
    description: property?.description ?? "",
    property_type: property?.property_type ?? "apartment",
    listing_type: property?.listing_type ?? "sale",
    price:
      property?.price !== null && property?.price !== undefined
        ? String(property.price)
        : "",
    area:
      property?.area !== null && property?.area !== undefined
        ? String(property.area)
        : "",
    address: property?.address ?? "",
    city: property?.city ?? "",
    neighborhood: property?.neighborhood ?? "",
    google_maps_url: property?.google_maps_url ?? "",
    status: property?.status ?? "available",
  };
}

export function PropertyFormModal({
  open,
  onClose,
  property,
  onSuccess,
}: PropertyFormModalProps) {
  const isEditing = Boolean(property);
  const [isPending, startTransition] = useTransition();
  const [queuedFiles, setQueuedFiles] = useState<QueuedImageFile[]>([]);
  const [primaryQueuedIndex, setPrimaryQueuedIndex] = useState<number | null>(
    null
  );
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const existingImages: PropertyImageWithUrl[] = (property?.images ?? []).filter(
    (img) => !removedImageIds.includes(img.id)
  );
  const defaultPrimaryExisting =
    existingImages.find((img) => img.is_primary)?.id ??
    existingImages[0]?.id ??
    null;
  const [primaryExistingId, setPrimaryExistingId] = useState<string | null>(
    defaultPrimaryExisting
  );
  const [deletingImgId, setDeletingImgId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: getDefaults(property),
  });

  function handleSelectPrimaryQueued(index: number | null) {
    setPrimaryQueuedIndex(index);
    if (index !== null) {
      setPrimaryExistingId(null);
    }
  }

  function handleSelectPrimaryExisting(imageId: string) {
    setPrimaryExistingId(imageId);
    setPrimaryQueuedIndex(null);
  }

  async function handleRemoveExistingImage(imageId: string) {
    if (!property || deletingImgId) return;
    setDeletingImgId(imageId);
    try {
      const result = await deletePropertyImageAction(property.id, imageId);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setRemovedImageIds((prev) => [...prev, imageId]);
      const nextRemaining = existingImages.filter((img) => img.id !== imageId);
      if (primaryExistingId === imageId) {
        setPrimaryExistingId(nextRemaining[0]?.id ?? null);
      }
      toast.success(result.message);
      onSuccess();
    } finally {
      setDeletingImgId(null);
    }
  }

  const onSubmit = handleSubmit((values) => {
    const formData = new FormData();
    if (property) {
      formData.set("id", property.id);
    }

    (Object.keys(values) as Array<keyof PropertyFormValues>).forEach((key) => {
      formData.set(key, values[key]);
    });

    if (primaryExistingId) {
      formData.set("primaryExistingImageId", primaryExistingId);
    }

    if (primaryQueuedIndex !== null) {
      formData.set("primaryUploadIndex", String(primaryQueuedIndex));
    }

    for (const item of queuedFiles) {
      formData.append("images", item.file);
    }

    startTransition(async () => {
      const result = isEditing
        ? await updatePropertyAction(formData)
        : await createPropertyAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      revokeQueuedPreviews(queuedFiles);
      setQueuedFiles([]);
      onSuccess();
      onClose();
    });
  });

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={isEditing ? "تعديل بيانات العقار" : "إضافة عقار جديد"}
      description={
        isEditing
          ? "قم بتحديث تفاصيل العقار أو إدارة صوره."
          : "أدخل بيانات الوحدة العقارية وأرفق صورها ليتم حفظها في النظام."
      }
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            form="property-crud-form"
            loading={isPending}
          >
            {isEditing ? "حفظ التعديلات" : "إضافة العقار"}
          </Button>
        </>
      }
    >
      <form
        id="property-crud-form"
        onSubmit={onSubmit}
        className="space-y-5"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="عنوان العقار"
            htmlFor="prop-title"
            required
            error={errors.title?.message}
            className="sm:col-span-2"
          >
            <Input
              id="prop-title"
              placeholder="مثال: شقة فاخرة بإطلالة مفتوحة في التجمع الخامس"
              hasError={Boolean(errors.title)}
              disabled={isPending}
              {...register("title")}
            />
          </FormField>

          <FormField
            label="نوع العقار"
            htmlFor="prop-type"
            required
            error={errors.property_type?.message}
          >
            <Select
              id="prop-type"
              hasError={Boolean(errors.property_type)}
              disabled={isPending}
              {...register("property_type")}
            >
              {PROPERTY_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="نوع العرض"
            htmlFor="prop-listing"
            required
            error={errors.listing_type?.message}
          >
            <Select
              id="prop-listing"
              hasError={Boolean(errors.listing_type)}
              disabled={isPending}
              {...register("listing_type")}
            >
              {LISTING_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="السعر (جنيه مصري)"
            htmlFor="prop-price"
            error={errors.price?.message}
          >
            <Input
              id="prop-price"
              type="number"
              min="0"
              step="0.01"
              dir="ltr"
              className="text-left tabular-nums"
              placeholder="3500000"
              hasError={Boolean(errors.price)}
              disabled={isPending}
              {...register("price")}
            />
          </FormField>

          <FormField
            label="المساحة (م²)"
            htmlFor="prop-area"
            error={errors.area?.message}
          >
            <Input
              id="prop-area"
              type="number"
              min="0"
              step="0.01"
              dir="ltr"
              className="text-left tabular-nums"
              placeholder="165"
              hasError={Boolean(errors.area)}
              disabled={isPending}
              {...register("area")}
            />
          </FormField>

          <FormField
            label="المدينة"
            htmlFor="prop-city"
            error={errors.city?.message}
          >
            <Input
              id="prop-city"
              placeholder="القاهرة الجديدة"
              hasError={Boolean(errors.city)}
              disabled={isPending}
              {...register("city")}
            />
          </FormField>

          <FormField
            label="الحي / المنطقة"
            htmlFor="prop-neighborhood"
            error={errors.neighborhood?.message}
          >
            <Input
              id="prop-neighborhood"
              placeholder="التجمع الخامس"
              hasError={Boolean(errors.neighborhood)}
              disabled={isPending}
              {...register("neighborhood")}
            />
          </FormField>

          <FormField
            label="العنوان التفصيلي"
            htmlFor="prop-address"
            error={errors.address?.message}
          >
            <Input
              id="prop-address"
              placeholder="شارع التسعين الجنوبي، كمبوند..."
              hasError={Boolean(errors.address)}
              disabled={isPending}
              {...register("address")}
            />
          </FormField>

          <FormField
            label="الحالة"
            htmlFor="prop-status"
            required
            error={errors.status?.message}
          >
            <Select
              id="prop-status"
              hasError={Boolean(errors.status)}
              disabled={isPending}
              {...register("status")}
            >
              {PROPERTY_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="رابط خرائط جوجل"
            htmlFor="prop-maps"
            error={errors.google_maps_url?.message}
            className="sm:col-span-2"
          >
            <Input
              id="prop-maps"
              type="url"
              dir="ltr"
              className="text-left"
              placeholder="https://maps.google.com/?q=..."
              hasError={Boolean(errors.google_maps_url)}
              disabled={isPending}
              {...register("google_maps_url")}
            />
          </FormField>

          <FormField
            label="الوصف والمميزات"
            htmlFor="prop-description"
            error={errors.description?.message}
            className="sm:col-span-2"
          >
            <Textarea
              id="prop-description"
              placeholder="اكتب وصفًا واضحًا للموقع، التشطيب، والمزايا المحيطة..."
              hasError={Boolean(errors.description)}
              disabled={isPending}
              {...register("description")}
            />
          </FormField>
        </div>

        {/* Existing Images when Editing */}
        {isEditing && existingImages.length > 0 ? (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-sm font-semibold text-slate-700">
              الصور الحالية ({existingImages.length})
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {existingImages.map((img) => {
                const isPrimary = primaryExistingId === img.id;
                const isDeleting = deletingImgId === img.id;
                return (
                  <div
                    key={img.id}
                    className={cn(
                      "rounded-xl border bg-white p-1.5 transition-all",
                      isPrimary
                        ? "border-royal-500 ring-2 ring-royal-500/20"
                        : "border-slate-200"
                    )}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100">
                      {img.signedUrl ? (
                        <Image
                          src={img.signedUrl}
                          alt={property?.title ?? "صورة عقار"}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          تعذر التحميل
                        </div>
                      )}
                      {isPrimary ? (
                        <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-royal-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          رئيسية
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={isPending || isDeleting}
                        onClick={() => handleSelectPrimaryExisting(img.id)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold cursor-pointer",
                          isPrimary
                            ? "bg-royal-50 text-royal-700"
                            : "text-slate-600 hover:bg-slate-100"
                        )}
                      >
                        <Star
                          className={cn(
                            "h-3 w-3",
                            isPrimary && "fill-royal-600 text-royal-600"
                          )}
                        />
                        <span>{isPrimary ? "الرئيسية" : "تعيين رئيسية"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isPending || isDeleting}
                        onClick={() => handleRemoveExistingImage(img.id)}
                        aria-label="حذف الصورة"
                        className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* New Image Uploads */}
        <div className="pt-2 border-t border-slate-100">
          <ImageUploadPicker
            files={queuedFiles}
            onChange={setQueuedFiles}
            primaryQueuedIndex={primaryQueuedIndex}
            onSelectPrimaryQueued={handleSelectPrimaryQueued}
            disabled={isPending}
            label={
              isEditing
                ? "إضافة صور جديدة (اختياري)"
                : "صور العقار (JPG, PNG, WebP — حتى 5MB)"
            }
          />
        </div>
      </form>
    </Modal>
  );
}
