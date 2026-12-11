import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: "royal" | "emerald" | "navy" | "amber";
  badgeText?: string;
  badgeVariant?: BadgeVariant;
  className?: string;
}

const accentStyles: Record<
  NonNullable<StatCardProps["accent"]>,
  { iconBg: string; iconColor: string; ring: string }
> = {
  royal: {
    iconBg: "bg-royal-50",
    iconColor: "text-royal-600",
    ring: "ring-royal-100",
  },
  emerald: {
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    ring: "ring-emerald-100",
  },
  navy: {
    iconBg: "bg-slate-100",
    iconColor: "text-navy-900",
    ring: "ring-slate-200",
  },
  amber: {
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    ring: "ring-amber-100",
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "royal",
  badgeText,
  badgeVariant = "success",
  className,
}: StatCardProps) {
  const styles = accentStyles[accent];

  return (
    <Card hoverable className={cn("p-5 sm:p-6", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-semibold text-slate-500">{title}</p>
          <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1",
            styles.iconBg,
            styles.iconColor,
            styles.ring
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {(subtitle || badgeText) && (
        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
          {subtitle ? (
            <span className="text-xs text-slate-500 truncate">{subtitle}</span>
          ) : (
            <span />
          )}
          {badgeText ? (
            <Badge variant={badgeVariant}>{badgeText}</Badge>
          ) : null}
        </div>
      )}
    </Card>
  );
}
