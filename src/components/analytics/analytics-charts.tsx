"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import type { DistributionItem, TimelinePoint } from "@/lib/analytics/types";
import { formatNumberAr } from "@/lib/utils";

function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return mounted;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: DistributionItem & {
    properties?: number;
    leads?: number;
    appointments?: number;
    label?: string;
  };
}

function DistributionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div
      dir="rtl"
      className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-xs"
    >
      <div className="flex items-center gap-2 font-bold text-slate-900">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.fill }}
        />
        <span>{item.label}</span>
      </div>
      <div className="mt-1 flex items-center gap-3 text-slate-600 tabular-nums">
        <span>العدد: {formatNumberAr(item.count)}</span>
        <span>({item.percentage}%)</span>
      </div>
    </div>
  );
}

function TimelineTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      dir="rtl"
      className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-xs space-y-1.5"
    >
      <p className="font-bold text-slate-900 border-b border-slate-100 pb-1">
        {label}
      </p>
      {payload.map((entry) => (
        <div
          key={entry.name}
          className="flex items-center justify-between gap-4 text-slate-700"
        >
          <span className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: entry.color }}
            />
            <span>{entry.name}</span>
          </span>
          <strong className="tabular-nums">
            {formatNumberAr(entry.value ?? 0)}
          </strong>
        </div>
      ))}
    </div>
  );
}

export function DistributionDonutChart({
  data,
  centerLabel,
  centerValue,
}: {
  data: DistributionItem[];
  centerLabel: string;
  centerValue: number;
}) {
  const mounted = useMounted();

  if (data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
        لا توجد بيانات مسجلة في هذه الفترة
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div dir="ltr" className="relative h-[220px] w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="label"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={86}
                paddingAngle={3}
                stroke="none"
              />
              <Tooltip content={<DistributionTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full rounded-xl bg-slate-100/70 animate-pulse" />
        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium text-slate-500">
            {centerLabel}
          </span>
          <span className="text-xl font-bold text-slate-900 tabular-nums">
            {formatNumberAr(centerValue)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        {data.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.fill }}
              />
              <span className="truncate font-medium text-slate-700">
                {item.label}
              </span>
            </span>
            <span className="font-bold text-slate-900 tabular-nums shrink-0">
              {formatNumberAr(item.count)}{" "}
              <span className="text-[11px] font-normal text-slate-500">
                ({item.percentage}%)
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ColoredBarShape(props: BarShapeProps) {
  const fill =
    (props.payload as DistributionItem | undefined)?.fill ??
    props.fill ??
    "#2563eb";
  return <Rectangle {...props} fill={fill} radius={[8, 8, 0, 0]} />;
}

export function DistributionBarChart({
  data,
  height = 250,
}: {
  data: DistributionItem[];
  height?: number;
}) {
  const mounted = useMounted();

  if (data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
        لا توجد بيانات مسجلة في هذه الفترة
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div dir="ltr" style={{ height }} className="w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart
              data={data}
              margin={{ top: 12, right: 12, left: -12, bottom: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                content={<DistributionTooltip />}
              />
              <Bar dataKey="count" maxBarSize={44} shape={ColoredBarShape} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full rounded-xl bg-slate-100/70 animate-pulse" />
        )}
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {data.map((item) => (
          <span
            key={item.key}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-slate-700"
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: item.fill }}
            />
            <span>{item.label}:</span>
            <strong className="tabular-nums text-slate-900">
              {formatNumberAr(item.count)}
            </strong>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ActivityTimelineChart({
  data,
  mode,
  visibleSeries,
}: {
  data: TimelinePoint[];
  mode: "area" | "bar";
  visibleSeries: {
    properties: boolean;
    leads: boolean;
    appointments: boolean;
  };
}) {
  const mounted = useMounted();

  if (data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-sm font-medium text-slate-500">
        لا توجد بيانات زمنية مسجلة ضمن الفترة المحددة
      </div>
    );
  }

  return (
    <div dir="ltr" className="h-[310px] w-full">
      {mounted ? (
        <ResponsiveContainer width="100%" height={310}>
          {mode === "area" ? (
            <AreaChart
              data={data}
              margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
            >
              <defs>
                <linearGradient id="gradLeads" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradProps" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradAppts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<TimelineTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
              {visibleSeries.properties ? (
                <Area
                  type="monotone"
                  dataKey="properties"
                  name="العقارات"
                  stroke="#2563eb"
                  strokeWidth={2.2}
                  fill="url(#gradProps)"
                />
              ) : null}
              {visibleSeries.leads ? (
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="العملاء المحتملون"
                  stroke="#10b981"
                  strokeWidth={2.2}
                  fill="url(#gradLeads)"
                />
              ) : null}
              {visibleSeries.appointments ? (
                <Area
                  type="monotone"
                  dataKey="appointments"
                  name="المواعيد"
                  stroke="#f59e0b"
                  strokeWidth={2.2}
                  fill="url(#gradAppts)"
                />
              ) : null}
            </AreaChart>
          ) : (
            <BarChart
              data={data}
              margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                content={<TimelineTooltip />}
              />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
              {visibleSeries.properties ? (
                <Bar
                  dataKey="properties"
                  name="العقارات"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              ) : null}
              {visibleSeries.leads ? (
                <Bar
                  dataKey="leads"
                  name="العملاء المحتملون"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              ) : null}
              {visibleSeries.appointments ? (
                <Bar
                  dataKey="appointments"
                  name="المواعيد"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              ) : null}
            </BarChart>
          )}
        </ResponsiveContainer>
      ) : (
        <div className="h-full w-full rounded-xl bg-slate-100/70 animate-pulse" />
      )}
    </div>
  );
}
