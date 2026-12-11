import { Suspense } from "react";
import { PropertiesWorkspace } from "@/components/properties/properties-workspace";
import { Skeleton } from "@/components/ui";
import {
  DEFAULT_PROPERTIES_PAGE_SIZE,
  fetchPropertiesPage,
  fetchPropertyStats,
} from "@/lib/properties/queries";
import {
  PROPERTY_SORT_OPTIONS,
  type PropertySortKey,
} from "@/lib/properties/types";

interface PropertiesPageProps {
  searchParams: Promise<{
    q?: string;
    status?: string;
    property_type?: string;
    listing_type?: string;
    sort?: string;
    page?: string;
  }>;
}

const VALID_SORTS = new Set<string>(
  PROPERTY_SORT_OPTIONS.map((opt) => opt.value)
);

async function PropertiesContent({ searchParams }: PropertiesPageProps) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "all";
  const property_type =
    typeof params.property_type === "string" ? params.property_type : "all";
  const listing_type =
    typeof params.listing_type === "string" ? params.listing_type : "all";
  const sort: PropertySortKey =
    typeof params.sort === "string" && VALID_SORTS.has(params.sort)
      ? (params.sort as PropertySortKey)
      : "newest";
  const rawPage = Number(params.page);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const [pageResult, stats] = await Promise.all([
    fetchPropertiesPage({
      q,
      status,
      property_type,
      listing_type,
      sort,
      page,
      pageSize: DEFAULT_PROPERTIES_PAGE_SIZE,
    }),
    fetchPropertyStats(),
  ]);

  return (
    <PropertiesWorkspace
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
        property_type,
        listing_type,
        sort,
      }}
    />
  );
}

function PropertiesLoadingSkeleton() {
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
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export default function PropertiesPage({ searchParams }: PropertiesPageProps) {
  return (
    <Suspense fallback={<PropertiesLoadingSkeleton />}>
      <PropertiesContent searchParams={searchParams} />
    </Suspense>
  );
}
