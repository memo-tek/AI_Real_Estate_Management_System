"use client";

import { useTransition } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePropertyAction } from "@/app/dashboard/properties/actions";
import { Button, Modal } from "@/components/ui";
import type { PropertyWithImages } from "@/lib/properties/types";

interface DeletePropertyModalProps {
  open: boolean;
  onClose: () => void;
  property: PropertyWithImages | null;
  onSuccess: () => void;
}

export function DeletePropertyModal({
  open,
  onClose,
  property,
  onSuccess,
}: DeletePropertyModalProps) {
  const [isPending, startTransition] = useTransition();

  if (!property) return null;

  function handleConfirmDelete() {
    if (!property) return;
    startTransition(async () => {
      const result = await deletePropertyAction(property.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      onSuccess();
      onClose();
    });
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title="تأكيد حذف العقار"
      description="هذا الإجراء نهائي ولا يمكن التراجع عنه."
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button
            variant="danger"
            loading={isPending}
            onClick={handleConfirmDelete}
          >
            <Trash2 className="h-4 w-4" />
            <span>نعم، حذف العقار</span>
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-900">
        <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">
            هل أنت متأكد من حذف العقار &ldquo;{property.title}&rdquo;؟
          </p>
          <p className="text-xs leading-relaxed text-red-700">
            سيتم حذف سجل العقار وجميع صوره المرتبطة ({property.images.length}{" "}
            صور) من قاعدة البيانات والتخزين الخاص بشكل دائم.
          </p>
        </div>
      </div>
    </Modal>
  );
}
