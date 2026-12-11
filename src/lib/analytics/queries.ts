import { requireAdmin } from "@/lib/auth/require-admin";
import {
  getAppointmentStatusLabel,
} from "@/lib/appointments/types";
import {
  getLeadSourceLabel,
  getLeadStatusLabel,
} from "@/lib/leads/types";
import {
  getListingTypeLabel,
  getPropertyStatusLabel,
  getPropertyTypeLabel,
} from "@/lib/properties/types";
import type {
  AiActivityData,
  AiActivityRecommendation,
  AnalyticsData,
  AnalyticsDateRangePreset,
  DashboardOverviewData,
  DistributionItem,
  TimelinePoint,
} from "@/lib/analytics/types";

const CHART_PALETTE = [
  "#2563eb", // royal blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#0b132b", // navy
  "#6366f1", // indigo
  "#ec4899", // pink
  "#06b6d4", // cyan
  "#ef4444", // red
  "#64748b", // slate
];

const PROPERTY_STATUS_COLORS: Record<string, string> = {
  available: "#10b981",
  reserved: "#f59e0b",
  sold: "#2563eb",
  rented: "#6366f1",
};

const LEAD_STATUS_COLORS: Record<string, string> = {
  new: "#2563eb",
  contacted: "#0b132b",
  qualified: "#06b6d4",
  viewing: "#6366f1",
  negotiation: "#f59e0b",
  won: "#10b981",
  lost: "#ef4444",
};

const APPOINTMENT_STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#2563eb",
  scheduled: "#6366f1",
  completed: "#10b981",
  cancelled: "#ef4444",
  no_show: "#64748b",
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function getCairoOffsetMs(refDate = new Date()): number {
  const cairoStr = refDate.toLocaleString("en-US", { timeZone: "Africa/Cairo" });
  const utcStr = refDate.toLocaleString("en-US", { timeZone: "UTC" });
  return new Date(cairoStr).getTime() - new Date(utcStr).getTime();
}

function getCairoDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function getCairoMonthKey(date: Date): string {
  return getCairoDateKey(date).slice(0, 7);
}

function formatDayBucketLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("ar-EG", {
    month: "short",
    day: "numeric",
  }).format(dt);
}

function formatMonthBucketLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat("ar-EG", {
    year: "numeric",
    month: "short",
  }).format(dt);
}

function resolveDateBounds(
  range: AnalyticsDateRangePreset,
  fromParam?: string,
  toParam?: string
): {
  startMs: number | null;
  endMs: number | null;
  from: string;
  to: string;
  granularity: "day" | "month";
} {
  const now = new Date();
  const offsetMs = getCairoOffsetMs(now);
  const todayKey = getCairoDateKey(now);
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const todayEndMs = Date.UTC(ty, tm - 1, td, 23, 59, 59, 999) - offsetMs;

  if (range === "all") {
    return {
      startMs: null,
      endMs: null,
      from: "",
      to: "",
      granularity: "month",
    };
  }

  if (range === "custom") {
    const validFrom = fromParam && DATE_RE.test(fromParam) ? fromParam : "";
    const validTo = toParam && DATE_RE.test(toParam) ? toParam : "";
    if (!validFrom && !validTo) {
      return {
        startMs: null,
        endMs: null,
        from: "",
        to: "",
        granularity: "month",
      };
    }

    const startKey = validFrom || validTo;
    const endKey = validTo || validFrom;
    const [orderedStart, orderedEnd] =
      startKey <= endKey ? [startKey, endKey] : [endKey, startKey];

    const [sy, sm, sd] = orderedStart.split("-").map(Number);
    const [ey, em, ed] = orderedEnd.split("-").map(Number);
    const startMs = Date.UTC(sy, sm - 1, sd, 0, 0, 0, 0) - offsetMs;
    const endMs = Date.UTC(ey, em - 1, ed, 23, 59, 59, 999) - offsetMs;
    const diffDays = Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24));

    return {
      startMs,
      endMs,
      from: orderedStart,
      to: orderedEnd,
      granularity: diffDays <= 45 ? "day" : "month",
    };
  }

  const daysBack =
    range === "7d" ? 6 : range === "30d" ? 29 : range === "90d" ? 89 : 364;
  const startDt = new Date(Date.UTC(ty, tm - 1, td - daysBack, 0, 0, 0, 0));
  const startMs = startDt.getTime() - offsetMs;
  const fromKey = getCairoDateKey(new Date(startMs));

  return {
    startMs,
    endMs: todayEndMs,
    from: fromKey,
    to: todayKey,
    granularity: daysBack <= 45 ? "day" : "month",
  };
}

