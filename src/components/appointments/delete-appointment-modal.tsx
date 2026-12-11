"use client";

import { useTransition } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteAppointmentAction } from "@/app/dashboard/appointments/actions";
import { Button, Modal } from "@/components/ui";
import type { AppointmentWithRelations } from "@/lib/appointments/types";
import { formatDateTimeAr } from "@/lib/utils";

interface DeleteAppointmentModalProps {
  open: boolean;
  onClose: () => void;
  appointment: AppointmentWithRelations;
  onSuccess: () => void;
}

export function DeleteAppointmentModal({
  open,
  onClose,
  appointment,
  onSuccess,
}: DeleteAppointmentModalProps) {
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteAppointmentAction(appointment.id);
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
      title="تأكيد حذف الموعد"
      description="سيتم حذف موعد المعاينة نهائيًا من جدول المواعيد."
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
            هل أنت متأكد من حذف موعد العميل &ldquo;
            {appointment.lead?.full_name ?? "غير محدد"}&rdquo;؟
          </p>
          <p className="text-xs leading-relaxed text-red-700">
            العقار: {appointment.property?.title ?? "غير محدد"} · التوقيت:{" "}
            {formatDateTimeAr(appointment.scheduled_at)}
          </p>
        </div>
      </div>
    </Modal>
  );
}
