"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { updateAppointmentStatusAndNotesAction } from "@/app/dashboard/appointments/actions";
import { AppointmentDetailsModal } from "@/components/appointments/appointment-details-modal";
import { AppointmentFormModal } from "@/components/appointments/appointment-form-modal";
import { DeleteAppointmentModal } from "@/components/appointments/delete-appointment-modal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  DataTable,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatCard,
  type DataTableColumn,
} from "@/components/ui";
import {
  APPOINTMENT_SORT_OPTIONS,
  APPOINTMENT_STATUS_OPTIONS,
  APPOINTMENT_TIMEFRAME_OPTIONS,
  getAppointmentStatusBadgeVariant,
  getAppointmentStatusLabel,
  type AppointmentLeadOption,
  type AppointmentPropertyOption,
  type AppointmentSortKey,
  type AppointmentStats,
  type AppointmentTimeframe,
  type AppointmentWithRelations,
} from "@/lib/appointments/types";
import { formatDateTimeAr, formatNumberAr } from "@/lib/utils";

interface AppointmentsWorkspaceProps {
  items: AppointmentWithRelations[];
  stats: AppointmentStats;
  leads: AppointmentLeadOption[];
  properties: AppointmentPropertyOption[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  errorMessage: string | null;
  initialFilters: {
    q: string;
    status: string;
    timeframe: AppointmentTimeframe;
    lead_id: string;
    property_id: string;
    sort: AppointmentSortKey;
  };
}

export function AppointmentsWorkspace({
  items,
  stats,
  leads,
  properties,
  totalCount,
  page,
  pageSize,
  totalPages,
  errorMessage,
  initialFilters,
}: AppointmentsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startNavTransition] = useTransition();
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const [searchValue, setSearchValue] = useState(initialFilters.q);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAppointmentId, setEditingAppointmentId] = useState<
    string | null
  >(null);
  const [detailAppointmentId, setDetailAppointmentId] = useState<string | null>(
    null
  );
  const [deletingAppointmentId, setDeletingAppointmentId] = useState<
    string | null
  >(null);

  const editingAppointment = useMemo(
    () => items.find((a) => a.id === editingAppointmentId) ?? null,
    [items, editingAppointmentId]
  );
  const detailAppointment = useMemo(
    () => items.find((a) => a.id === detailAppointmentId) ?? null,
    [items, detailAppointmentId]
  );
  const deletingAppointment = useMemo(
    () => items.find((a) => a.id === deletingAppointmentId) ?? null,
    [items, deletingAppointmentId]
  );

  function updateQueryParams(
    updates: Record<string, string | null>,
    resetPage = true
  ) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (!val || val === "all") {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    }
    if (resetPage) params.delete("page");
    const qs = params.toString();
    startNavTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  useEffect(() => {
    if (searchValue === initialFilters.q) return;
    const timer = setTimeout(() => {
      updateQueryParams({ q: searchValue.trim() || null }, true);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue]);

  const hasActiveFilters = Boolean(
    initialFilters.q ||
      (initialFilters.status && initialFilters.status !== "all") ||
      (initialFilters.timeframe && initialFilters.timeframe !== "all") ||
      (initialFilters.lead_id && initialFilters.lead_id !== "all") ||
      (initialFilters.property_id && initialFilters.property_id !== "all") ||
      (initialFilters.sort && initialFilters.sort !== "scheduled_desc")
  );

  function handleResetFilters() {
    setSearchValue("");
    startNavTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  function handleRefresh() {
    startNavTransition(() => {
      router.refresh();
    });
  }

  async function handleInlineStatusChange(
    appointment: AppointmentWithRelations,
    nextStatus: string
  ) {
    if (nextStatus === appointment.status || updatingStatusId) return;
    setUpdatingStatusId(appointment.id);
    try {
      const result = await updateAppointmentStatusAndNotesAction(
        appointment.id,
        nextStatus,
        appointment.notes ?? ""
      );
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("تم تحديث حالة الموعد.");
      handleRefresh();
    } finally {
      setUpdatingStatusId(null);
    }
  }

  const columns: DataTableColumn<AppointmentWithRelations>[] = [
    {
      key: "lead",
      header: "العميل",
      render: (appt) => (
        <div className="min-w-[160px]">
          <button
            type="button"
            onClick={() => setDetailAppointmentId(appt.id)}
            className="font-bold text-slate-900 hover:text-royal-600 text-right cursor-pointer"
          >
            {appt.lead?.full_name ?? "عميل غير معروف"}
          </button>
          {appt.lead?.phone ? (
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Phone className="h-3 w-3 shrink-0" />
              <span dir="ltr" className="tabular-nums">
                {appt.lead.phone}
              </span>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: "property",
      header: "العقار",
      render: (appt) => {
        const loc = [appt.property?.city, appt.property?.neighborhood]
          .filter(Boolean)
          .join(" — ");
        return (
          <div className="min-w-[180px] space-y-0.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-royal-600" />
              <span className="truncate max-w-[220px]">
                {appt.property?.title ?? "عقار غير معروف"}
              </span>
            </div>
            <p className="text-slate-500 truncate max-w-[220px]">
              {loc || "بدون موقع محدد"}
            </p>
          </div>
        );
      },
    },
    {
      key: "scheduled_at",
      header: "تاريخ ووقت الموعد",
      render: (appt) => (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
          <CalendarClock className="h-3.5 w-3.5 text-royal-600 shrink-0" />
          <span>{formatDateTimeAr(appt.scheduled_at)}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "الحالة",
      render: (appt) => {
        const isUpdating = updatingStatusId === appt.id;
        return (
          <div className="flex items-center gap-2 min-w-[165px]">
            <Badge
              variant={getAppointmentStatusBadgeVariant(appt.status)}
              dot
            >
              {getAppointmentStatusLabel(appt.status)}
            </Badge>
            <select
              aria-label="تغيير حالة الموعد"
              value={appt.status}
              disabled={isUpdating || isNavigating}
              onChange={(e) => handleInlineStatusChange(appt, e.target.value)}
              className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:border-slate-300 focus:border-royal-600 focus:outline-none cursor-pointer disabled:opacity-50"
            >
              {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {!APPOINTMENT_STATUS_OPTIONS.some(
                (opt) => opt.value === appt.status
              ) ? (
                <option value={appt.status}>{appt.status}</option>
              ) : null}
            </select>
          </div>
        );
      },
    },
    {
      key: "notes",
      header: "ملاحظات",
      render: (appt) => (
        <span className="block max-w-[200px] truncate text-xs text-slate-500">
          {appt.notes || "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "الإجراءات",
      render: (appt) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDetailAppointmentId(appt.id)}
            aria-label="تفاصيل الموعد"
            title="التفاصيل والملاحظات"
            className="h-8 w-8"
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditingAppointmentId(appt.id);
              setFormOpen(true);
            }}
            aria-label="تعديل الموعد"
            title="تعديل"
            className="h-8 w-8"
          >
            <Pencil className="h-4 w-4 text-royal-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeletingAppointmentId(appt.id)}
            aria-label="حذف الموعد"
            title="حذف"
            className="h-8 w-8 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  const startRange = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRange = Math.min(page * pageSize, totalCount);

  return (
    <div className="space-y-6">
      <PageHeader
        title="المواعيد والمعاينات"
        description="تنظيم جدول المعاينات العقارية وربطها بالعملاء والوحدات ومتابعة حالتها."
        badge={{
          label: `${formatNumberAr(stats.total)} موعد`,
          variant: "success",
          dot: true,
        }}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditingAppointmentId(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>جدولة موعد جديد</span>
          </Button>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="إجمالي المواعيد"
          value={formatNumberAr(stats.total)}
          icon={CalendarClock}
          accent="royal"
        />
        <StatCard
          title="مواعيد نشطة / منتظرة"
          value={formatNumberAr(stats.pendingCount)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="مواعيد اليوم"
          value={formatNumberAr(stats.todayCount)}
          icon={CalendarCheck}
          accent="navy"
        />
        <StatCard
          title="معاينات مكتملة"
          value={formatNumberAr(stats.completedCount)}
          icon={CheckCircle2}
          accent="emerald"
        />
      </section>

      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="ابحث باسم العميل، الهاتف، العقار، الملاحظات..."
                className="pr-10"
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="تصفية حسب الحالة"
                value={initialFilters.status || "all"}
                onChange={(e) =>
                  updateQueryParams({ status: e.target.value }, true)
                }
              >
                <option value="all">كل الحالات</option>
                {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="تصفية حسب الفترة الزمنية"
                value={initialFilters.timeframe || "all"}
                onChange={(e) =>
                  updateQueryParams({ timeframe: e.target.value }, true)
                }
              >
                {APPOINTMENT_TIMEFRAME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="تصفية حسب العميل"
                value={initialFilters.lead_id || "all"}
                onChange={(e) =>
                  updateQueryParams({ lead_id: e.target.value }, true)
                }
              >
                <option value="all">كل العملاء</option>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.full_name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="ترتيب المواعيد"
                value={initialFilters.sort || "scheduled_desc"}
                onChange={(e) =>
                  updateQueryParams({ sort: e.target.value }, true)
                }
              >
                {APPOINTMENT_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {properties.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-4">
                <Select
                  aria-label="تصفية حسب العقار"
                  value={initialFilters.property_id || "all"}
                  onChange={(e) =>
                    updateQueryParams({ property_id: e.target.value }, true)
                  }
                >
                  <option value="all">كل العقارات</option>
                  {properties.map((prop) => (
                    <option key={prop.id} value={prop.id}>
                      {prop.title}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <span>
                النتائج:{" "}
                <strong className="text-slate-800 tabular-nums">
                  {formatNumberAr(totalCount)}
                </strong>
              </span>
              {isNavigating ? (
                <span className="text-royal-600 font-semibold">
                  جاري التحديث...
                </span>
              ) : null}
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-royal-600 font-semibold hover:text-royal-700 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة ضبط الفلاتر</span>
              </button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        data={items}
        rowKey={(row) => row.id}
        loading={isNavigating}
        emptyState={
          <EmptyState
            icon={CalendarClock}
            title={
              hasActiveFilters
                ? "لا توجد مواعيد مطابقة لخيارات البحث"
                : "لا توجد مواعيد مجدولة بعد"
            }
            description={
              hasActiveFilters
                ? "جرّب تغيير حالة الموعد أو الفترة الزمنية أو إزالة الفلاتر."
                : "ابدأ بجدولة أول موعد معاينة وربطه بالعميل والعقار المناسب."
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={handleResetFilters}>
                  <RotateCcw className="h-4 w-4" />
                  <span>إظهار كل المواعيد</span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    setEditingAppointmentId(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>جدولة أول موعد</span>
                </Button>
              )
            }
          />
        }
      />

      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 text-xs text-slate-600">
          <span className="tabular-nums">
            عرض {formatNumberAr(startRange)} - {formatNumberAr(endRange)} من
            أصل {formatNumberAr(totalCount)} موعد
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isNavigating}
              onClick={() =>
                updateQueryParams({ page: String(page - 1) }, false)
              }
            >
              <ChevronRight className="h-4 w-4" />
              <span>السابق</span>
            </Button>
            <span className="px-2 font-semibold text-slate-800 tabular-nums">
              صفحة {formatNumberAr(page)} من {formatNumberAr(totalPages)}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isNavigating}
              onClick={() =>
                updateQueryParams({ page: String(page + 1) }, false)
              }
            >
              <span>التالي</span>
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {formOpen ? (
        <AppointmentFormModal
          key={editingAppointment?.id ?? "create"}
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditingAppointmentId(null);
          }}
          appointment={editingAppointment}
          leads={leads}
          properties={properties}
          defaultLeadId={
            initialFilters.lead_id !== "all"
              ? initialFilters.lead_id
              : undefined
          }
          defaultPropertyId={
            initialFilters.property_id !== "all"
              ? initialFilters.property_id
              : undefined
          }
          onSuccess={handleRefresh}
        />
      ) : null}

      {detailAppointment ? (
        <AppointmentDetailsModal
          key={detailAppointment.id}
          open={Boolean(detailAppointment)}
          onClose={() => setDetailAppointmentId(null)}
          appointment={detailAppointment}
          onEdit={(appt) => {
            setEditingAppointmentId(appt.id);
            setFormOpen(true);
          }}
          onRequestDelete={(appt) => setDeletingAppointmentId(appt.id)}
          onSuccess={handleRefresh}
        />
      ) : null}

      {deletingAppointment ? (
        <DeleteAppointmentModal
          key={deletingAppointment.id}
          open={Boolean(deletingAppointment)}
          onClose={() => setDeletingAppointmentId(null)}
          appointment={deletingAppointment}
          onSuccess={handleRefresh}
        />
      ) : null}
    </div>
  );
}
