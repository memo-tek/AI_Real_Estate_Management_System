import { Suspense } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpLeft,
  Bot,
  CheckCircle2,
  Phone,
  Sparkles,
  Zap,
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
import { fetchAiActivityData } from "@/lib/analytics/queries";
import {
  getLeadStatusBadgeVariant,
  getLeadStatusLabel,
} from "@/lib/leads/types";
import { formatDateTimeAr, formatNumberAr } from "@/lib/utils";

async function AiActivityContent() {
  const activity = await fetchAiActivityData();

  return (
    <div className="space-y-6">
      <PageHeader
        title="مركز نشاط الذكاء الاصطناعي"
        description="متابعة التنبيهات التشغيلية، أولويات المتابعة، واستفسارات المساعد الذكي من قاعدة البيانات الفعلية."
        badge={{ label: "AI Activity Center", variant: "success", dot: true }}
      />

      {activity.errorMessage ? (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-800"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{activity.errorMessage}</span>
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="توصيات المتابعة الذكية"
          value={formatNumberAr(activity.recommendations.length)}
          subtitle={`عملاء جدد للمتابعة: ${formatNumberAr(activity.newLeadsNeedingFollowUp)}`}
          icon={Sparkles}
          accent="emerald"
        />
        <StatCard
          title="استفسارات المساعد الذكي"
          value={formatNumberAr(activity.chatbotLeadsCount)}
          subtitle={`من إجمالي ${formatNumberAr(activity.totalLeads)} عميل محتمل`}
          icon={Bot}
          accent="royal"
        />
        <StatCard
          title="مواعيد بانتظار التأكيد"
          value={formatNumberAr(activity.pendingAppointmentsCount)}
          subtitle={`خلال 48 ساعة: ${formatNumberAr(activity.upcomingSoonAppointmentsCount)}`}
          icon={Zap}
          accent="navy"
          badgeText="مراقبة حية"
          badgeVariant="success"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>سجل التوصيات وأولويات المتابعة</CardTitle>
              <CardDescription>
                تنبيهات محسوبة مباشرة من حالات العقارات والعملاء والمواعيد في
                Supabase
              </CardDescription>
            </div>
            <Badge variant="navy">مراقبة ذكية</Badge>
          </CardHeader>
          <CardContent className="pt-5">
            {activity.recommendations.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="لا توجد توصيات معلقة حاليًا"
                description="جميع سجلات العقارات والعملاء والمواعيد مكتملة ومحدثة في قاعدة البيانات."
              />
            ) : (
              <div className="space-y-3">
                {activity.recommendations.map((rec) => {
                  const badgeVariant =
                    rec.severity === "warning"
                      ? "warning"
                      : rec.severity === "success"
                        ? "success"
                        : "primary";
                  return (
                    <div
                      key={rec.id}
                      className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900">
                            {rec.title}
                          </h4>
                          <Badge variant={badgeVariant} dot>
                            {formatNumberAr(rec.count)}
                          </Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                          {rec.description}
                        </p>
                      </div>
                      <Link
                        href={rec.href}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:border-royal-200 hover:bg-royal-50 hover:text-royal-700"
                      >
                        <span>{rec.ctaLabel}</span>
                        <ArrowUpLeft className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>أحدث عملاء المساعد الذكي</CardTitle>
              <CardDescription>المسجلون عبر قناة chatbot</CardDescription>
            </div>
            <Link
              href="/dashboard/leads?source=chatbot"
              className="text-xs font-semibold text-royal-600 hover:text-royal-700"
            >
              الكل
            </Link>
          </CardHeader>
          <CardContent className="pt-5">
            {activity.recentChatbotLeads.length === 0 ? (
              <EmptyState
                icon={Bot}
                title="لا توجد استفسارات Chatbot بعد"
                description="سيظهر هنا العملاء الواردون عبر المساعد الذكي فور تسجيلهم."
                className="py-8"
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {activity.recentChatbotLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="py-3 first:pt-0 last:pb-0 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {lead.full_name}
                      </span>
                      <Badge
                        variant={getLeadStatusBadgeVariant(lead.status)}
                        dot
                      >
                        {getLeadStatusLabel(lead.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        <span dir="ltr" className="tabular-nums">
                          {lead.phone}
                        </span>
                      </span>
                      <span className="tabular-nums">
                        {formatDateTimeAr(lead.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AiActivityLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export default function AiActivityPage() {
  return (
    <Suspense fallback={<AiActivityLoadingSkeleton />}>
      <AiActivityContent />
    </Suspense>
  );
}