function isWithinRange(
  iso: string | null | undefined,
  startMs: number | null,
  endMs: number | null
): boolean {
  if (startMs === null && endMs === null) return true;
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (startMs !== null && t < startMs) return false;
  if (endMs !== null && t > endMs) return false;
  return true;
}

function buildDistribution(
  counts: Map<string, number>,
  total: number,
  labelFn: (key: string) => string,
  colorMap?: Record<string, string>
): DistributionItem[] {
  const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  return entries.map(([key, count], idx) => ({
    key,
    label: labelFn(key),
    count,
    percentage: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    fill: colorMap?.[key] ?? CHART_PALETTE[idx % CHART_PALETTE.length],
  }));
}

export async function fetchAnalyticsData(options?: {
  range?: AnalyticsDateRangePreset;
  from?: string;
  to?: string;
}): Promise<AnalyticsData> {
  const { supabase } = await requireAdmin();
  const range: AnalyticsDateRangePreset = options?.range ?? "all";
  const bounds = resolveDateBounds(range, options?.from, options?.to);

  const [propRes, leadRes, apptRes] = await Promise.all([
    supabase
      .from("properties")
      .select("id, property_type, listing_type, status, price, created_at"),
    supabase
      .from("leads")
      .select("id, status, source, created_at"),
    supabase
      .from("appointments")
      .select("id, status, scheduled_at, created_at"),
  ]);

  if (propRes.error || leadRes.error || apptRes.error) {
    return {
      range,
      from: bounds.from,
      to: bounds.to,
      granularity: bounds.granularity,
      summary: {
        totalProperties: 0,
        availableProperties: 0,
        reservedProperties: 0,
        closedProperties: 0,
        pricedPropertiesCount: 0,
        totalPortfolioValue: 0,
        averagePropertyPrice: null,
        totalLeads: 0,
        newLeads: 0,
        activeLeads: 0,
        wonLeads: 0,
        lostLeads: 0,
        leadConversionRate: 0,
        totalAppointments: 0,
        pendingAppointments: 0,
        confirmedAppointments: 0,
        completedAppointments: 0,
        cancelledAppointments: 0,
        appointmentCompletionRate: 0,
      },
      propertiesByStatus: [],
      propertiesByType: [],
      propertiesByListingType: [],
      leadsByStatus: [],
      leadsBySource: [],
      appointmentsByStatus: [],
      timeline: [],
      errorMessage: "تعذر تحميل بيانات التحليلات من قاعدة البيانات.",
    };
  }

  const allProps = (propRes.data ?? []) as Array<{
    id: string;
    property_type: string;
    listing_type: string;
    status: string;
    price: number | null;
    created_at: string | null;
  }>;
  const allLeads = (leadRes.data ?? []) as Array<{
    id: string;
    status: string;
    source: string | null;
    created_at: string | null;
  }>;
  const allAppts = (apptRes.data ?? []) as Array<{
    id: string;
    status: string;
    scheduled_at: string;
    created_at: string | null;
  }>;

  const props = allProps.filter((p) =>
    isWithinRange(p.created_at, bounds.startMs, bounds.endMs)
  );
  const leads = allLeads.filter((l) =>
    isWithinRange(l.created_at, bounds.startMs, bounds.endMs)
  );
  const appts = allAppts.filter((a) =>
    isWithinRange(a.scheduled_at, bounds.startMs, bounds.endMs)
  );

  // Properties aggregations
  const propStatusCounts = new Map<string, number>();
  const propTypeCounts = new Map<string, number>();
  const propListingCounts = new Map<string, number>();
  let availableProperties = 0;
  let reservedProperties = 0;
  let closedProperties = 0;
  let pricedPropertiesCount = 0;
  let totalPortfolioValue = 0;

  for (const p of props) {
    propStatusCounts.set(p.status, (propStatusCounts.get(p.status) ?? 0) + 1);
    propTypeCounts.set(
      p.property_type,
      (propTypeCounts.get(p.property_type) ?? 0) + 1
    );
    propListingCounts.set(
      p.listing_type,
      (propListingCounts.get(p.listing_type) ?? 0) + 1
    );

    if (p.status === "available") availableProperties += 1;
    else if (p.status === "reserved") reservedProperties += 1;
    else if (p.status === "sold" || p.status === "rented") closedProperties += 1;

    const numericPrice = p.price !== null ? Number(p.price) : NaN;
    if (Number.isFinite(numericPrice) && numericPrice >= 0) {
      pricedPropertiesCount += 1;
      totalPortfolioValue += numericPrice;
    }
  }

  // Leads aggregations
  const leadStatusCounts = new Map<string, number>();
  const leadSourceCounts = new Map<string, number>();
  let newLeads = 0;
  let activeLeads = 0;
  let wonLeads = 0;
  let lostLeads = 0;

  for (const l of leads) {
    leadStatusCounts.set(l.status, (leadStatusCounts.get(l.status) ?? 0) + 1);
    const srcKey = l.source || "unspecified";
    leadSourceCounts.set(srcKey, (leadSourceCounts.get(srcKey) ?? 0) + 1);

    if (l.status === "new") newLeads += 1;
    else if (l.status === "won") wonLeads += 1;
    else if (l.status === "lost") lostLeads += 1;
    else activeLeads += 1;
  }

  // Appointments aggregations
  const apptStatusCounts = new Map<string, number>();
  let pendingAppointments = 0;
  let confirmedAppointments = 0;
  let completedAppointments = 0;
  let cancelledAppointments = 0;

  for (const a of appts) {
    apptStatusCounts.set(a.status, (apptStatusCounts.get(a.status) ?? 0) + 1);
    if (a.status === "pending") pendingAppointments += 1;
    else if (a.status === "confirmed" || a.status === "scheduled")
      confirmedAppointments += 1;
    else if (a.status === "completed") completedAppointments += 1;
    else if (a.status === "cancelled" || a.status === "no_show")
      cancelledAppointments += 1;
  }

  // Timeline buckets (strictly derived from real timestamps)
  const timelineMap = new Map<
    string,
    { properties: number; leads: number; appointments: number }
  >();

  const toBucket = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return bounds.granularity === "day"
      ? getCairoDateKey(d)
      : getCairoMonthKey(d);
  };

  // Pre-seed continuous day buckets for bounded short ranges so trends read cleanly
  if (
    bounds.granularity === "day" &&
    bounds.startMs !== null &&
    bounds.endMs !== null
  ) {
    const startKey = getCairoDateKey(new Date(bounds.startMs));
    const endKey = getCairoDateKey(new Date(bounds.endMs));
    const [sy, sm, sd] = startKey.split("-").map(Number);
    const [ey, em, ed] = endKey.split("-").map(Number);
    const cursor = new Date(Date.UTC(sy, sm - 1, sd, 12, 0, 0));
    const endCursor = new Date(Date.UTC(ey, em - 1, ed, 12, 0, 0));
    let guard = 0;
    while (cursor <= endCursor && guard < 60) {
      const k = cursor.toISOString().slice(0, 10);
      timelineMap.set(k, { properties: 0, leads: 0, appointments: 0 });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      guard += 1;
    }
  }

  for (const p of props) {
    const key = toBucket(p.created_at);
    if (!key) continue;
    const cur = timelineMap.get(key) ?? {
      properties: 0,
      leads: 0,
      appointments: 0,
    };
    cur.properties += 1;
    timelineMap.set(key, cur);
  }

  for (const l of leads) {
    const key = toBucket(l.created_at);
    if (!key) continue;
    const cur = timelineMap.get(key) ?? {
      properties: 0,
      leads: 0,
      appointments: 0,
    };
    cur.leads += 1;
    timelineMap.set(key, cur);
  }

  for (const a of appts) {
    const key = toBucket(a.scheduled_at);
    if (!key) continue;
    const cur = timelineMap.get(key) ?? {
      properties: 0,
      leads: 0,
      appointments: 0,
    };
    cur.appointments += 1;
    timelineMap.set(key, cur);
  }

  const timeline: TimelinePoint[] = Array.from(timelineMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([bucketKey, counts]) => ({
      bucketKey,
      label:
        bounds.granularity === "day"
          ? formatDayBucketLabel(bucketKey)
          : formatMonthBucketLabel(bucketKey),
      ...counts,
    }));

  const hasAnyRecordInRange =
    props.length > 0 || leads.length > 0 || appts.length > 0;

  return {
    range,
    from: bounds.from,
    to: bounds.to,
    granularity: bounds.granularity,
    summary: {
      totalProperties: props.length,
      availableProperties,
      reservedProperties,
      closedProperties,
      pricedPropertiesCount,
      totalPortfolioValue,
      averagePropertyPrice:
        pricedPropertiesCount > 0
          ? Math.round(totalPortfolioValue / pricedPropertiesCount)
          : null,
      totalLeads: leads.length,
      newLeads,
      activeLeads,
      wonLeads,
      lostLeads,
      leadConversionRate:
        leads.length > 0
          ? Math.round((wonLeads / leads.length) * 1000) / 10
          : 0,
      totalAppointments: appts.length,
      pendingAppointments,
      confirmedAppointments,
      completedAppointments,
      cancelledAppointments,
      appointmentCompletionRate:
        appts.length > 0
          ? Math.round((completedAppointments / appts.length) * 1000) / 10
          : 0,
    },
    propertiesByStatus: buildDistribution(
      propStatusCounts,
      props.length,
      getPropertyStatusLabel,
      PROPERTY_STATUS_COLORS
    ),
    propertiesByType: buildDistribution(
      propTypeCounts,
      props.length,
      getPropertyTypeLabel
    ),
    propertiesByListingType: buildDistribution(
      propListingCounts,
      props.length,
      getListingTypeLabel
    ),
    leadsByStatus: buildDistribution(
      leadStatusCounts,
      leads.length,
      getLeadStatusLabel,
      LEAD_STATUS_COLORS
    ),
    leadsBySource: buildDistribution(
      leadSourceCounts,
      leads.length,
      (key) => (key === "unspecified" ? "غير محدد" : getLeadSourceLabel(key))
    ),
    appointmentsByStatus: buildDistribution(
      apptStatusCounts,
      appts.length,
      getAppointmentStatusLabel,
      APPOINTMENT_STATUS_COLORS
    ),
    timeline: hasAnyRecordInRange ? timeline : [],
    errorMessage: null,
  };
}

