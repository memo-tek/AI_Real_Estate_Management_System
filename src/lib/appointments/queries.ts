import { requireAdmin } from "@/lib/auth/require-admin";
import type {
  AppointmentLeadOption,
  AppointmentPropertyOption,
  AppointmentQueryFilters,
  AppointmentRow,
  AppointmentSortKey,
  AppointmentStats,
  AppointmentWithRelations,
} from "@/lib/appointments/types";
import { sanitizeSearchTerm } from "@/lib/utils";

export const DEFAULT_APPOINTMENTS_PAGE_SIZE = 10;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface AppointmentsPageResult {
  items: AppointmentWithRelations[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  errorMessage: string | null;
}

/**
 * Computes UTC ISO bounds for "today" in Africa/Cairo timezone.
 */
function getCairoTodayBounds(): { startIso: string; endIso: string } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  // Derive current Cairo offset vs UTC cleanly without external tz libs
  const cairoNowStr = now.toLocaleString("en-US", { timeZone: "Africa/Cairo" });
  const utcNowStr = now.toLocaleString("en-US", { timeZone: "UTC" });
  const offsetMs =
    new Date(cairoNowStr).getTime() - new Date(utcNowStr).getTime();

  const startUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - offsetMs;
  const endUtcMs = Date.UTC(year, month - 1, day, 23, 59, 59, 999) - offsetMs;

  return {
    startIso: new Date(startUtcMs).toISOString(),
    endIso: new Date(endUtcMs).toISOString(),
  };
}

export async function fetchAppointmentsPage(
  filters: AppointmentQueryFilters = {}
): Promise<AppointmentsPageResult> {
  const { supabase } = await requireAdmin();

  const pageSize = Math.max(
    1,
    Math.min(50, filters.pageSize ?? DEFAULT_APPOINTMENTS_PAGE_SIZE)
  );
  const requestedPage = Math.max(1, filters.page ?? 1);
  const sort: AppointmentSortKey = filters.sort ?? "scheduled_desc";
  const searchTerm = sanitizeSearchTerm(filters.q);

  // Pre-resolve matching lead & property IDs for cross-entity search
  let matchedLeadIds: string[] = [];
  let matchedPropertyIds: string[] = [];

  if (searchTerm) {
    const [leadMatches, propMatches] = await Promise.all([
      supabase
        .from("leads")
        .select("id")
        .or(`full_name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`)
        .limit(100),
      supabase
        .from("properties")
        .select("id")
        .or(
          `title.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,neighborhood.ilike.%${searchTerm}%`
        )
        .limit(100),
    ]);

    matchedLeadIds = (leadMatches.data ?? []).map((r: { id: string }) => r.id);
    matchedPropertyIds = (propMatches.data ?? []).map(
      (r: { id: string }) => r.id
    );
  }

  const buildQuery = () => {
    let query = supabase.from("appointments").select("*", { count: "exact" });

    if (searchTerm) {
      const orClauses = [`notes.ilike.%${searchTerm}%`];
      if (matchedLeadIds.length > 0) {
        orClauses.push(`lead_id.in.(${matchedLeadIds.join(",")})`);
      }
      if (matchedPropertyIds.length > 0) {
        orClauses.push(`property_id.in.(${matchedPropertyIds.join(",")})`);
      }
      query = query.or(orClauses.join(","));
    }

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    if (filters.lead_id && filters.lead_id !== "all" && UUID_RE.test(filters.lead_id)) {
      query = query.eq("lead_id", filters.lead_id);
    }

    if (
      filters.property_id &&
      filters.property_id !== "all" &&
      UUID_RE.test(filters.property_id)
    ) {
      query = query.eq("property_id", filters.property_id);
    }

    const nowIso = new Date().toISOString();
    if (filters.timeframe === "upcoming") {
      query = query.gte("scheduled_at", nowIso);
    } else if (filters.timeframe === "past") {
      query = query.lt("scheduled_at", nowIso);
    } else if (filters.timeframe === "today") {
      const { startIso, endIso } = getCairoTodayBounds();
      query = query.gte("scheduled_at", startIso).lte("scheduled_at", endIso);
    }

    switch (sort) {
      case "scheduled_asc":
        query = query
          .order("scheduled_at", { ascending: true })
          .order("created_at", { ascending: false });
        break;
      case "newest":
        query = query.order("created_at", { ascending: false });
        break;
      case "oldest":
        query = query.order("created_at", { ascending: true });
        break;
      case "scheduled_desc":
      default:
        query = query
          .order("scheduled_at", { ascending: false })
          .order("created_at", { ascending: false });
        break;
    }

    return query;
  };

  const from = (requestedPage - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await buildQuery().range(from, to);

  if (error) {
    return {
      items: [],
      totalCount: 0,
      page: requestedPage,
      pageSize,
      totalPages: 1,
      errorMessage: "تعذر تحميل جدول المواعيد من قاعدة البيانات.",
    };
  }

  let rows = (data ?? []) as AppointmentRow[];
  const totalCount = count ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);

  if (requestedPage > totalPages && totalCount > 0) {
    const safeFrom = (safePage - 1) * pageSize;
    const safeTo = safeFrom + pageSize - 1;
    const clampedRes = await buildQuery().range(safeFrom, safeTo);
    if (!clampedRes.error) {
      rows = (clampedRes.data ?? []) as AppointmentRow[];
    }
  }

  if (rows.length === 0) {
    return {
      items: [],
      totalCount,
      page: safePage,
      pageSize,
      totalPages,
      errorMessage: null,
    };
  }

  const leadIds = Array.from(new Set(rows.map((r) => r.lead_id)));
  const propertyIds = Array.from(new Set(rows.map((r) => r.property_id)));

  const [leadsRes, propertiesRes] = await Promise.all([
    supabase
      .from("leads")
      .select("id, full_name, phone, status")
      .in("id", leadIds),
    supabase
      .from("properties")
      .select("id, title, city, neighborhood, status, listing_type, price")
      .in("id", propertyIds),
  ]);

  const leadMap = new Map<string, AppointmentLeadOption>();
  for (const lead of (leadsRes.data ?? []) as AppointmentLeadOption[]) {
    leadMap.set(lead.id, lead);
  }

  const propertyMap = new Map<string, AppointmentPropertyOption>();
  for (const prop of (propertiesRes.data ?? []) as AppointmentPropertyOption[]) {
    propertyMap.set(prop.id, prop);
  }

  const items: AppointmentWithRelations[] = rows.map((row) => ({
    ...row,
    lead: leadMap.get(row.lead_id) ?? null,
    property: propertyMap.get(row.property_id) ?? null,
  }));

  return {
    items,
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
    errorMessage: null,
  };
}

