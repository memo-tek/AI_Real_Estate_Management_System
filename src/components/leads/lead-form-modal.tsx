"use client";

import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  createLeadAction,
  updateLeadAction,
} from "@/app/dashboard/leads/actions";
import {
  Button,
  FormField,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import {
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
  type LeadRow,
} from "@/lib/leads/types";
import { leadFormSchema, type LeadFormValues } from "@/lib/leads/validation";
import {
  LISTING_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
} from "@/lib/properties/types";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  lead: LeadRow | null;
  onSuccess: () => void;
}

function getDefaults(lead: LeadRow | null): LeadFormValues {
  return {
    full_name: lead?.full_name ?? "",
    phone: lead?.phone ?? "",
    email: lead?.email ?? "",
    budget_min:
      lead?.budget_min !== null && lead?.budget_min !== undefined
        ? String(lead.budget_min)
        : "",
    budget_max:
      lead?.budget_max !== null && lead?.budget_max !== undefined
        ? String(lead.budget_max)
        : "",
    preferred_property_type: lead?.preferred_property_type ?? "",
    preferred_listing_type: lead?.preferred_listing_type ?? "",
    preferred_city: lead?.preferred_city ?? "",
    preferred_neighborhood: lead?.preferred_neighborhood ?? "",
    source: lead?.source ?? "chatbot",
    status: lead?.status ?? "new",
    notes: lead?.notes ?? "",
  };
}

