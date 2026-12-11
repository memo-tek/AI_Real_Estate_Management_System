"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertCircle,
  BarChart3,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Filter,
  PieChart,
  RotateCcw,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import {
  ActivityTimelineChart,
  DistributionBarChart,
  DistributionDonutChart,
} from "@/components/analytics/analytics-charts";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  StatCard,
} from "@/components/ui";
import {
  ANALYTICS_RANGE_OPTIONS,
  type AnalyticsData,
  type AnalyticsDateRangePreset,
} from "@/lib/analytics/types";
import { cn, formatCurrencyEGP, formatNumberAr } from "@/lib/utils";

interface AnalyticsWorkspaceProps {
  data: AnalyticsData;
}

export function AnalyticsWorkspace({ data }: AnalyticsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, startNavTransition] = useTransition();

  const [customFrom, setCustomFrom] = useState(data.from);
  const [customTo, setCustomTo] = useState(data.to);
  const [chartMode, setChartMode] = useState<"area" | "bar">("area");
  const [visibleSeries, setVisibleSeries] = useState({
    properties: true,
    leads: true,
    appointments: true,
  });

  function applyRange(
    nextRange: AnalyticsDateRangePreset,
    fromVal?: string,
    toVal?: string
  ) {
    const params = new URLSearchParams();
    if (nextRange !== "all") {
      params.set("range", nextRange);
    }
    if (nextRange === "custom") {
      if (fromVal) params.set("from", fromVal);
      if (toVal) params.set("to", toVal);
    }
    const qs = params.toString();
    startNavTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function handleCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customFrom && !customTo) return;
    applyRange("custom", customFrom, customTo);
  }

  function toggleSeries(key: "properties" | "leads" | "appointments") {
    setVisibleSeries((prev) => {
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (prev[key] && activeCount === 1) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  }

  const { summary } = data;
  const activeRangeLabel =
    ANALYTICS_RANGE_OPTIONS.find((r) => r.value === data.range)?.label ??
    "كل الفترات";

  return (
    <div className="space-y-6">
      <PageHeader
        title="التحليلات والتقارير"
        description="إحصائيات حقيقية ومباشرة من قاعدة بيانات Supabase للعقارات والعملاء والمواعيد."
        badge={{ label: activeRangeLabel, variant: "primary", dot: true }}
        actions={
          data.range !== "all" ? (
            <Button
              variant="outline"
              size="sm"
              disabled={isNavigating}
              onClick={() => {
                setCustomFrom("");
                setCustomTo("");
                applyRange("all");
              }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة ضبط الفترة</span>
            </Button>
          ) : null
        }
      />

      {/* Interactive Date Filters Bar */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Filter className="h-4 w-4 text-royal-600" />
              <span>تصفية حسب الفترة الزمنية</span>
              {isNavigating ? (
                <Badge variant="primary">جاري التحديث...</Badge>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ANALYTICS_RANGE_OPTIONS.filter((o) => o.value !== "custom").map(
                (opt) => {
                  const active = data.range === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isNavigating}
                      onClick={() => applyRange(opt.value)}
                      className={cn(
                        "rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "bg-royal-600 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <form
            onSubmit={handleCustomSubmit}
            className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 pb-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>نطاق مخصص:</span>
            </div>
            <div className="w-44">
              <label
                htmlFor="analytics-from"
                className="mb-1 block text-[11px] font-medium text-slate-500"
              >
                من تاريخ
              </label>
              <Input
                id="analytics-from"
                type="date"
                dir="ltr"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-9 text-xs text-left tabular-nums"
              />
            </div>
            <div className="w-44">
              <label
                htmlFor="analytics-to"
                className="mb-1 block text-[11px] font-medium text-slate-500"
              >
                إلى تاريخ
              </label>
              <Input
                id="analytics-to"
                type="date"
                dir="ltr"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-9 text-xs text-left tabular-nums"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={isNavigating || (!customFrom && !customTo)}
            >
              تطبيق النطاق
            </Button>
            {data.from || data.to ? (
              <span className="pb-2 text-xs text-slate-500 tabular-nums">
                النطاق المعروض: {data.from || "البداية"} ← {data.to || "الآن"}
              </span>
            ) : null}
          </form>
        </CardContent>
      </Card>

      {data.errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{data.errorMessage}</span>
        </div>
      ) : null}

      {/* Top Real KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="إجمالي العقارات"
          value={formatNumberAr(summary.totalProperties)}
          subtitle={`متاح: ${formatNumberAr(summary.availableProperties)} · محجوز: ${formatNumberAr(summary.reservedProperties)}`}
          icon={Building2}
          accent="royal"
          badgeText={`مغلق: ${formatNumberAr(summary.closedProperties)}`}
          badgeVariant="outline"
        />
        <StatCard
          title="العملاء المحتملون"
          value={formatNumberAr(summary.totalLeads)}
          subtitle={`جدد: ${formatNumberAr(summary.newLeads)} · نشط: ${formatNumberAr(summary.activeLeads)}`}
          icon={Users}
          accent="emerald"
          badgeText={`تحويل: ${summary.leadConversionRate}%`}
          badgeVariant="success"
        />
        <StatCard
          title="المواعيد والمعاينات"
          value={formatNumberAr(summary.totalAppointments)}
          subtitle={`مكتمل: ${formatNumberAr(summary.completedAppointments)} · منتظر: ${formatNumberAr(summary.pendingAppointments)}`}
          icon={CalendarClock}
          accent="navy"
          badgeText={`إتمام: ${summary.appointmentCompletionRate}%`}
          badgeVariant="primary"
        />
        <StatCard
          title="متوسط سعر العقار"
          value={
            summary.averagePropertyPrice !== null
              ? formatCurrencyEGP(summary.averagePropertyPrice)
              : "—"
          }
          subtitle={
            summary.pricedPropertiesCount > 0
              ? `إجمالي المحفظة: ${formatCurrencyEGP(summary.totalPortfolioValue)}`
              : "لا توجد عقارات مسعّرة في الفترة"
          }
          icon={Wallet}
          accent="amber"
          badgeText={`${formatNumberAr(summary.pricedPropertiesCount)} مسعّر`}
          badgeVariant="warning"
        />
      </section>

      {/* Activity Timeline Chart */}
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-royal-600" />
              <CardTitle>الاتجاه الزمني للنشاط</CardTitle>
            </div>
            <CardDescription>
              مقارنة العقارات المضافة، العملاء الجدد، والمواعيد المجدولة (
              {data.granularity === "day" ? "تجميع يومي" : "تجميع شهري"})
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => toggleSeries("properties")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  visibleSeries.properties
                    ? "bg-royal-600 text-white"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                العقارات
              </button>
              <button
                type="button"
                onClick={() => toggleSeries("leads")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  visibleSeries.leads
                    ? "bg-emerald-600 text-white"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                العملاء
              </button>
              <button
                type="button"
                onClick={() => toggleSeries("appointments")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  visibleSeries.appointments
                    ? "bg-amber-500 text-white"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                المواعيد
              </button>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setChartMode("area")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer",
                  chartMode === "area"
                    ? "bg-navy-900 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                مساحي
              </button>
              <button
                type="button"
                onClick={() => setChartMode("bar")}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer",
                  chartMode === "bar"
                    ? "bg-navy-900 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                أعمدة
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <ActivityTimelineChart
            data={data.timeline}
            mode={chartMode}
            visibleSeries={visibleSeries}
          />
        </CardContent>
      </Card>

      {/* Property Statistics: By Status & By Type */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>توزيع حالات العقارات</CardTitle>
              <CardDescription>
                متاح، محجوز، مباع، ومؤجر + نوع العرض
              </CardDescription>
            </div>
            <PieChart className="h-5 w-5 text-royal-600" />
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <DistributionDonutChart
              data={data.propertiesByStatus}
              centerLabel="إجمالي العقارات"
              centerValue={summary.totalProperties}
            />
            {data.propertiesByListingType.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-500">
                  حسب العرض:
                </span>
                {data.propertiesByListingType.map((item) => (
                  <Badge key={item.key} variant="outline">
                    {item.label}: {formatNumberAr(item.count)} ({item.percentage}
                    %)
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>العقارات حسب النوع</CardTitle>
              <CardDescription>
                توزيع المحفظة العقارية على أنواع الوحدات
              </CardDescription>
            </div>
            <BarChart3 className="h-5 w-5 text-emerald-600" />
          </CardHeader>
          <CardContent className="pt-5">
            <DistributionBarChart data={data.propertiesByType} />
          </CardContent>
        </Card>
      </section>

      {/* Leads Statistics: By Status & By Source */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>مراحل العملاء المحتملين</CardTitle>
              <CardDescription>
                توزيع العملاء من الاستفسار الجديد حتى إغلاق الصفقة
              </CardDescription>
            </div>
            <Users className="h-5 w-5 text-royal-600" />
          </CardHeader>
          <CardContent className="pt-5">
            <DistributionBarChart data={data.leadsByStatus} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>مصادر العملاء المحتملين</CardTitle>
              <CardDescription>
                نسب الاستحواذ من المساعد الذكي والموقع وباقي القنوات
              </CardDescription>
            </div>
            <PieChart className="h-5 w-5 text-emerald-600" />
          </CardHeader>
          <CardContent className="pt-5">
            <DistributionDonutChart
              data={data.leadsBySource}
              centerLabel="إجمالي العملاء"
              centerValue={summary.totalLeads}
            />
          </CardContent>
        </Card>
      </section>

      {/* Appointments Statistics */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>حالات المواعيد والمعاينات</CardTitle>
              <CardDescription>
                المواعيد المنتظرة، المؤكدة، المكتملة، والملغاة في الفترة المحددة
              </CardDescription>
            </div>
            <CalendarClock className="h-5 w-5 text-royal-600" />
          </CardHeader>
          <CardContent className="pt-5">
            <DistributionBarChart
              data={data.appointmentsByStatus}
              height={230}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <CardTitle>ملخص الأداء الفعلي</CardTitle>
            </div>
            <CardDescription>
              مؤشرات محسوبة مباشرة من السجلات دون أي تقديرات
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-3.5 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="text-slate-600">معدل إغلاق الصفقات</span>
              <strong className="text-emerald-700 tabular-nums">
                {summary.leadConversionRate}%
              </strong>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="text-slate-600">معدل إتمام المعاينات</span>
              <strong className="text-royal-700 tabular-nums">
                {summary.appointmentCompletionRate}%
              </strong>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="text-slate-600">صفقات ناجحة (Won)</span>
              <strong className="text-slate-900 tabular-nums">
                {formatNumberAr(summary.wonLeads)}
              </strong>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <span className="text-slate-600">إجمالي قيمة العقارات المسعّرة</span>
              <strong className="text-slate-900 tabular-nums">
                {summary.pricedPropertiesCount > 0
                  ? formatCurrencyEGP(summary.totalPortfolioValue)
                  : "—"}
              </strong>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
