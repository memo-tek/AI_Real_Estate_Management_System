"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  Calendar,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { updateLeadStatusAndNotesAction } from "@/app/dashboard/leads/actions";
import {
  Badge,
  Button,
  FormField,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import {
  LEAD_STATUS_OPTIONS,
  getLeadSourceLabel,
  getLeadStatusBadgeVariant,
  getLeadStatusLabel,
  type LeadRow,
} from "@/lib/leads/types";
import {
  getListingTypeLabel,
  getPropertyTypeLabel,
} from "@/lib/properties/types";
import { formatCurrencyEGP, formatDateTimeAr } from "@/lib/utils";

interface LeadDetailsModalProps {
  open: boolean;
  onClose: () => void;
  lead: LeadRow;
  onEdit: (lead: LeadRow) => void;
  onRequestDelete: (lead: LeadRow) => void;
  onSuccess: () => void;
}

export function LeadDetailsModal({
  open,
  onClose,
  lead,
  onEdit,
  onRequestDelete,
  onSuccess,
}: LeadDetailsModalProps) {
  const [status, setStatus] = useState(lead.status);
  const [notes, setNotes] = useState(lead.notes ?? "");
  const [isPending, startTransition] = useTransition();

  function handleQuickSave() {
    startTransition(async () => {
      const result = await updateLeadStatusAndNotesAction(
        lead.id,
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

  const budgetDisplay =
    lead.budget_min !== null || lead.budget_max !== null
      ? `${lead.budget_min !== null ? formatCurrencyEGP(lead.budget_min) : "—"} إلى ${lead.budget_max !== null ? formatCurrencyEGP(lead.budget_max) : "—"}`
      : "غير محددة";

  const prefLocation = [lead.preferred_city, lead.preferred_neighborhood]
    .filter(Boolean)
    .join(" — ");

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={lead.full_name}
      description={`المصدر: ${getLeadSourceLabel(lead.source)}`}
      maxWidthClass="max-w-3xl"
      footer={
        <>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              onClose();
              onRequestDelete(lead);
            }}
          >
            <Trash2 className="h-4 w-4" />
            <span>حذف العميل</span>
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
                onEdit(lead);
              }}
            >
              <Pencil className="h-4 w-4" />
              <span>تعديل كامل</span>
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-5">
        {/* Header Badges */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={getLeadStatusBadgeVariant(lead.status)} dot>
              {getLeadStatusLabel(lead.status)}
            </Badge>
            <Badge variant="outline">{getLeadSourceLabel(lead.source)}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              أضيف: {formatDateTimeAr(lead.created_at)}
            </span>
            {lead.updated_at ? (
              <span>· حُدّث: {formatDateTimeAr(lead.updated_at)}</span>
            ) : null}
          </div>
        </div>

        {/* Contact & Preferences Grid */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Phone className="h-3.5 w-3.5 text-royal-600" />
              <span>رقم الهاتف</span>
            </div>
            <p dir="ltr" className="text-sm font-bold text-slate-900 text-right tabular-nums">
              {lead.phone}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Mail className="h-3.5 w-3.5 text-emerald-600" />
              <span>البريد الإلكتروني</span>
            </div>
            <p dir="ltr" className="text-sm font-medium text-slate-900 text-right truncate">
              {lead.email || "غير مسجل"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Wallet className="h-3.5 w-3.5 text-amber-600" />
              <span>نطاق الميزانية</span>
            </div>
            <p className="text-sm font-bold text-slate-900 tabular-nums">
              {budgetDisplay}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Building2 className="h-3.5 w-3.5 text-royal-600" />
              <span>تفضيلات الوحدة</span>
            </div>
            <p className="text-sm font-medium text-slate-900">
              {lead.preferred_property_type
                ? getPropertyTypeLabel(lead.preferred_property_type)
                : "أي نوع"}{" "}
              ·{" "}
              {lead.preferred_listing_type
                ? getListingTypeLabel(lead.preferred_listing_type)
                : "بيع/إيجار"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-3.5 space-y-1 sm:col-span-2">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              <span>الموقع المفضل</span>
            </div>
            <p className="text-sm font-medium text-slate-900">
              {prefLocation || "غير محدد"}
            </p>
          </div>
        </div>

        {/* Inline Status & Internal Notes Editor */}
        <div className="rounded-2xl border border-royal-100 bg-royal-50/35 p-4 space-y-4">
          <h4 className="text-sm font-bold text-slate-900">
            تحديث سريع للحالة والملاحظات الداخلية
          </h4>

          <FormField label="حالة المتابعة" htmlFor="quick-lead-status">
            <Select
              id="quick-lead-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={isPending}
            >
              {LEAD_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {!LEAD_STATUS_OPTIONS.some((opt) => opt.value === status) && status ? (
                <option value={status}>{status}</option>
              ) : null}
            </Select>
          </FormField>

          <FormField label="الملاحظات الداخلية" htmlFor="quick-lead-notes">
            <Textarea
              id="quick-lead-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="سجّل ملخص المكالمة أو التحديثات هنا..."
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
