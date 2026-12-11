"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import {
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  Maximize2,
  Pencil,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  deletePropertyImageAction,
  setPrimaryPropertyImageAction,
  uploadPropertyImagesAction,
} from "@/app/dashboard/properties/actions";
import {
  ImageUploadPicker,
  revokeQueuedPreviews,
  type QueuedImageFile,
} from "@/components/properties/image-upload-picker";
import { Badge, Button, Modal } from "@/components/ui";
import {
  getListingTypeLabel,
  getPropertyStatusBadgeVariant,
  getPropertyStatusLabel,
  getPropertyTypeLabel,
  type PropertyWithImages,
} from "@/lib/properties/types";
import { cn, formatCurrencyEGP, formatDateAr } from "@/lib/utils";

interface PropertyDetailsModalProps {
  open: boolean;
  onClose: () => void;
  property: PropertyWithImages | null;
  onEdit: (property: PropertyWithImages) => void;
  onRequestDelete: (property: PropertyWithImages) => void;
  onRefresh: () => void;
}

export function PropertyDetailsModal({
  open,
  onClose,
  property,
  onEdit,
  onRequestDelete,
  onRefresh,
}: PropertyDetailsModalProps) {
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [queuedFiles, setQueuedFiles] = useState<QueuedImageFile[]>([]);
  const [primaryQueuedIndex, setPrimaryQueuedIndex] = useState<number | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  if (!property) return null;

  const activeImage =
    property.images.find((i) => i.id === selectedImageId) ??
    property.images.find((i) => i.is_primary) ??
    property.images[0] ??
    null;

  function handleSetPrimary(imageId: string) {
    if (!property) return;
    startTransition(async () => {
      const result = await setPrimaryPropertyImageAction(property.id, imageId);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      onRefresh();
    });
  }

  function handleDeleteImage(imageId: string) {
    if (!property) return;
    startTransition(async () => {
      const result = await deletePropertyImageAction(property.id, imageId);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      onRefresh();
    });
  }

  function handleUploadMore() {
    if (!property || queuedFiles.length === 0) return;
    const formData = new FormData();
    formData.set("propertyId", property.id);
    if (primaryQueuedIndex !== null) {
      formData.set("primaryUploadIndex", String(primaryQueuedIndex));
    }
    for (const item of queuedFiles) {
      formData.append("images", item.file);
    }

    startTransition(async () => {
      const result = await uploadPropertyImagesAction(formData);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      revokeQueuedPreviews(queuedFiles);
      setQueuedFiles([]);
      setPrimaryQueuedIndex(null);
      onRefresh();
    });
  }

  const locationParts = [property.city, property.neighborhood]
    .filter(Boolean)
    .join(" — ");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={property.title}
      description={locationParts || property.address || "تفاصيل الوحدة العقارية"}
      maxWidthClass="max-w-4xl"
      footer={
        <>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              onClose();
              onRequestDelete(property);
            }}
          >
            <Trash2 className="h-4 w-4" />
            <span>حذف العقار</span>
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              إغلاق
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(property);
              }}
            >
              <Pencil className="h-4 w-4" />
              <span>تعديل البيانات</span>
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-6">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {activeImage?.signedUrl ? (
              <Image
                src={activeImage.signedUrl}
                alt={property.title}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                <Building2 className="h-10 w-10" />
                <span className="text-sm font-medium">
                  لا توجد صور مرفوعة لهذا العقار بعد
                </span>
              </div>
            )}

            {activeImage ? (
              <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                <div>
                  {activeImage.is_primary ? (
                    <Badge variant="primary" className="shadow-sm">
                      <Star className="h-3 w-3 fill-current" />
                      الصورة الرئيسية
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {!activeImage.is_primary ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={isPending}
                      onClick={() => handleSetPrimary(activeImage.id)}
                      className="bg-white/95 backdrop-blur-xs shadow-sm"
                    >
                      <Star className="h-3.5 w-3.5 text-royal-600" />
                      <span>تعيين كرئيسية</span>
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="danger"
                    loading={isPending}
                    onClick={() => handleDeleteImage(activeImage.id)}
                    className="shadow-sm"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف الصورة</span>
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          {property.images.length > 0 ? (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {property.images.map((img) => {
                const isSelected = activeImage?.id === img.id;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageId(img.id)}
                    className={cn(
                      "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border transition-all cursor-pointer",
                      isSelected
                        ? "border-royal-600 ring-2 ring-royal-500/25"
                        : "border-slate-200 opacity-80 hover:opacity-100"
                    )}
                  >
                    {img.signedUrl ? (
                      <Image
                        src={img.signedUrl}
                        alt={property.title}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    ) : null}
                    {img.is_primary ? (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-royal-600 text-white">
                        <Star className="h-2.5 w-2.5 fill-current" />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Key Metrics & Badges */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={getPropertyStatusBadgeVariant(property.status)}
              dot
            >
              {getPropertyStatusLabel(property.status)}
            </Badge>
            <Badge variant="primary">
              {getListingTypeLabel(property.listing_type)}
            </Badge>
            <Badge variant="outline">
              {getPropertyTypeLabel(property.property_type)}
            </Badge>
          </div>
          <div className="text-xl font-bold text-royal-700 tabular-nums">
            {formatCurrencyEGP(property.price)}
          </div>
        </div>

        {/* Specifications Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Maximize2 className="h-3.5 w-3.5 text-royal-600" />
              <span>المساحة</span>
            </div>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {property.area !== null ? `${property.area} م²` : "غير محددة"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              <span>الموقع والحي</span>
            </div>
            <p className="text-sm font-bold text-slate-900">
              {locationParts || "غير محدد"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="text-xs text-slate-500">العنوان التفصيلي</div>
            <p className="text-sm font-medium text-slate-800">
              {property.address || "غير محدد"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>تاريخ الإضافة / آخر تحديث</span>
            </div>
            <p className="text-xs font-medium text-slate-700 tabular-nums">
              أضيف: {formatDateAr(property.created_at)} · حُدّث:{" "}
              {formatDateAr(property.updated_at)}
            </p>
          </div>
        </div>

        {property.google_maps_url ? (
          <div>
            <a
              href={property.google_maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-royal-200 bg-royal-50/70 px-4 py-2 text-xs font-semibold text-royal-700 hover:bg-royal-100/70"
            >
              <MapPin className="h-4 w-4" />
              <span>فتح الموقع على خرائط جوجل</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : null}

        {property.description ? (
          <div className="space-y-1.5">
            <h4 className="text-sm font-bold text-slate-900">الوصف</h4>
            <p className="whitespace-pre-line rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-700">
              {property.description}
            </p>
          </div>
        ) : null}

        {/* Quick Upload More Images */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-3">
          <ImageUploadPicker
            files={queuedFiles}
            onChange={setQueuedFiles}
            primaryQueuedIndex={primaryQueuedIndex}
            onSelectPrimaryQueued={setPrimaryQueuedIndex}
            disabled={isPending}
            label="رفع صور إضافية لهذا العقار"
            compact
          />
          {queuedFiles.length > 0 ? (
            <div className="flex justify-end">
              <Button
                variant="success"
                size="sm"
                loading={isPending}
                onClick={handleUploadMore}
              >
                <Upload className="h-4 w-4" />
                <span>رفع {queuedFiles.length} صور الآن</span>
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
