"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { DeleteLeadModal } from "@/components/leads/delete-lead-modal";
import { LeadDetailsModal } from "@/components/leads/lead-details-modal";
import { LeadFormModal } from "@/components/leads/lead-form-modal";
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
  LEAD_SORT_OPTIONS,
  LEAD_SOURCE_OPTIONS,
  LEAD_STATUS_OPTIONS,
  getLeadSourceLabel,
  getLeadStatusBadgeVariant,
  getLeadStatusLabel,
  type LeadRow,
  type LeadSortKey,
  type LeadStats,
} from "@/lib/leads/types";
import {
  PROPERTY_TYPE_OPTIONS,
  getPropertyTypeLabel,
} from "@/lib/properties/types";
import { formatCurrencyEGP, formatDateAr, formatNumberAr } from "@/lib/utils";

interface LeadsWorkspaceProps {
  items: LeadRow[];
  stats: LeadStats;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  errorMessage: string | null;
  initialFilters: {
    q: string;
    status: string;
    source: string;
    preferred_property_type: string;
    sort: LeadSortKey;
  };
}

export function LeadsWorkspace({
  items,
  stats,
  totalCount,
  page,
  pageSize,
  totalPages,
  errorMessage,
  initialFilters,
}: LeadsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startNavTransition] = useTransition();

  const [searchValue, setSearchValue] = useState(initialFilters.q);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [detailLeadId, setDetailLeadId] = useState<string | null>(null);
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);

  const editingLead = useMemo(
    () => items.find((l) => l.id === editingLeadId) ?? null,
    [items, editingLeadId]
  );
  const detailLead = useMemo(
    () => items.find((l) => l.id === detailLeadId) ?? null,
    [items, detailLeadId]
  );
  const deletingLead = useMemo(
    () => items.find((l) => l.id === deletingLeadId) ?? null,
    [items, deletingLeadId]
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
      (initialFilters.source && initialFilters.source !== "all") ||
      (initialFilters.preferred_property_type &&
        initialFilters.preferred_property_type !== "all") ||
      (initialFilters.sort && initialFilters.sort !== "newest")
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

  const columns: DataTableColumn<LeadRow>[] = [
    {
      key: "lead",
      header: "العميل",
      render: (lead) => (
        <div className="min-w-[180px]">
          <button
            type="button"
            onClick={() => setDetailLeadId(lead.id)}
            className="font-bold text-slate-900 hover:text-royal-600 text-right cursor-pointer"
          >
            {lead.full_name}
          </button>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <Phone className="h-3 w-3 shrink-0" />
            <span dir="ltr" className="tabular-nums">
              {lead.phone}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "preferences",
      header: "التفضيلات",
      render: (lead) => {
        const loc = [lead.preferred_city, lead.preferred_neighborhood]
          .filter(Boolean)
          .join(" — ");
        return (
          <div className="text-xs space-y-0.5 min-w-[140px]">
            <p className="font-semibold text-slate-800">
              {lead.preferred_property_type
                ? getPropertyTypeLabel(lead.preferred_property_type)
                : "غير محدد"}
            </p>
            <p className="text-slate-500 truncate max-w-[180px]">
              {loc || "بدون منطقة محددة"}
            </p>
          </div>
        );
      },
    },
    {
      key: "budget",
      header: "الميزانية",
      render: (lead) => (
        <span className="text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
          {lead.budget_min !== null || lead.budget_max !== null
            ? `${lead.budget_min !== null ? formatCurrencyEGP(lead.budget_min) : "—"} - ${lead.budget_max !== null ? formatCurrencyEGP(lead.budget_max) : "—"}`
            : "غير محددة"}
        </span>
      ),
    },
    {
      key: "source",
      header: "المصدر",
      render: (lead) => (
        <Badge variant="outline">{getLeadSourceLabel(lead.source)}</Badge>
      ),
    },
    {
      key: "status",
      header: "الحالة",
      render: (lead) => (
        <Badge variant={getLeadStatusBadgeVariant(lead.status)} dot>
          {getLeadStatusLabel(lead.status)}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "تاريخ الإضافة",
      render: (lead) => (
        <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          {formatDateAr(lead.created_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "الإجراءات",
      render: (lead) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDetailLeadId(lead.id)}
            aria-label="عرض التفاصيل"
            title="التفاصيل والملاحظات"
            className="h-8 w-8"
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditingLeadId(lead.id);
              setFormOpen(true);
            }}
            aria-label="تعديل العميل"
            title="تعديل"
            className="h-8 w-8"
          >
            <Pencil className="h-4 w-4 text-royal-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeletingLeadId(lead.id)}
            aria-label="حذف العميل"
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
        title="العملاء المحتملون"
        description="إدارة استفسارات المشترين، تفضيلات البحث، حالات التواصل، والملاحظات الداخلية."
        badge={{
          label: `${formatNumberAr(stats.total)} عميل`,
          variant: "success",
          dot: true,
        }}
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setEditingLeadId(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>إضافة عميل محتمل</span>
          </Button>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="إجمالي العملاء"
          value={formatNumberAr(stats.total)}
          icon={Users}
          accent="royal"
        />
        <StatCard
          title="عملاء جدد"
          value={formatNumberAr(stats.newCount)}
          icon={Sparkles}
          accent="amber"
        />
        <StatCard
          title="قيد المتابعة النشطة"
          value={formatNumberAr(stats.activeCount)}
          icon={TrendingUp}
          accent="navy"
        />
        <StatCard
          title="صفقات مغلقة بنجاح"
          value={formatNumberAr(stats.wonCount)}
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
                placeholder="ابحث بالاسم، الهاتف، المدينة، الملاحظات..."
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
                {LEAD_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="تصفية حسب المصدر"
                value={initialFilters.source || "all"}
                onChange={(e) =>
                  updateQueryParams({ source: e.target.value }, true)
                }
              >
                <option value="all">كل المصادر</option>
                {LEAD_SOURCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="تصفية حسب النوع المفضل"
                value={initialFilters.preferred_property_type || "all"}
                onChange={(e) =>
                  updateQueryParams(
                    { preferred_property_type: e.target.value },
                    true
                  )
                }
              >
                <option value="all">كل الأنواع</option>
                {PROPERTY_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="ترتيب النتائج"
                value={initialFilters.sort || "newest"}
                onChange={(e) =>
                  updateQueryParams({ sort: e.target.value }, true)
                }
              >
                {LEAD_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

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
            icon={Users}
            title={
              hasActiveFilters
                ? "لا يوجد عملاء مطابقون لخيارات البحث"
                : "لا يوجد عملاء محتملون بعد"
            }
            description={
              hasActiveFilters
                ? "جرّب تعديل البحث أو إزالة الفلاتر لعرض جميع العملاء."
                : "ابدأ بإضافة أول عميل محتمل لتتبع التواصل والميزانية والملاحظات."
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={handleResetFilters}>
                  <RotateCcw className="h-4 w-4" />
                  <span>إظهار كل العملاء</span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    setEditingLeadId(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>إضافة أول عميل</span>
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
            أصل {formatNumberAr(totalCount)} عميل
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
        <LeadFormModal
          key={editingLead?.id ?? "create"}
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditingLeadId(null);
          }}
          lead={editingLead}
          onSuccess={handleRefresh}
        />
      ) : null}

      {detailLead ? (
        <LeadDetailsModal
          key={detailLead.id}
          open={Boolean(detailLead)}
          onClose={() => setDetailLeadId(null)}
          lead={detailLead}
          onEdit={(lead) => {
            setEditingLeadId(lead.id);
            setFormOpen(true);
          }}
          onRequestDelete={(lead) => setDeletingLeadId(lead.id)}
          onSuccess={handleRefresh}
        />
      ) : null}

      {deletingLead ? (
        <DeleteLeadModal
          key={deletingLead.id}
          open={Boolean(deletingLead)}
          onClose={() => setDeletingLeadId(null)}
          lead={deletingLead}
          onSuccess={handleRefresh}
        />
      ) : null}
    </div>
  );
}
