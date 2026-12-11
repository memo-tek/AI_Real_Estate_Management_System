import { Suspense } from "react";
import { AnalyticsWorkspace } from "@/components/analytics/analytics-workspace";
import { Skeleton } from "@/components/ui";
import { fetchAnalyticsData } from "@/lib/analytics/queries";
import {
  ANALYTICS_RANGE_OPTIONS,
  type AnalyticsDateRangePreset,
} from "@/lib/analytics/types";

interface AnalyticsPageProps {
  searchParams: Promise<{
    range?: string;
    from?: string;
    to?: string;
  }>;
}

const VALID_RANGES = new Set<string>(
  ANALYTICS_RANGE_OPTIONS.map((r) => r.value)
);

async function AnalyticsContent({ searchParams }: AnalyticsPageProps) {
  const params = await searchParams;
  const range: AnalyticsDateRangePreset =
    typeof params.range === "string" && VALID_RANGES.has(params.range)
      ? (params.range as AnalyticsDateRangePreset)
      : "all";
  const from = typeof params.from === "string" ? params.from.trim() : "";
  const to = typeof params.to === "string" ? params.to.trim() : "";

  const data = await fetchAnalyticsData({ range, from, to });

  return <AnalyticsWorkspace data={data} />;
}

function AnalyticsLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export default function AnalyticsPage({ searchParams }: AnalyticsPageProps) {
  return (
    <Suspense fallback={<AnalyticsLoadingSkeleton />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