export function LeadFormModal({
  open,
  onClose,
  lead,
  onSuccess,
}: LeadFormModalProps) {
  const isEditing = Boolean(lead);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: getDefaults(lead),
  });

  const onSubmit = handleSubmit((values) => {
    const formData = new FormData();
    if (lead) {
      formData.set("id", lead.id);
    }

    (Object.keys(values) as Array<keyof LeadFormValues>).forEach((key) => {
      formData.set(key, values[key]);
    });

    startTransition(async () => {
      const result = isEditing
        ? await updateLeadAction(formData)
        : await createLeadAction(formData);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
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
      title={isEditing ? "تعديل بيانات العميل المحتمل" : "إضافة عميل محتمل جديد"}
      description={
        isEditing
          ? "قم بتحديث معلومات التواصل والميزانية والتفضيلات."
          : "أدخل بيانات العميل المحتمل وتفضيلاته العقارية."
      }
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            إلغاء
          </Button>
          <Button type="submit" form="lead-crud-form" loading={isPending}>
            {isEditing ? "حفظ التعديلات" : "إضافة العميل"}
          </Button>
        </>
      }
    >
      <form
        id="lead-crud-form"
        onSubmit={onSubmit}
        className="space-y-4"
        noValidate
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="الاسم الكامل"
            htmlFor="lead-name"
            required
            error={errors.full_name?.message}
          >
            <Input
              id="lead-name"
              placeholder="مثال: أحمد محمود"
              hasError={Boolean(errors.full_name)}
              disabled={isPending}
              {...register("full_name")}
            />
          </FormField>

          <FormField
            label="رقم الهاتف"
            htmlFor="lead-phone"
            required
            error={errors.phone?.message}
          >
            <Input
              id="lead-phone"
              dir="ltr"
              className="text-left tabular-nums"
              placeholder="+20 100 000 0000"
              hasError={Boolean(errors.phone)}
              disabled={isPending}
              {...register("phone")}
            />
          </FormField>

          <FormField
            label="البريد الإلكتروني"
            htmlFor="lead-email"
            error={errors.email?.message}
          >
            <Input
              id="lead-email"
              type="email"
              dir="ltr"
              className="text-left"
              placeholder="client@example.com"
              hasError={Boolean(errors.email)}
              disabled={isPending}
              {...register("email")}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="الحالة"
              htmlFor="lead-status"
              required
              error={errors.status?.message}
            >
              <Select
                id="lead-status"
                hasError={Boolean(errors.status)}
                disabled={isPending}
                {...register("status")}
              >
                {LEAD_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {lead?.status &&
                !LEAD_STATUS_OPTIONS.some((opt) => opt.value === lead.status) ? (
                  <option value={lead.status}>{lead.status}</option>
                ) : null}
              </Select>
            </FormField>

            <FormField
              label="المصدر"
              htmlFor="lead-source"
              error={errors.source?.message}
            >
              <Select
                id="lead-source"
                hasError={Boolean(errors.source)}
                disabled={isPending}
                {...register("source")}
              >
                {LEAD_SOURCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {lead?.source &&
                !LEAD_SOURCE_OPTIONS.some((opt) => opt.value === lead.source) ? (
                  <option value={lead.source}>{lead.source}</option>
                ) : null}
              </Select>
            </FormField>
          </div>

          <FormField
            label="الحد الأدنى للميزانية (ج.م)"
            htmlFor="lead-budget-min"
            error={errors.budget_min?.message}
          >
            <Input
              id="lead-budget-min"
              type="number"
              min="0"
              dir="ltr"
              className="text-left tabular-nums"
              placeholder="2000000"
              hasError={Boolean(errors.budget_min)}
              disabled={isPending}
              {...register("budget_min")}
            />
          </FormField>

          <FormField
            label="الحد الأقصى للميزانية (ج.م)"
            htmlFor="lead-budget-max"
            error={errors.budget_max?.message}
          >
            <Input
              id="lead-budget-max"
              type="number"
              min="0"
              dir="ltr"
              className="text-left tabular-nums"
              placeholder="4500000"
              hasError={Boolean(errors.budget_max)}
              disabled={isPending}
              {...register("budget_max")}
            />
          </FormField>

          <FormField
            label="نوع العقار المفضل"
            htmlFor="lead-pref-type"
            error={errors.preferred_property_type?.message}
          >
            <Select
              id="lead-pref-type"
              disabled={isPending}
              {...register("preferred_property_type")}
            >
              <option value="">غير محدد</option>
              {PROPERTY_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {lead?.preferred_property_type &&
              !PROPERTY_TYPE_OPTIONS.some(
                (opt) => opt.value === lead.preferred_property_type
              ) ? (
                <option value={lead.preferred_property_type}>
                  {lead.preferred_property_type}
                </option>
              ) : null}
            </Select>
          </FormField>

          <FormField
            label="نوع العرض المفضل"
            htmlFor="lead-pref-listing"
            error={errors.preferred_listing_type?.message}
          >
            <Select
              id="lead-pref-listing"
              disabled={isPending}
              {...register("preferred_listing_type")}
            >
              <option value="">غير محدد</option>
              {LISTING_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {lead?.preferred_listing_type &&
              !LISTING_TYPE_OPTIONS.some(
                (opt) => opt.value === lead.preferred_listing_type
              ) ? (
                <option value={lead.preferred_listing_type}>
                  {lead.preferred_listing_type}
                </option>
              ) : null}
            </Select>
          </FormField>

          <FormField
            label="المدينة المفضلة"
            htmlFor="lead-pref-city"
            error={errors.preferred_city?.message}
          >
            <Input
              id="lead-pref-city"
              placeholder="القاهرة الجديدة"
              disabled={isPending}
              {...register("preferred_city")}
            />
          </FormField>

          <FormField
            label="الحي / المنطقة المفضلة"
            htmlFor="lead-pref-neighborhood"
            error={errors.preferred_neighborhood?.message}
          >
            <Input
              id="lead-pref-neighborhood"
              placeholder="التجمع الخامس"
              disabled={isPending}
              {...register("preferred_neighborhood")}
            />
          </FormField>

          <FormField
            label="ملاحظات داخلية"
            htmlFor="lead-notes"
            error={errors.notes?.message}
            className="sm:col-span-2"
          >
            <Textarea
              id="lead-notes"
              placeholder="تفاصيل المكالمات، متطلبات خاصة، مواعيد المتابعة..."
              disabled={isPending}
              {...register("notes")}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