export async function fetchDashboardOverviewData(): Promise<DashboardOverviewData> {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const nowIso = now.toISOString();
  const offsetMs = getCairoOffsetMs(now);
  const todayKey = getCairoDateKey(now);
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const todayStartMs = Date.UTC(ty, tm - 1, td, 0, 0, 0, 0) - offsetMs;
  const todayEndMs = Date.UTC(ty, tm - 1, td, 23, 59, 59, 999) - offsetMs;

  const [propsRes, propImgsRes, leadsRes, apptsRes, recentLeadsRes, upcomingApptsRes] =
    await Promise.all([
      supabase.from("properties").select("id, status"),
      supabase.from("property_images").select("property_id"),
      supabase.from("leads").select("id, status, source"),
      supabase.from("appointments").select("id, status, scheduled_at"),
      supabase
        .from("leads")
        .select("id, full_name, phone, status, source, created_at")
        .order("created_at", { ascending: false })
        .limit(4),
      supabase
        .from("appointments")
        .select("id, lead_id, property_id, scheduled_at, status")
        .gte("scheduled_at", nowIso)
        .in("status", ["pending", "confirmed", "scheduled"])
        .order("scheduled_at", { ascending: true })
        .limit(4),
    ]);

  if (propsRes.error || leadsRes.error || apptsRes.error) {
    return {
      propertiesTotal: 0,
      propertiesAvailable: 0,
      leadsTotal: 0,
      leadsNew: 0,
      leadsWon: 0,
      conversionRate: 0,
      upcomingAppointmentsCount: 0,
      todayAppointmentsCount: 0,
      chatbotLeadsCount: 0,
      propertiesWithoutImagesCount: 0,
      pendingAppointmentsCount: 0,
      recentLeads: [],
      upcomingAppointments: [],
      errorMessage: "تعذر تحميل مؤشرات لوحة التحكم من قاعدة البيانات.",
    };
  }

  const propRows = (propsRes.data ?? []) as Array<{ id: string; status: string }>;
  const propIdsWithImages = new Set(
    ((propImgsRes.data ?? []) as Array<{ property_id: string }>).map(
      (i) => i.property_id
    )
  );
  const propertiesAvailable = propRows.filter(
    (p) => p.status === "available"
  ).length;
  const propertiesWithoutImagesCount = propRows.filter(
    (p) => p.status === "available" && !propIdsWithImages.has(p.id)
  ).length;

  const leadRows = (leadsRes.data ?? []) as Array<{
    id: string;
    status: string;
    source: string | null;
  }>;
  const leadsNew = leadRows.filter((l) => l.status === "new").length;
  const leadsWon = leadRows.filter((l) => l.status === "won").length;
  const chatbotLeadsCount = leadRows.filter(
    (l) => l.source === "chatbot"
  ).length;
  const conversionRate =
    leadRows.length > 0
      ? Math.round((leadsWon / leadRows.length) * 1000) / 10
      : 0;

  const apptRows = (apptsRes.data ?? []) as Array<{
    id: string;
    status: string;
    scheduled_at: string;
  }>;
  const nowMs = now.getTime();
  let upcomingAppointmentsCount = 0;
  let todayAppointmentsCount = 0;
  let pendingAppointmentsCount = 0;

  for (const a of apptRows) {
    if (a.status === "pending") pendingAppointmentsCount += 1;
    const t = new Date(a.scheduled_at).getTime();
    if (Number.isNaN(t)) continue;
    if (
      t >= nowMs &&
      (a.status === "pending" ||
        a.status === "confirmed" ||
        a.status === "scheduled")
    ) {
      upcomingAppointmentsCount += 1;
    }
    if (t >= todayStartMs && t <= todayEndMs) {
      todayAppointmentsCount += 1;
    }
  }

  // Hydrate upcoming appointment lead & property titles
  const rawUpcoming = (upcomingApptsRes.data ?? []) as Array<{
    id: string;
    lead_id: string;
    property_id: string;
    scheduled_at: string;
    status: string;
  }>;

  const leadNameMap = new Map<string, string>();
  const propTitleMap = new Map<string, string>();

  if (rawUpcoming.length > 0) {
    const uLeadIds = Array.from(new Set(rawUpcoming.map((u) => u.lead_id)));
    const uPropIds = Array.from(new Set(rawUpcoming.map((u) => u.property_id)));
    const [uLeads, uProps] = await Promise.all([
      supabase.from("leads").select("id, full_name").in("id", uLeadIds),
      supabase.from("properties").select("id, title").in("id", uPropIds),
    ]);
    for (const l of (uLeads.data ?? []) as Array<{ id: string; full_name: string }>) {
      leadNameMap.set(l.id, l.full_name);
    }
    for (const p of (uProps.data ?? []) as Array<{ id: string; title: string }>) {
      propTitleMap.set(p.id, p.title);
    }
  }

  return {
    propertiesTotal: propRows.length,
    propertiesAvailable,
    leadsTotal: leadRows.length,
    leadsNew,
    leadsWon,
    conversionRate,
    upcomingAppointmentsCount,
    todayAppointmentsCount,
    chatbotLeadsCount,
    propertiesWithoutImagesCount,
    pendingAppointmentsCount,
    recentLeads: ((recentLeadsRes.data ?? []) as DashboardOverviewData["recentLeads"]),
    upcomingAppointments: rawUpcoming.map((u) => ({
      id: u.id,
      scheduled_at: u.scheduled_at,
      status: u.status,
      lead_name: leadNameMap.get(u.lead_id) ?? "عميل",
      property_title: propTitleMap.get(u.property_id) ?? "عقار",
    })),
    errorMessage: null,
  };
}

