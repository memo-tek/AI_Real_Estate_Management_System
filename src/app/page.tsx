import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CalendarClock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge, Card, CardContent } from "@/components/ui";

const highlights = [
  {
    title: "إدارة العقارات والوسائط",
    description: "إضافة وتحديث الوحدات ورفع الصور بشكل آمن إلى التخزين الخاص.",
    icon: Building2,
  },
  {
    title: "متابعة العملاء والمواعيد",
    description: "إدارة تدفق العملاء وجدولة المعاينات في واجهة عربية سلسة.",
    icon: Users,
  },
  {
    title: "التحليلات ومركز AI",
    description: "مؤشرات أداء فورية وتوصيات ذكية مبنية على البيانات الفعلية.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
              <Building2 className="h-5 w-5 text-royal-400" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900">عقاري برو</span>
              <p className="text-[11px] text-slate-500">نظام إدارة العقارات</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              تسجيل الدخول
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-royal-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-royal-700"
            >
              <span>لوحة التحكم</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center space-y-5 animate-fade-in-up">
            <Badge variant="success" dot>
              المرحلة 1 — نظام التصميم وهيكل لوحة التحكم جاهزان
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              منصة متكاملة لإدارة{" "}
              <span className="text-royal-600">العقارات والعملاء</span> باحترافية
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              تصميم عربي متكامل من اليمين إلى اليسار يجمع بين وضوح البيانات وسرعة الإدارة عبر العقارات، العملاء المحتملين، المواعيد، والتحليلات.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-royal-600 px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-royal-700"
              >
                <span>الدخول إلى لوحة التحكم</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>بوابة تسجيل الدخول</span>
              </Link>
            </div>
          </div>

          {/* Feature Cards */}
          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} hoverable>
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal-50 text-royal-600 ring-1 ring-royal-100">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-base font-bold text-slate-900">
                      {item.title}
                    </h2>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Module Quick Links */}
          <div className="mt-10 rounded-2xl border border-navy-800 bg-navy-900 p-6 sm:p-8 text-white flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <BarChart3 className="h-4 w-4" />
                <span>واجهة متجاوبة بالكامل</span>
              </div>
              <h3 className="text-lg font-bold">استكشف أقسام لوحة التحكم الآن</h3>
              <p className="text-sm text-slate-300">
                جميع المسارات الفرعية مهيأة بالشريط الجانبي الداكن والتنقل السريع.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/dashboard/properties"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy-800 px-4 text-xs font-semibold text-slate-100 border border-navy-700 hover:bg-navy-700"
              >
                <Building2 className="h-4 w-4 text-royal-400" />
                <span>العقارات</span>
              </Link>
              <Link
                href="/dashboard/appointments"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-navy-800 px-4 text-xs font-semibold text-slate-100 border border-navy-700 hover:bg-navy-700"
              >
                <CalendarClock className="h-4 w-4 text-emerald-400" />
                <span>المواعيد</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
