import { requireAdmin } from "@/lib/auth/require-admin";
import type {
  LeadQueryFilters,
  LeadRow,
  LeadSortKey,
  LeadStats,
} from "@/lib/leads/types";
import { sanitizeSearchTerm } from "@/lib/utils";

export const DEFAULT_LEADS_PAGE_SIZE = 10;

export interface LeadsPageResult {
  items: LeadRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  errorMessage: string | null;
}

function buildLeadsListQuery(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  filters: LeadQueryFilters,
  sort: LeadSortKey
) {
  let query = supabase.from("leads").select("*", { count: "exact" });

  const searchTerm = sanitizeSearchTerm(filters.q);
  if (searchTerm) {
    query = query.or(
      `full_name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,preferred_city.ilike.%${searchTerm}%,preferred_neighborhood.ilike.%${searchTerm}%,notes.ilike.%${searchTerm}%`
    );
  }

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.source && filters.source !== "all") {
    query = query.eq("source", filters.source);
  }
  if (
    filters.preferred_property_type &&
    filters.preferred_property_type !== "all"
  ) {
    query = query.eq(
      "preferred_property_type",
      filters.preferred_property_type
    );
  }

  switch (sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "budget_desc":
      query = query
        .order("budget_max", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
    case "budget_asc":
      query = query
        .order("budget_min", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
    case "name_asc":
      query = query
        .order("full_name", { ascending: true })
        .order("created_at", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  return query;
}

export async function fetchLeadsPage(
  filters: LeadQueryFilters = {}
): Promise<LeadsPageResult> {
  const { supabase } = await requireAdmin();

  const pageSize = Math.max(
    1,
    Math.min(50, filters.pageSize ?? DEFAULT_LEADS_PAGE_SIZE)
  );
  const requestedPage = Math.max(1, filters.page ?? 1);
  const sort: LeadSortKey = filters.sort ?? "newest";

  const from = (requestedPage - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await buildLeadsListQuery(
    supabase,
    filters,
    sort
  ).range(from, to);

  if (error) {
    return {
      items: [],
      totalCount: 0,
      page: requestedPage,
      pageSize,
      totalPages: 1,
      errorMessage: "تعذر تحميل قائمة العملاء المحتملين من قاعدة البيانات.",
    };
  }

  let items = (data ?? []) as LeadRow[];
  const totalCount = count ?? items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);

  if (requestedPage > totalPages && totalCount > 0) {
    const safeFrom = (safePage - 1) * pageSize;
    const safeTo = safeFrom + pageSize - 1;
    const clampedRes = await buildLeadsListQuery(
      supabase,
      filters,
      sort
    ).range(safeFrom, safeTo);
    if (!clampedRes.error) {
      items = (clampedRes.data ?? []) as LeadRow[];
    }
  }

  return {
    items,
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
    errorMessage: null,
  };
}

export async function fetchLeadStats(): Promise<LeadStats> {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("leads").select("status");

  const rows = (data ?? []) as Array<{ status: string }>;
  let newCount = 0;
  let activeCount = 0;
  let wonCount = 0;

  for (const row of rows) {
    if (row.status === "new") newCount += 1;
    if (
      row.status === "contacted" ||
      row.status === "qualified" ||
      row.status === "viewing" ||
      row.status === "negotiation"
    ) {
      activeCount += 1;
    }
    if (row.status === "won") wonCount += 1;
  }

  return {
    total: rows.length,
    newCount,
    activeCount,
    wonCount,
  };
}
