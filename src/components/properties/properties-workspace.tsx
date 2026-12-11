"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Images,
  LayoutGrid,
  List,
  MapPin,
  Maximize2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { DeletePropertyModal } from "@/components/properties/delete-property-modal";
import { PropertyDetailsModal } from "@/components/properties/property-details-modal";
import { PropertyFormModal } from "@/components/properties/property-form-modal";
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
  LISTING_TYPE_OPTIONS,
  PROPERTY_SORT_OPTIONS,
  PROPERTY_STATUS_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  getListingTypeLabel,
  getPropertyStatusBadgeVariant,
  getPropertyStatusLabel,
  getPropertyTypeLabel,
  type PropertySortKey,
  type PropertyStats,
  type PropertyWithImages,
} from "@/lib/properties/types";
import { cn, formatCurrencyEGP, formatNumberAr } from "@/lib/utils";

interface PropertiesWorkspaceProps {
  items: PropertyWithImages[];
  stats: PropertyStats;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  errorMessage: string | null;
  initialFilters: {
    q: string;
    status: string;
    property_type: string;
    listing_type: string;
    sort: PropertySortKey;
  };
}

export function PropertiesWorkspace({
  items,
  stats,
  totalCount,
  page,
  pageSize,
  totalPages,
  errorMessage,
  initialFilters,
}: PropertiesWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, startNavTransition] = useTransition();

  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [searchValue, setSearchValue] = useState(initialFilters.q);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(
    null
  );
  const [detailPropertyId, setDetailPropertyId] = useState<string | null>(null);
  const [deletingPropertyId, setDeletingPropertyId] = useState<string | null>(
    null
  );

  const editingProperty = useMemo(
    () => items.find((p) => p.id === editingPropertyId) ?? null,
    [items, editingPropertyId]
  );
  const detailProperty = useMemo(
    () => items.find((p) => p.id === detailPropertyId) ?? null,
    [items, detailPropertyId]
  );
  const deletingProperty = useMemo(
    () => items.find((p) => p.id === deletingPropertyId) ?? null,
    [items, deletingPropertyId]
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
    if (resetPage) {
      params.delete("page");
    }
    const qs = params.toString();
    startNavTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  // Debounce search query updates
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
      (initialFilters.property_type && initialFilters.property_type !== "all") ||
      (initialFilters.listing_type && initialFilters.listing_type !== "all") ||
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

  function openCreateModal() {
    setEditingPropertyId(null);
    setFormOpen(true);
  }

  function openEditModal(property: PropertyWithImages) {
    setEditingPropertyId(property.id);
    setFormOpen(true);
  }

  const columns: DataTableColumn<PropertyWithImages>[] = [
    {
      key: "property",
      header: "العقار",
      render: (prop) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            {prop.primaryImageUrl ? (
              <Image
                src={prop.primaryImageUrl}
                alt={prop.title}
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-400">
                <Building2 className="h-4 w-4" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setDetailPropertyId(prop.id)}
              className="font-bold text-slate-900 hover:text-royal-600 text-right truncate block max-w-[240px] cursor-pointer"
            >
              {prop.title}
            </button>
            <p className="text-xs text-slate-500 truncate max-w-[240px]">
              {[prop.city, prop.neighborhood].filter(Boolean).join(" — ") ||
                prop.address ||
                "بدون موقع محدد"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "النوع والعرض",
      render: (prop) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline">
            {getPropertyTypeLabel(prop.property_type)}
          </Badge>
          <Badge variant="primary">
            {getListingTypeLabel(prop.listing_type)}
          </Badge>
        </div>
      ),
    },
    {
      key: "price",
      header: "السعر",
      render: (prop) => (
        <span className="font-bold text-slate-900 tabular-nums whitespace-nowrap">
          {formatCurrencyEGP(prop.price)}
        </span>
      ),
    },
    {
      key: "area",
      header: "المساحة",
      render: (prop) => (
        <span className="text-slate-600 tabular-nums whitespace-nowrap">
          {prop.area !== null ? `${prop.area} م²` : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "الحالة",
      render: (prop) => (
        <Badge variant={getPropertyStatusBadgeVariant(prop.status)} dot>
          {getPropertyStatusLabel(prop.status)}
        </Badge>
      ),
    },
    {
      key: "images",
      header: "الصور",
      render: (prop) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 tabular-nums">
          <Images className="h-3.5 w-3.5 text-slate-400" />
          {prop.images.length}
        </span>
      ),
    },
    {
      key: "actions",
      header: "الإجراءات",
      render: (prop) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDetailPropertyId(prop.id)}
            aria-label="عرض التفاصيل"
            title="عرض التفاصيل والصور"
            className="h-8 w-8"
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openEditModal(prop)}
            aria-label="تعديل العقار"
            title="تعديل"
            className="h-8 w-8"
          >
            <Pencil className="h-4 w-4 text-royal-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeletingPropertyId(prop.id)}
            aria-label="حذف العقار"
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
        title="إدارة العقارات"
        description="عرض وإضافة وتحديث الوحدات العقارية وإدارة صورها عبر التخزين الخاص الآمن."
        badge={{
          label: `${formatNumberAr(stats.total)} عقار`,
          variant: "primary",
          dot: true,
        }}
        actions={
          <Button variant="primary" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            <span>إضافة عقار جديد</span>
          </Button>
        }
      />

      {/* Live Stats Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="إجمالي العقارات"
          value={formatNumberAr(stats.total)}
          icon={Building2}
          accent="royal"
        />
        <StatCard
          title="عقارات متاحة"
          value={formatNumberAr(stats.available)}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="عقارات محجوزة"
          value={formatNumberAr(stats.reserved)}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="مباعة / مؤجرة"
          value={formatNumberAr(stats.closed)}
          icon={Tag}
          accent="navy"
        />
      </section>

      {/* Search, Filter, Sort & View Switcher */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="ابحث بالعنوان، المدينة، الحي..."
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
                {PROPERTY_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="تصفية حسب النوع"
                value={initialFilters.property_type || "all"}
                onChange={(e) =>
                  updateQueryParams({ property_type: e.target.value }, true)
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
                aria-label="تصفية حسب العرض"
                value={initialFilters.listing_type || "all"}
                onChange={(e) =>
                  updateQueryParams({ listing_type: e.target.value }, true)
                }
              >
                <option value="all">بيع وإيجار</option>
                {LISTING_TYPE_OPTIONS.map((opt) => (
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
                {PROPERTY_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-3 text-xs text-slate-500">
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

            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  viewMode === "grid"
                    ? "bg-white text-royal-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>شبكة</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  viewMode === "table"
                    ? "bg-white text-royal-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <List className="h-3.5 w-3.5" />
                <span>جدول</span>
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {/* Content: Grid or Table */}
      {items.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={
            hasActiveFilters
              ? "لا توجد عقارات مطابقة لخيارات البحث"
              : "لا توجد عقارات مضافة بعد"
          }
          description={
            hasActiveFilters
              ? "جرّب تعديل كلمات البحث أو إزالة بعض الفلاتر لعرض جميع الوحدات."
              : "ابدأ بإضافة أول وحدة عقارية مع صورها ليتم حفظها وإدارتها هنا."
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" onClick={handleResetFilters}>
                <RotateCcw className="h-4 w-4" />
                <span>إظهار كل العقارات</span>
              </Button>
            ) : (
              <Button variant="primary" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                <span>إضافة أول عقار</span>
              </Button>
            )
          }
        />
      ) : viewMode === "table" ? (
        <DataTable
          columns={columns}
          data={items}
          rowKey={(row) => row.id}
          loading={isNavigating}
        />
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 transition-opacity",
            isNavigating && "opacity-70"
          )}
        >
          {items.map((prop) => {
            const locationLabel =
              [prop.city, prop.neighborhood].filter(Boolean).join(" — ") ||
              prop.address ||
              "الموقع غير محدد";

            return (
              <Card
                key={prop.id}
                hoverable
                className="overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    onClick={() => setDetailPropertyId(prop.id)}
                    className="relative aspect-[16/10] w-full bg-slate-100 cursor-pointer overflow-hidden group"
                  >
                    {prop.primaryImageUrl ? (
                      <Image
                        src={prop.primaryImageUrl}
                        alt={prop.title}
                        fill
                        unoptimized
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-400">
                        <Building2 className="h-8 w-8" />
                        <span className="text-xs">بدون صورة</span>
                      </div>
                    )}

                    <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                      <Badge
                        variant={getPropertyStatusBadgeVariant(prop.status)}
                        dot
                        className="shadow-xs"
                      >
                        {getPropertyStatusLabel(prop.status)}
                      </Badge>
                      <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs tabular-nums">
                        <Images className="h-3 w-3" />
                        {prop.images.length}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-royal-600">
                        {getPropertyTypeLabel(prop.property_type)} ·{" "}
                        {getListingTypeLabel(prop.listing_type)}
                      </span>
                      {prop.area !== null ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 tabular-nums">
                          <Maximize2 className="h-3 w-3" />
                          {prop.area} م²
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <h3
                        onClick={() => setDetailPropertyId(prop.id)}
                        className="text-base font-bold text-slate-900 line-clamp-1 cursor-pointer hover:text-royal-600"
                      >
                        {prop.title}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 line-clamp-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{locationLabel}</span>
                      </p>
                    </div>

                    <div className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatCurrencyEGP(prop.price)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDetailPropertyId(prop.id)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>التفاصيل</span>
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(prop)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>تعديل</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingPropertyId(prop.id)}
                      aria-label="حذف العقار"
                      className="h-9 w-9 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 text-xs text-slate-600">
          <span className="tabular-nums">
            عرض {formatNumberAr(startRange)} - {formatNumberAr(endRange)} من
            أصل {formatNumberAr(totalCount)} عقار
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

      {/* Modals */}
      {formOpen ? (
        <PropertyFormModal
          key={editingProperty?.id ?? "create"}
          open={formOpen}
          onClose={() => {
            setFormOpen(false);
            setEditingPropertyId(null);
          }}
          property={editingProperty}
          onSuccess={handleRefresh}
        />
      ) : null}

      {detailProperty ? (
        <PropertyDetailsModal
          key={detailProperty.id}
          open={Boolean(detailProperty)}
          onClose={() => setDetailPropertyId(null)}
          property={detailProperty}
          onEdit={(prop) => openEditModal(prop)}
          onRequestDelete={(prop) => setDeletingPropertyId(prop.id)}
          onRefresh={handleRefresh}
        />
      ) : null}

      {deletingProperty ? (
        <DeletePropertyModal
          key={deletingProperty.id}
          open={Boolean(deletingProperty)}
          onClose={() => setDeletingPropertyId(null)}
          property={deletingProperty}
          onSuccess={handleRefresh}
        />
      ) : null}
    </div>
  );
}