export async function fetchAiActivityData(): Promise<AiActivityData> {
  const { supabase } = await requireAdmin();
  const nowMs = Date.now();
  const next48hMs = nowMs + 48 * 60 * 60 * 1000;

  const [propsRes, imgsRes, leadsRes, apptsRes, chatbotLeadsRes] =
    await Promise.all([
      supabase.from("properties").select("id, status"),
      supabase.from("property_images").select("property_id"),
      supabase.from("leads").select("id, status, source"),
      supabase.from("appointments").select("id, status, scheduled_at"),
      supabase
        .from("leads")
        .select("id, full_name, phone, status, preferred_city, created_at")
        .eq("source", "chatbot")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  if (propsRes.error || leadsRes.error || apptsRes.error) {
    return {
      chatbotLeadsCount: 0,
      newLeadsNeedingFollowUp: 0,
      pendingAppointmentsCount: 0,
      upcomingSoonAppointmentsCount: 0,
      propertiesWithoutImagesCount: 0,
      totalProperties: 0,
      totalLeads: 0,
      totalAppointments: 0,
      recommendations: [],
      recentChatbotLeads: [],
      errorMessage: "تعذر تحميل بيانات مركز النشاط من قاعدة البيانات.",
    };
  }

  const props = (propsRes.data ?? []) as Array<{ id: string; status: string }>;
  const imgPropIds = new Set(
    ((imgsRes.data ?? []) as Array<{ property_id: string }>).map(
      (i) => i.property_id
    )
  );
  const leads = (leadsRes.data ?? []) as Array<{
    id: string;
    status: string;
    source: string | null;
  }>;
  const appts = (apptsRes.data ?? []) as Array<{
    id: string;
    status: string;
    scheduled_at: string;
  }>;

  const chatbotLeadsCount = leads.filter((l) => l.source === "chatbot").length;
  const newLeadsNeedingFollowUp = leads.filter((l) => l.status === "new").length;
  const pendingAppointmentsCount = appts.filter(
    (a) => a.status === "pending"
  ).length;
  const upcomingSoonAppointmentsCount = appts.filter((a) => {
    const t = new Date(a.scheduled_at).getTime();
    return (
      !Number.isNaN(t) &&
      t >= nowMs &&
      t <= next48hMs &&
      (a.status === "pending" ||
        a.status === "confirmed" ||
        a.status === "scheduled")
    );
  }).length;
  const propertiesWithoutImagesCount = props.filter(
    (p) => p.status === "available" && !imgPropIds.has(p.id)
  ).length;

  const recommendations: AiActivityRecommendation[] = [];

  if (newLeadsNeedingFollowUp > 0) {
    recommendations.push({
      id: "new-leads",
      severity: "warning",
      category: "leads",
      title: "عملاء جدد بانتظار التواصل الأول",
      description: `يوجد ${newLeadsNeedingFollowUp} عميل بحالة «جديد» لم يتم تحديث حالة تواصلهم بعد.`,
      count: newLeadsNeedingFollowUp,
      href: "/dashboard/leads?status=new",
      ctaLabel: "متابعة العملاء الجدد",
    });
  }

  if (pendingAppointmentsCount > 0) {
    recommendations.push({
      id: "pending-appts",
      severity: "warning",
      category: "appointments",
      title: "مواعيد معاينة بانتظار التأكيد",
      description: `يوجد ${pendingAppointmentsCount} موعد معاينة بحالة «قيد الانتظار» ويوصى بتأكيدها مع العملاء.`,
      count: pendingAppointmentsCount,
      href: "/dashboard/appointments?status=pending",
      ctaLabel: "مراجعة المواعيد المنتظرة",
    });
  }

  if (upcomingSoonAppointmentsCount > 0) {
    recommendations.push({
      id: "soon-appts",
      severity: "info",
      category: "appointments",
      title: "معاينات قريبة خلال 48 ساعة",
      description: `لديك ${upcomingSoonAppointmentsCount} موعد معاينة مجدول خلال الساعات الـ 48 القادمة.`,
      count: upcomingSoonAppointmentsCount,
      href: "/dashboard/appointments?timeframe=upcoming",
      ctaLabel: "استعراض الجدول القادم",
    });
  }

  if (propertiesWithoutImagesCount > 0) {
    recommendations.push({
      id: "props-no-images",
      severity: "info",
      category: "properties",
      title: "عقارات متاحة بدون صور مرفوعة",
      description: `يوجد ${propertiesWithoutImagesCount} عقار متاح حاليًا لا يحتوي على صور في التخزين الخاص.`,
      count: propertiesWithoutImagesCount,
      href: "/dashboard/properties?status=available",
      ctaLabel: "استكمال صور العقارات",
    });
  }

  if (chatbotLeadsCount > 0) {
    recommendations.push({
      id: "chatbot-leads",
      severity: "success",
      category: "chatbot",
      title: "استفسارات واردة عبر المساعد الذكي",
      description: `تم تسجيل ${chatbotLeadsCount} عميل محتمل من قناة المساعد الذكي في قاعدة البيانات.`,
      count: chatbotLeadsCount,
      href: "/dashboard/leads?source=chatbot",
      ctaLabel: "عرض عملاء المساعد الذكي",
    });
  }

  return {
    chatbotLeadsCount,
    newLeadsNeedingFollowUp,
    pendingAppointmentsCount,
    upcomingSoonAppointmentsCount,
    propertiesWithoutImagesCount,
    totalProperties: props.length,
    totalLeads: leads.length,
    totalAppointments: appts.length,
    recommendations,
    recentChatbotLeads:
      (chatbotLeadsRes.data ?? []) as AiActivityData["recentChatbotLeads"],
    errorMessage: null,
  };
}
