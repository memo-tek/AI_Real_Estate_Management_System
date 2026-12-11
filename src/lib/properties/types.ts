import type { BadgeVariant } from "@/components/ui";

export const PROPERTY_IMAGES_BUCKET = "property-images" as const;

export const PROPERTY_TYPE_OPTIONS = [
  { value: "apartment", label: "شقة" },
  { value: "villa", label: "فيلا" },
  { value: "duplex", label: "دوبلكس" },
  { value: "penthouse", label: "بنتهاوس" },
  { value: "townhouse", label: "تاون هاوس" },
  { value: "commercial", label: "تجاري / محل" },
  { value: "office", label: "مكتب إداري" },
  { value: "land", label: "أرض" },
  { value: "chalet", label: "شاليه" },
] as const;

export const LISTING_TYPE_OPTIONS = [
  { value: "sale", label: "للبيع" },
  { value: "rent", label: "للإيجار" },
] as const;

export const PROPERTY_STATUS_OPTIONS = [
  { value: "available", label: "متاح" },
  { value: "reserved", label: "محجوز" },
  { value: "sold", label: "تم البيع" },
  { value: "rented", label: "تم التأجير" },
] as const;

export const PROPERTY_SORT_OPTIONS = [
  { value: "newest", label: "الأحدث أولًا" },
  { value: "oldest", label: "الأقدم أولًا" },
  { value: "price_asc", label: "السعر: من الأقل للأعلى" },
  { value: "price_desc", label: "السعر: من الأعلى للأقل" },
  { value: "area_desc", label: "المساحة: الأكبر أولًا" },
] as const;

export type PropertySortKey = (typeof PROPERTY_SORT_OPTIONS)[number]["value"];

export interface PropertyRow {
  id: string;
  title: string;
  description: string | null;
  property_type: string;
  listing_type: string;
  price: number | null;
  area: number | null;
  address: string | null;
  city: string | null;
  neighborhood: string | null;
  google_maps_url: string | null;
  status: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface PropertyImageRow {
  id: string;
  property_id: string;
  image_url: string;
  is_primary: boolean | null;
  created_at: string | null;
}

export interface PropertyImageWithUrl extends PropertyImageRow {
  signedUrl: string | null;
}

export interface PropertyWithImages extends PropertyRow {
  images: PropertyImageWithUrl[];
  primaryImageUrl: string | null;
}

export interface PropertyQueryFilters {
  q?: string;
  status?: string;
  property_type?: string;
  listing_type?: string;
  sort?: PropertySortKey;
  page?: number;
  pageSize?: number;
}

export interface PropertyStats {
  total: number;
  available: number;
  reserved: number;
  closed: number;
}

const labelLookup = (
  options: readonly { value: string; label: string }[],
  value: string
) => options.find((opt) => opt.value === value)?.label ?? value;

export function getPropertyTypeLabel(value: string) {
  return labelLookup(PROPERTY_TYPE_OPTIONS, value);
}

export function getListingTypeLabel(value: string) {
  return labelLookup(LISTING_TYPE_OPTIONS, value);
}

export function getPropertyStatusLabel(value: string) {
  return labelLookup(PROPERTY_STATUS_OPTIONS, value);
}

export function getPropertyStatusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "available":
      return "success";
    case "reserved":
      return "warning";
    case "sold":
    case "rented":
      return "danger";
    default:
      return "default";
  }
}
