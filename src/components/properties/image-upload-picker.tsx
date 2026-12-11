"use client";

import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ImagePlus, Star, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import {
  MAX_IMAGES_PER_UPLOAD,
  validateImageFiles,
} from "@/lib/properties/validation";
import { cn } from "@/lib/utils";

export interface QueuedImageFile {
  id: string;
  file: File;
  previewUrl: string;
}

interface ImageUploadPickerProps {
  files: QueuedImageFile[];
  onChange: (files: QueuedImageFile[]) => void;
  primaryQueuedIndex: number | null;
  onSelectPrimaryQueued: (index: number | null) => void;
  disabled?: boolean;
  label?: string;
  compact?: boolean;
}

export function revokeQueuedPreviews(items: QueuedImageFile[]) {
  for (const item of items) {
    URL.revokeObjectURL(item.previewUrl);
  }
}

export function ImageUploadPicker({
  files,
  onChange,
  primaryQueuedIndex,
  onSelectPrimaryQueued,
  disabled = false,
  label = "رفع صور العقار (JPG, PNG, WebP — حد أقصى 5MB للصورة)",
  compact = false,
}: ImageUploadPickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Revoke remaining object URLs on unmount only
  useEffect(() => {
    return () => {
      revokeQueuedPreviews(filesRef.current);
    };
  }, []);

  const totalSizeLabel = useMemo(() => {
    const bytes = files.reduce((acc, item) => acc + item.file.size, 0);
    if (bytes === 0) return null;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }, [files]);

  function appendFiles(incoming: FileList | null) {
    if (!incoming || incoming.length === 0 || disabled) return;

    const incomingArray = Array.from(incoming);
    if (files.length + incomingArray.length > MAX_IMAGES_PER_UPLOAD) {
      toast.error(`الحد الأقصى هو ${MAX_IMAGES_PER_UPLOAD} صور في المرة الواحدة.`);
      return;
    }

    const validationError = validateImageFiles(incomingArray);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const mapped: QueuedImageFile[] = incomingArray.map((file) => ({
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    const next = [...files, ...mapped];
    onChange(next);

    if (primaryQueuedIndex === null && next.length > 0) {
      onSelectPrimaryQueued(0);
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleRemove(indexToRemove: number) {
    const target = files[indexToRemove];
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    const next = files.filter((_, i) => i !== indexToRemove);
    onChange(next);

    if (next.length === 0) {
      onSelectPrimaryQueued(null);
    } else if (primaryQueuedIndex === indexToRemove) {
      onSelectPrimaryQueued(0);
    } else if (
      primaryQueuedIndex !== null &&
      primaryQueuedIndex > indexToRemove
    ) {
      onSelectPrimaryQueued(primaryQueuedIndex - 1);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-semibold text-slate-700"
        >
          {label}
        </label>
        {totalSizeLabel ? (
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {files.length} صور ({totalSizeLabel})
          </span>
        ) : null}
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          appendFiles(e.dataTransfer.files);
        }}
        onClick={() => {
          if (!disabled) inputRef.current?.click();
        }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors cursor-pointer text-center",
          compact ? "px-4 py-5" : "px-6 py-7",
          dragging
            ? "border-royal-500 bg-royal-50/70"
            : "border-slate-200 bg-slate-50/60 hover:border-royal-300 hover:bg-royal-50/30",
          disabled && "pointer-events-none opacity-60"
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={disabled}
          onChange={(e) => appendFiles(e.target.files)}
        />
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-royal-600 shadow-2xs ring-1 ring-slate-200">
          {compact ? (
            <ImagePlus className="h-5 w-5" />
          ) : (
            <UploadCloud className="h-5 w-5" />
          )}
        </div>
        <p className="text-sm font-semibold text-slate-700">
          اسحب الصور هنا أو اضغط للاختيار
        </p>
        <p className="mt-1 text-xs text-slate-500">
          يمكنك اختيار أكثر من صورة وتحديد الصورة الرئيسية قبل الحفظ
        </p>
      </div>

      {files.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {files.map((item, index) => {
            const isPrimary = primaryQueuedIndex === index;
            return (
              <div
                key={item.id}
                className={cn(
                  "group relative overflow-hidden rounded-xl border bg-white p-1.5 transition-all",
                  isPrimary
                    ? "border-royal-500 ring-2 ring-royal-500/20"
                    : "border-slate-200"
                )}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100">
                  <Image
                    src={item.previewUrl}
                    alt={item.file.name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  {isPrimary ? (
                    <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-royal-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      رئيسية
                    </span>
                  ) : null}
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectPrimaryQueued(index)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                      isPrimary
                        ? "bg-royal-50 text-royal-700"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                    title="تعيين كصورة رئيسية"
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
                    disabled={disabled}
                    onClick={() => handleRemove(index)}
                    aria-label={`إزالة ${item.file.name}`}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