export async function fetchAppointmentStats(): Promise<AppointmentStats> {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("appointments")
    .select("status, scheduled_at");

  const rows = (data ?? []) as Array<{ status: string; scheduled_at: string }>;
  const { startIso, endIso } = getCairoTodayBounds();
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();

  let pendingCount = 0;
  let todayCount = 0;
  let completedCount = 0;

  for (const row of rows) {
    if (
      row.status === "pending" ||
      row.status === "confirmed" ||
      row.status === "scheduled"
    ) {
      pendingCount += 1;
    }
    if (row.status === "completed") {
      completedCount += 1;
    }
    const scheduledMs = new Date(row.scheduled_at).getTime();
    if (
      !Number.isNaN(scheduledMs) &&
      scheduledMs >= startMs &&
      scheduledMs <= endMs
    ) {
      todayCount += 1;
    }
  }

  return {
    total: rows.length,
    pendingCount,
    todayCount,
    completedCount,
  };
}

export async function fetchAppointmentFormOptions(): Promise<{
  leads: AppointmentLeadOption[];
  properties: AppointmentPropertyOption[];
}> {
  const { supabase } = await requireAdmin();

  const [leadsRes, propertiesRes] = await Promise.all([
    supabase
      .from("leads")
      .select("id, full_name, phone, status")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("properties")
      .select("id, title, city, neighborhood, status, listing_type, price")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  return {
    leads: (leadsRes.data ?? []) as AppointmentLeadOption[],
    properties: (propertiesRes.data ?? []) as AppointmentPropertyOption[],
  };
}
