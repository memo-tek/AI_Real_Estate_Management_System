"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  CalendarClock,
  MapPin,
  Pencil,
  Phone,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { updateAppointmentStatusAndNotesAction } from "@/app/dashboard/appointments/actions";
import {
  Badge,
  Button,
  FormField,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import {
  APPOINTMENT_STATUS_OPTIONS,
  getAppointmentStatusBadgeVariant,
  getAppointmentStatusLabel,
  type AppointmentWithRelations,
} from "@/lib/appointments/types";
import {
  getListingTypeLabel,
  getPropertyStatusLabel,
} from "@/lib/properties/types";
import { formatCurrencyEGP, formatDateTimeAr } from "@/lib/utils";

interface AppointmentDetailsModalProps {
  open: boolean;
  onClose: () => void;
  appointment: AppointmentWithRelations;
  onEdit: (appointment: AppointmentWithRelations) => void;
  onRequestDelete: (appointment: AppointmentWithRelations) => void;
  onSuccess: () => void;
}

export function AppointmentDetailsModal({
  open,
  onClose,
  appointment,
  onEdit,
  onRequestDelete,
  onSuccess,
}: AppointmentDetailsModalProps) {
  const [status, setStatus] = useState(appointment.status);
  const [notes, setNotes] = useState(appointment.notes ?? "");
  const [isPending, startTransition] = useTransition();

  function handleQuickSave() {
    startTransition(async () => {
      const result = await updateAppointmentStatusAndNotesAction(
        appointment.id,
        status,
        notes
      );
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      onSuccess();
    });
  }

  const propLocation = [
    appointment.property?.city,
    appointment.property?.neighborhood,
  ]
    .filter(Boolean)
    .join(" — ");

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={appointment.lead?.full_name ?? "تفاصيل الموعد"}
      description={
        appointment.property?.title
          ? `معاينة: ${appointment.property.title}`
          : "تفاصيل موعد المعاينة العقارية"
      }
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              onClose();
              onRequestDelete(appointment);
            }}
          >
            <Trash2 className="h-4 w-4" />
            <span>حذف الموعد</span>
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
                onEdit(appointment);
              }}
            >
              <Pencil className="h-4 w-4" />
              <span>تعديل الموعد</span>
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        {/* Header Status & Timing */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={getAppointmentStatusBadgeVariant(appointment.status)}
              dot
            >
              {getAppointmentStatusLabel(appointment.status)}
            </Badge>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-royal-200 bg-royal-50 px-3 py-0.5 text-xs font-semibold text-royal-700 tabular-nums">
              <CalendarClock className="h-3.5 w-3.5" />
              {formatDateTimeAr(appointment.scheduled_at)}
            </span>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            أضيف: {formatDateTimeAr(appointment.created_at)}
          </span>
        </div>

        {/* Linked Lead & Property Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <User className="h-3.5 w-3.5 text-royal-600" />
              <span>بيانات العميل المرتبط</span>
            </div>
            <p className="text-sm font-bold text-slate-900">
              {appointment.lead?.full_name ?? "عميل غير معروف"}
            </p>
            {appointment.lead?.phone ? (
              <p
                dir="ltr"
                className="flex items-center justify-end gap-1.5 text-xs text-slate-600 tabular-nums"
              >
                <span>{appointment.lead.phone}</span>
                <Phone className="h-3.5 w-3.5 text-slate-400" />
              </p>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200/80 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Building2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>العقار المستهدف</span>
            </div>
            <p className="text-sm font-bold text-slate-900">
              {appointment.property?.title ?? "عقار غير معروف"}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              {propLocation ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {propLocation}
                </span>
              ) : null}
              {appointment.property?.listing_type ? (
                <Badge variant="outline">
                  {getListingTypeLabel(appointment.property.listing_type)} ·{" "}
                  {getPropertyStatusLabel(appointment.property.status)}
                </Badge>
              ) : null}
              {appointment.property?.price !== null &&
              appointment.property?.price !== undefined ? (
                <span className="font-semibold text-royal-700 tabular-nums">
                  {formatCurrencyEGP(appointment.property.price)}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Inline Status & Notes Quick Editor */}
        <div className="rounded-2xl border border-royal-100 bg-royal-50/35 p-4 space-y-4">
          <h4 className="text-sm font-bold text-slate-900">
            تحديث سريع لحالة الموعد والملاحظات
          </h4>

          <FormField label="حالة الموعد" htmlFor="quick-appt-status">
            <Select
              id="quick-appt-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={isPending}
            >
              {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {!APPOINTMENT_STATUS_OPTIONS.some((opt) => opt.value === status) &&
              status ? (
                <option value={status}>{status}</option>
              ) : null}
            </Select>
          </FormField>

          <FormField label="ملاحظات المعاينة" htmlFor="quick-appt-notes">
            <Textarea
              id="quick-appt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="سجّل انطباع العميل بعد المعاينة أو سبب التأجيل..."
              disabled={isPending}
            />
          </FormField>

          <div className="flex justify-end">
            <Button
              variant="success"
              size="sm"
              loading={isPending}
              onClick={handleQuickSave}
            >
              <Save className="h-4 w-4" />
              <span>حفظ الحالة والملاحظات</span>
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
