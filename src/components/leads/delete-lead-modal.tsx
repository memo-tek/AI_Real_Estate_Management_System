"use client";

import { useTransition } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteLeadAction } from "@/app/dashboard/leads/actions";
import { Button, Modal } from "@/components/ui";
import type { LeadRow } from "@/lib/leads/types";

interface DeleteLeadModalProps {
  open: boolean;
  onClose: () => void;
  lead: LeadRow;
  onSuccess: () => void;
}

export function DeleteLeadModal({
  open,
  onClose,
  lead,
  onSuccess,
}: DeleteLeadModalProps) {
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteLeadAction(lead.id);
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
      title="تأكيد حذف العميل المحتمل"
      description="سيتم حذف سجل العميل من قاعدة البيانات."
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button variant="danger" loading={isPending} onClick={handleConfirm}>
            <Trash2 className="h-4 w-4" />
            <span>تأكيد الحذف</span>
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-900">
        <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">
            هل أنت متأكد من حذف العميل &ldquo;{lead.full_name}&rdquo;؟
          </p>
          <p className="text-xs leading-relaxed text-red-700">
            في حال وجود مواعيد معاينة مرتبطة بهذا العميل، يجب حذفها أو تعديلها أولًا.
          </p>
        </div>
      </div>
    </Modal>
  );
}
