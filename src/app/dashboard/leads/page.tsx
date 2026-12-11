import { Suspense } from "react";
import { LeadsWorkspace } from "@/components/leads/leads-workspace";
import { Skeleton } from "@/components/ui";
import {
  DEFAULT_LEADS_PAGE_SIZE,
  fetchLeadStats,
  fetchLeadsPage,
} from "@/lib/leads/queries";
import { LEAD_SORT_OPTIONS, type LeadSortKey } from "@/lib/leads/types";

interface LeadsPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    source?: string;
    preferred_property_type?: string;
    sort?: string;
    page?: string;
  }>;
}

const VALID_SORTS = new Set<string>(LEAD_SORT_OPTIONS.map((o) => o.value));

async function LeadsContent({ searchParams }: LeadsPageProps) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "all";
  const source = typeof params.source === "string" ? params.source : "all";
  const preferred_property_type =
    typeof params.preferred_property_type === "string"
      ? params.preferred_property_type
      : "all";
  const sort: LeadSortKey =
    typeof params.sort === "string" && VALID_SORTS.has(params.sort)
      ? (params.sort as LeadSortKey)
      : "newest";
  const rawPage = Number(params.page);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [pageResult, stats] = await Promise.all([
    fetchLeadsPage({
      q,
      status,
      source,
      preferred_property_type,
      sort,
      page,
      pageSize: DEFAULT_LEADS_PAGE_SIZE,
    }),
    fetchLeadStats(),
  ]);

  return (
    <LeadsWorkspace
      items={pageResult.items}
      stats={stats}
      totalCount={pageResult.totalCount}
      page={pageResult.page}
      pageSize={pageResult.pageSize}
      totalPages={pageResult.totalPages}
      errorMessage={pageResult.errorMessage}
      initialFilters={{
        q,
        status,
        source,
        preferred_property_type,
        sort,
      }}
    />
  );
}

function LeadsLoadingSkeleton() {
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
      <Skeleton className="h-28 rounded-2xl" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}

export default function LeadsPage({ searchParams }: LeadsPageProps) {
  return (
    <Suspense fallback={<LeadsLoadingSkeleton />}>
      <LeadsContent searchParams={searchParams} />
    </Suspense>
  );
}
