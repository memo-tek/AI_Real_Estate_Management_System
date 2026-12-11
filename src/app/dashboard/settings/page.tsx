import { Globe, Palette, Shield } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
} from "@/components/ui";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="إعدادات النظام"
        description="تهيئة مساحة العمل، اللغة، وتفاصيل الأمان والجلسة."
        badge={{ label: "مساحة العمل", variant: "default" }}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Palette className="h-5 w-5 text-royal-600" />
              <Badge variant="primary">مفعّل</Badge>
            </div>
            <CardTitle className="mt-2">الهوية البصرية</CardTitle>
            <CardDescription>
              شريط جانبي داكن، مساحة عمل فاتحة، وألوان أزرق ملكي وأخضر نجاح.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              تم تطبيق نظام التصميم الموحد في Tailwind CSS 4.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Globe className="h-5 w-5 text-emerald-600" />
              <Badge variant="success">RTL</Badge>
            </div>
            <CardTitle className="mt-2">اللغة والاتجاه</CardTitle>
            <CardDescription>
              دعم كامل للغة العربية واتجاه من اليمين إلى اليسار.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              خطوط IBM Plex Sans Arabic مع أرقام متناسقة الجداول.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Shield className="h-5 w-5 text-navy-900" />
              <Badge variant="outline">المرحلة 2</Badge>
            </div>
            <CardTitle className="mt-2">المصادقة والأمان</CardTitle>
            <CardDescription>
              تسجيل الدخول وحماية المسارات عبر Supabase Auth وRLS.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">
              سيتم تفعيل إدارة الجلسة وتسجيل الخروج في المرحلة التالية.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
