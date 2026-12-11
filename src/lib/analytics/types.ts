export type AnalyticsDateRangePreset =
  | "all"
  | "7d"
  | "30d"
  | "90d"
  | "1y"
  | "custom";

export const ANALYTICS_RANGE_OPTIONS: ReadonlyArray<{
  value: AnalyticsDateRangePreset;
  label: string;
}> = [
  { value: "all", label: "كل الفترات" },
  { value: "7d", label: "آخر 7 أيام" },
  { value: "30d", label: "آخر 30 يومًا" },
  { value: "90d", label: "آخر 90 يومًا" },
  { value: "1y", label: "آخر 12 شهرًا" },
  { value: "custom", label: "فترة مخصصة" },
];

export interface DistributionItem {
  key: string;
  label: string;
  count: number;
  percentage: number;
  fill: string;
}

export interface TimelinePoint {
  bucketKey: string;
  label: string;
  properties: number;
  leads: number;
  appointments: number;
}

export interface AnalyticsSummary {
  totalProperties: number;
  availableProperties: number;
  reservedProperties: number;
  closedProperties: number;
  pricedPropertiesCount: number;
  totalPortfolioValue: number;
  averagePropertyPrice: number | null;
  totalLeads: number;
  newLeads: number;
  activeLeads: number;
  wonLeads: number;
  lostLeads: number;
  leadConversionRate: number;
  totalAppointments: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  appointmentCompletionRate: number;
}

export interface AnalyticsData {
  range: AnalyticsDateRangePreset;
  from: string;
  to: string;
  granularity: "day" | "month";
  summary: AnalyticsSummary;
  propertiesByStatus: DistributionItem[];
  propertiesByType: DistributionItem[];
  propertiesByListingType: DistributionItem[];
  leadsByStatus: DistributionItem[];
  leadsBySource: DistributionItem[];
  appointmentsByStatus: DistributionItem[];
  timeline: TimelinePoint[];
  errorMessage: string | null;
}

export interface DashboardOverviewData {
  propertiesTotal: number;
  propertiesAvailable: number;
  leadsTotal: number;
  leadsNew: number;
  leadsWon: number;
  conversionRate: number;
  upcomingAppointmentsCount: number;
  todayAppointmentsCount: number;
  chatbotLeadsCount: number;
  propertiesWithoutImagesCount: number;
  pendingAppointmentsCount: number;
  recentLeads: Array<{
    id: string;
    full_name: string;
    phone: string;
    status: string;
    source: string | null;
    created_at: string | null;
  }>;
  upcomingAppointments: Array<{
    id: string;
    scheduled_at: string;
    status: string;
    lead_name: string;
    property_title: string;
  }>;
  errorMessage: string | null;
}

export interface AiActivityRecommendation {
  id: string;
  severity: "info" | "warning" | "success";
  category: "leads" | "appointments" | "properties" | "chatbot";
  title: string;
  description: string;
  count: number;
  href: string;
  ctaLabel: string;
}

export interface AiActivityData {
  chatbotLeadsCount: number;
  newLeadsNeedingFollowUp: number;
  pendingAppointmentsCount: number;
  upcomingSoonAppointmentsCount: number;
  propertiesWithoutImagesCount: number;
  totalProperties: number;
  totalLeads: number;
  totalAppointments: number;
  recommendations: AiActivityRecommendation[];
  recentChatbotLeads: Array<{
    id: string;
    full_name: string;
    phone: string;
    status: string;
    preferred_city: string | null;
    created_at: string | null;
  }>;
  errorMessage: string | null;
}
