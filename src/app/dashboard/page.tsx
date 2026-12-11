import { Suspense } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpLeft,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  Phone,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCard,
} from "@/components/ui";
import { fetchDashboardOverviewData } from "@/lib/analytics/queries";
import {
  getAppointmentStatusBadgeVariant,
  getAppointmentStatusLabel,
} from "@/lib/appointments/types";
import {
  getLeadSourceLabel,
  getLeadStatusBadgeVariant,
  getLeadStatusLabel,
} from "@/lib/leads/types";
import { formatDateTimeAr, formatNumberAr } from "@/lib/utils";

async function DashboardOverviewContent() {
  const overview = await fetchDashboardOverviewData();

  const quickModules = [
    {
      title: "إدارة العقارات والصور",
      description: "إضافة وتعديل الوحدات العقارية ورفع الصور في التخزين الخاص.",
      href: "/dashboard/properties",
      icon: Building2,
      countLabel: `${formatNumberAr(overview.propertiesTotal)} عقار`,
    },
    {
      title: "إدارة العملاء المحتملين",
      description: "متابعة استفسارات العملاء وحالات التفاوض والتحويل.",
      href: "/dashboard/leads",
      icon: Users,
      countLabel: `${formatNumberAr(overview.leadsTotal)} عميل`,
    },
    {
      title: "جدولة المواعيد والمعاينات",
      description: "تنسيق مواعيد المعاينة الميدانية وربطها بالعقارات والعملاء.",
      href: "/dashboard/appointments",
      icon: CalendarClock,
      countLabel: `${formatNumberAr(overview.upcomingAppointmentsCount)} قادم`,
    },
    {
      title: "التحليلات والتقارير",
      description: "رسوم بيانية تفاعلية ومؤشرات الأداء من قاعدة البيانات.",
      href: "/dashboard/analytics",
      icon: BarChart3,
      countLabel: "تقارير حية",
    },
  ];

  const liveAlerts: Array<{
    id: string;
    label: string;
    count: number;
    href: string;
    variant: "warning" | "primary" | "success";
  }> = [];

  if (overview.leadsNew > 0) {
    liveAlerts.push({
      id: "new-leads",
      label: "عملاء جدد بانتظار التواصل",
      count: overview.leadsNew,
      href: "/dashboard/leads?status=new",
      variant: "warning",
    });
  }
  if (overview.pendingAppointmentsCount > 0) {
    liveAlerts.push({
      id: "pending-appts",
      label: "مواعيد معاينة بانتظار التأكيد",
      count: overview.pendingAppointmentsCount,
      href: "/dashboard/appointments?status=pending",
      variant: "primary",
    });
  }
  if (overview.propertiesWithoutImagesCount > 0) {
    liveAlerts.push({
      id: "props-no-images",
      label: "عقارات متاحة بدون صور مرفوعة",
      count: overview.propertiesWithoutImagesCount,
      href: "/dashboard/properties?status=available",
      variant: "warning",
    });
  }
  if (overview.chatbotLeadsCount > 0) {
    liveAlerts.push({
      id: "chatbot-leads",
      label: "عملاء واردون من المساعد الذكي",
      count: overview.chatbotLeadsCount,
      href: "/dashboard/leads?source=chatbot",
      variant: "success",
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="نظرة عامة على النظام"
        description="مساحة العمل الموحدة لإدارة محفظتك العقارية والعملاء والمواعيد."
        badge={{ label: "متصل بقاعدة البيانات", variant: "success", dot: true }}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/analytics"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <BarChart3 className="h-4 w-4 text-royal-600" />
              <span>التحليلات</span>
            </Link>
            <Link
              href="/dashboard/properties"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-royal-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-royal-700"
            >
              <Building2 className="h-4 w-4" />
              <span>استعراض العقارات</span>
            </Link>
          </div>
        }
      />

      {overview.errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{overview.errorMessage}</span>
        </div>
      ) : null}

      {/* Real KPI Summary Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="إجمالي العقارات"
          value={formatNumberAr(overview.propertiesTotal)}
          subtitle={`متاح الآن: ${formatNumberAr(overview.propertiesAvailable)}`}
          icon={Building2}
          accent="royal"
          badgeText="العقارات"
          badgeVariant="primary"
        />
        <StatCard
          title="العملاء المحتملون"
          value={formatNumberAr(overview.leadsTotal)}
          subtitle={`عملاء جدد: ${formatNumberAr(overview.leadsNew)}`}
          icon={Users}
          accent="emerald"
          badgeText="العملاء"
          badgeVariant="success"
        />
        <StatCard
          title="المواعيد القادمة"
          value={formatNumberAr(overview.upcomingAppointmentsCount)}
          subtitle={`مواعيد اليوم: ${formatNumberAr(overview.todayAppointmentsCount)}`}
          icon={CalendarClock}
          accent="navy"
          badgeText="المواعيد"
          badgeVariant="default"
        />
        <StatCard
          title="معدل التحويل"
          value={overview.leadsTotal > 0 ? `${overview.conversionRate}%` : "—"}
          subtitle={`صفقات مغلقة بنجاح: ${formatNumberAr(overview.leadsWon)}`}
          icon={BarChart3}
          accent="amber"
          badgeText="تحويل فعلي"
          badgeVariant="warning"
        />
      </section>

      {/* Main Content Split */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <CardTitle>وحدات النظام الأساسية</CardTitle>
              <CardDescription>
                انتقل مباشرة إلى أي قسم لإدارة العمليات اليومية
              </CardDescription>
            </div>
            <Badge variant="primary">بيانات حية</Badge>
          </CardHeader>
          <CardContent className="pt-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {quickModules.map((mod) => {
                const Icon = mod.icon;
                return (
                  <Link
                    key={mod.href}
                    href={mod.href}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition-all duration-150 hover:border-royal-200 hover:bg-royal-50/35"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-royal-600 shadow-2xs ring-1 ring-slate-200/80 group-hover:ring-royal-200">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant="outline">{mod.countLabel}</Badge>
                    </div>
                    <div className="mt-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-royal-700">
                          {mod.title}
                        </h4>
                        <ArrowUpLeft className="h-4 w-4 text-slate-400 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-royal-600" />
                      </div>
                      <p className="text-xs leading-relaxed text-slate-500">
                        {mod.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* AI Activity Center Live Preview Card */}
        <Card className="flex flex-col justify-between">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                  <Sparkles className="h-4 w-4" />
                </div>
                <CardTitle>مركز نشاط AI</CardTitle>
              </div>
              <Badge variant="success" dot>
                مراقبة حية
              </Badge>
            </div>
            <CardDescription>
              تنبيهات المتابعة الذكية المبنية على السجلات الفعلية
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-5 flex-1 flex flex-col justify-between gap-4">
            {liveAlerts.length > 0 ? (
              <div className="space-y-2.5">
                {liveAlerts.map((alert) => (
                  <Link
                    key={alert.id}
                    href={alert.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs transition-colors hover:border-royal-200 hover:bg-royal-50/40"
                  >
                    <span className="font-semibold text-slate-700 truncate">
                      {alert.label}
                    </span>
                    <Badge variant={alert.variant}>
                      {formatNumberAr(alert.count)}
                    </Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="كل المهام محدثة"
                description="لا توجد تنبيهات معلقة حاليًا في قوائم العملاء أو المواعيد."
                className="py-6"
              />
            )}
            <Link
              href="/dashboard/ai-activity"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <span>فتح مركز النشاط</span>
              <ArrowUpLeft className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Recent Leads & Upcoming Appointments */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>أحدث العملاء المحتملين</CardTitle>
              <CardDescription>آخر الاستفسارات المضافة إلى النظام</CardDescription>
            </div>
            <Link
              href="/dashboard/leads"
              className="text-xs font-semibold text-royal-600 hover:text-royal-700"
            >
              عرض الكل
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {overview.recentLeads.length === 0 ? (
              <EmptyState
                icon={Users}
                title="لا يوجد عملاء بعد"
                description="سيظهر هنا أحدث العملاء المحتملين بمجرد تسجيلهم."
                className="py-8"
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {overview.recentLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {lead.full_name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span dir="ltr" className="tabular-nums">
                          {lead.phone}
                        </span>
                        <span>·</span>
                        <span>{getLeadSourceLabel(lead.source)}</span>
                      </div>
                    </div>
                    <Badge variant={getLeadStatusBadgeVariant(lead.status)} dot>
                      {getLeadStatusLabel(lead.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>المواعيد القادمة</CardTitle>
              <CardDescription>أقرب المعاينات المجدولة في الجدول</CardDescription>
            </div>
            <Link
              href="/dashboard/appointments"
              className="text-xs font-semibold text-royal-600 hover:text-royal-700"
            >
              عرض الجدول
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {overview.upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="لا توجد مواعيد قادمة"
                description="ستظهر هنا مواعيد المعاينة القادمة بمجرد جدولتها."
                className="py-8"
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {overview.upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {appt.lead_name} — {appt.property_title}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatDateTimeAr(appt.scheduled_at)}
                      </p>
                    </div>
                    <Badge
                      variant={getAppointmentStatusBadgeVariant(appt.status)}
                      dot
                    >
                      {getAppointmentStatusLabel(appt.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function DashboardOverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<DashboardOverviewSkeleton />}>
      <DashboardOverviewContent />
    </Suspense>
  );
}
