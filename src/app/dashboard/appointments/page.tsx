import { Suspense } from "react";
import { AppointmentsWorkspace } from "@/components/appointments/appointments-workspace";
import { Skeleton } from "@/components/ui";
import {
  DEFAULT_APPOINTMENTS_PAGE_SIZE,
  fetchAppointmentFormOptions,
  fetchAppointmentStats,
  fetchAppointmentsPage,
} from "@/lib/appointments/queries";
import {
  APPOINTMENT_SORT_OPTIONS,
  APPOINTMENT_TIMEFRAME_OPTIONS,
  type AppointmentSortKey,
  type AppointmentTimeframe,
} from "@/lib/appointments/types";

interface AppointmentsPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    timeframe?: string;
    lead_id?: string;
    property_id?: string;
    sort?: string;
    page?: string;
  }>;
}

const VALID_SORTS = new Set<string>(
  APPOINTMENT_SORT_OPTIONS.map((o) => o.value)
);
const VALID_TIMEFRAMES = new Set<string>(
  APPOINTMENT_TIMEFRAME_OPTIONS.map((o) => o.value)
);

async function AppointmentsContent({ searchParams }: AppointmentsPageProps) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "all";
  const timeframe: AppointmentTimeframe =
    typeof params.timeframe === "string" && VALID_TIMEFRAMES.has(params.timeframe)
      ? (params.timeframe as AppointmentTimeframe)
      : "all";
  const lead_id = typeof params.lead_id === "string" ? params.lead_id : "all";
  const property_id =
    typeof params.property_id === "string" ? params.property_id : "all";
  const sort: AppointmentSortKey =
    typeof params.sort === "string" && VALID_SORTS.has(params.sort)
      ? (params.sort as AppointmentSortKey)
      : "scheduled_desc";
  const rawPage = Number(params.page);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [pageResult, stats, options] = await Promise.all([
    fetchAppointmentsPage({
      q,
      status,
      timeframe,
      lead_id,
      property_id,
      sort,
      page,
      pageSize: DEFAULT_APPOINTMENTS_PAGE_SIZE,
    }),
    fetchAppointmentStats(),
    fetchAppointmentFormOptions(),
  ]);

  return (
    <AppointmentsWorkspace
      items={pageResult.items}
      stats={stats}
      leads={options.leads}
      properties={options.properties}
      totalCount={pageResult.totalCount}
      page={pageResult.page}
      pageSize={pageResult.pageSize}
      totalPages={pageResult.totalPages}
      errorMessage={pageResult.errorMessage}
      initialFilters={{
        q,
        status,
        timeframe,
        lead_id,
        property_id,
        sort,
      }}
    />
  );
}

function AppointmentsLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}

export default function AppointmentsPage({
  searchParams,
}: AppointmentsPageProps) {
  return (
    <Suspense fallback={<AppointmentsLoadingSkeleton />}>
      <AppointmentsContent searchParams={searchParams} />
    </Suspense>
  );
}
