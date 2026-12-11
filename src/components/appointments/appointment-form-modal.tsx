"use client";

import { useMemo, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  createAppointmentAction,
  updateAppointmentAction,
} from "@/app/dashboard/appointments/actions";
import {
  Button,
  FormField,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import {
  APPOINTMENT_STATUS_OPTIONS,
  type AppointmentLeadOption,
  type AppointmentPropertyOption,
  type AppointmentWithRelations,
} from "@/lib/appointments/types";
import {
  appointmentFormSchema,
  type AppointmentFormValues,
} from "@/lib/appointments/validation";

interface AppointmentFormModalProps {
  open: boolean;
  onClose: () => void;
  appointment: AppointmentWithRelations | null;
  leads: AppointmentLeadOption[];
  properties: AppointmentPropertyOption[];
  defaultLeadId?: string;
  defaultPropertyId?: string;
  onSuccess: () => void;
}

function splitLocalDateAndTime(isoString?: string | null): {
  date: string;
  time: string;
} {
  if (!isoString) {
    const now = new Date();
    now.setHours(now.getHours() + 1, 0, 0, 0);
    return formatDateAndTimeParts(now);
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return { date: "", time: "10:00" };
  }
  return formatDateAndTimeParts(parsed);
}

function formatDateAndTimeParts(date: Date): { date: string; time: string } {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
  };
}

function getDefaults(
  appointment: AppointmentWithRelations | null,
  defaultLeadId?: string,
  defaultPropertyId?: string
): AppointmentFormValues {
  const { date, time } = splitLocalDateAndTime(appointment?.scheduled_at);
  return {
    lead_id: appointment?.lead_id ?? defaultLeadId ?? "",
    property_id: appointment?.property_id ?? defaultPropertyId ?? "",
    scheduled_date: date,
    scheduled_time: time,
    scheduled_at: appointment?.scheduled_at ?? undefined,
    status: appointment?.status ?? "pending",
    notes: appointment?.notes ?? "",
  };
}

export function AppointmentFormModal({
  open,
  onClose,
  appointment,
  leads,
  properties,
  defaultLeadId,
  defaultPropertyId,
  onSuccess,
}: AppointmentFormModalProps) {
  const isEditing = Boolean(appointment);
  const [isPending, startTransition] = useTransition();

  const mergedLeads = useMemo(() => {
    if (
      appointment?.lead &&
      !leads.some((l) => l.id === appointment.lead?.id)
    ) {
      return [appointment.lead, ...leads];
    }
    return leads;
  }, [appointment, leads]);

  const mergedProperties = useMemo(() => {
    if (
      appointment?.property &&
      !properties.some((p) => p.id === appointment.property?.id)
    ) {
      return [appointment.property, ...properties];
    }
    return properties;
  }, [appointment, properties]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: getDefaults(appointment, defaultLeadId, defaultPropertyId),
  });

  const onSubmit = handleSubmit((values) => {
    const formData = new FormData();
    if (appointment) {
      formData.set("id", appointment.id);
    }

    formData.set("lead_id", values.lead_id);
    formData.set("property_id", values.property_id);
    formData.set("scheduled_date", values.scheduled_date);
    formData.set("scheduled_time", values.scheduled_time);

    const localDt = new Date(
      `${values.scheduled_date}T${values.scheduled_time}:00`
    );
    if (!Number.isNaN(localDt.getTime())) {
      formData.set("scheduled_at", localDt.toISOString());
    }

    formData.set("status", values.status);
    formData.set("notes", values.notes);

    startTransition(async () => {
      const result = isEditing
        ? await updateAppointmentAction(formData)
        : await createAppointmentAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      onSuccess();
      onClose();
    });
  });

  const missingEntities =
    mergedLeads.length === 0 || mergedProperties.length === 0;

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={isEditing ? "تعديل بيانات الموعد" : "جدولة موعد معاينة جديد"}
      description={
        isEditing
          ? "قم بتحديث العميل أو العقار أو توقيت المعاينة وحالتها."
          : "اختر العميل المحتمل والعقار المستهدف وحدد تاريخ ووقت المعاينة."
      }
      maxWidthClass="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button
            type="submit"
            form="appointment-crud-form"
            loading={isPending}
            disabled={missingEntities}
          >
            {isEditing ? "حفظ التعديلات" : "تأكيد جدولة الموعد"}
          </Button>
        </>
      }
    >
      <form
        id="appointment-crud-form"
        onSubmit={onSubmit}
        className="space-y-4"
        noValidate
      >
        {missingEntities ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-800 leading-relaxed">
            يتطلب جدولة الموعد وجود عميل محتمل واحد وعقار واحد على الأقل في النظام.
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="العميل المحتمل"
            htmlFor="appt-lead"
            required
            error={errors.lead_id?.message}
            className="sm:col-span-2"
          >
            <Select
              id="appt-lead"
              hasError={Boolean(errors.lead_id)}
              disabled={isPending}
              {...register("lead_id")}
            >
              <option value="">اختر العميل المحتمل...</option>
              {mergedLeads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.full_name} — {lead.phone}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="العقار المطلوب معاينته"
            htmlFor="appt-property"
            required
            error={errors.property_id?.message}
            className="sm:col-span-2"
          >
            <Select
              id="appt-property"
              hasError={Boolean(errors.property_id)}
              disabled={isPending}
              {...register("property_id")}
            >
              <option value="">اختر العقار...</option>
              {mergedProperties.map((prop) => {
                const loc = [prop.city, prop.neighborhood]
                  .filter(Boolean)
                  .join(" - ");
                return (
                  <option key={prop.id} value={prop.id}>
                    {prop.title}
                    {loc ? ` (${loc})` : ""}
                  </option>
                );
              })}
            </Select>
          </FormField>

          <FormField
            label="تاريخ الموعد"
            htmlFor="appt-date"
            required
            error={errors.scheduled_date?.message}
          >
            <Input
              id="appt-date"
              type="date"
              dir="ltr"
              className="text-left tabular-nums"
              hasError={Boolean(errors.scheduled_date)}
              disabled={isPending}
              {...register("scheduled_date")}
            />
          </FormField>

          <FormField
            label="وقت الموعد"
            htmlFor="appt-time"
            required
            error={errors.scheduled_time?.message}
          >
            <Input
              id="appt-time"
              type="time"
              dir="ltr"
              className="text-left tabular-nums"
              hasError={Boolean(errors.scheduled_time)}
              disabled={isPending}
              {...register("scheduled_time")}
            />
          </FormField>

          <FormField
            label="حالة الموعد"
            htmlFor="appt-status"
            required
            error={errors.status?.message}
            className="sm:col-span-2"
          >
            <Select
              id="appt-status"
              hasError={Boolean(errors.status)}
              disabled={isPending}
              {...register("status")}
            >
              {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {appointment?.status &&
              !APPOINTMENT_STATUS_OPTIONS.some(
                (opt) => opt.value === appointment.status
              ) ? (
                <option value={appointment.status}>{appointment.status}</option>
              ) : null}
            </Select>
          </FormField>

          <FormField
            label="ملاحظات المعاينة"
            htmlFor="appt-notes"
            error={errors.notes?.message}
            className="sm:col-span-2"
          >
            <Textarea
              id="appt-notes"
              placeholder="تفاصيل الموقع الدقيق، اسم المندوب المرافق، أو متطلبات العميل..."
              hasError={Boolean(errors.notes)}
              disabled={isPending}
              {...register("notes")}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
