import { requireAdmin } from "@/lib/auth/require-admin";
import {
  PROPERTY_IMAGES_BUCKET,
  type PropertyImageRow,
  type PropertyImageWithUrl,
  type PropertyQueryFilters,
  type PropertyRow,
  type PropertySortKey,
  type PropertyStats,
  type PropertyWithImages,
} from "@/lib/properties/types";

const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour
export const DEFAULT_PROPERTIES_PAGE_SIZE = 9;

/**
 * Resolves a stored `image_url` value to a bucket-relative object path.
 * Supports both relative object paths (`properties/<id>/<file>`) and legacy full URLs.
 */
export function extractStorageObjectPath(imageUrl: string): string | null {
  const trimmed = imageUrl.trim();
  if (!trimmed) return null;

  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
    return trimmed.replace(/^\/+/, "");
  }

  const marker = `/${PROPERTY_IMAGES_BUCKET}/`;
  const idx = trimmed.indexOf(marker);
  if (idx !== -1) {
    const afterMarker = trimmed.slice(idx + marker.length);
    return decodeURIComponent(afterMarker.split("?")[0]);
  }

  return null;
}

function sanitizeSearchTerm(raw?: string): string {
  if (!raw) return "";
  return raw.replace(/[,%()]/g, " ").trim();
}

export interface PropertiesPageResult {
  items: PropertyWithImages[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  errorMessage: string | null;
}

export async function fetchPropertiesPage(
  filters: PropertyQueryFilters = {}
): Promise<PropertiesPageResult> {
  const { supabase } = await requireAdmin();

  const pageSize = Math.max(1, Math.min(50, filters.pageSize ?? DEFAULT_PROPERTIES_PAGE_SIZE));
  const requestedPage = Math.max(1, filters.page ?? 1);
  const sort: PropertySortKey = filters.sort ?? "newest";

  const buildQuery = () => {
    let query = supabase
      .from("properties")
      .select("*", { count: "exact" });

    const searchTerm = sanitizeSearchTerm(filters.q);
    if (searchTerm) {
      query = query.or(
        `title.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%,neighborhood.ilike.%${searchTerm}%,address.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
      );
    }

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters.property_type && filters.property_type !== "all") {
      query = query.eq("property_type", filters.property_type);
    }
    if (filters.listing_type && filters.listing_type !== "all") {
      query = query.eq("listing_type", filters.listing_type);
    }

    switch (sort) {
      case "oldest":
        query = query.order("created_at", { ascending: true });
        break;
      case "price_asc":
        query = query.order("price", { ascending: true, nullsFirst: false });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false, nullsFirst: false });
        break;
      case "area_desc":
        query = query.order("area", { ascending: false, nullsFirst: false });
        break;
      case "newest":
      default:
        query = query.order("created_at", { ascending: false });
        break;
    }

    return query;
  };

  const from = (requestedPage - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data: propertiesData, count, error } = await buildQuery().range(from, to);

  if (error) {
    return {
      items: [],
      totalCount: 0,
      page: requestedPage,
      pageSize,
      totalPages: 1,
      errorMessage: "تعذر تحميل قائمة العقارات من قاعدة البيانات.",
    };
  }

  let rows = (propertiesData ?? []) as PropertyRow[];
  const totalCount = count ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);

  if (requestedPage > totalPages && totalCount > 0) {
    const safeFrom = (safePage - 1) * pageSize;
    const safeTo = safeFrom + pageSize - 1;
    const clampedRes = await buildQuery().range(safeFrom, safeTo);
    if (!clampedRes.error) {
      rows = (clampedRes.data ?? []) as PropertyRow[];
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

  const propertyIds = rows.map((row) => row.id);
  const { data: imagesData } = await supabase
    .from("property_images")
    .select("*")
    .in("property_id", propertyIds)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true });

  const imageRows = (imagesData ?? []) as PropertyImageRow[];

  // Collect storage paths for a single batch signed-URL request
  const pathList: string[] = [];
  const rowToStoragePath = new Map<string, string>();
  for (const img of imageRows) {
    const path = extractStorageObjectPath(img.image_url);
    if (path) {
      rowToStoragePath.set(img.id, path);
      pathList.push(path);
    }
  }

  const signedUrlByPath = new Map<string, string>();
  if (pathList.length > 0) {
    const uniquePaths = Array.from(new Set(pathList));
    const { data: signedEntries } = await supabase.storage
      .from(PROPERTY_IMAGES_BUCKET)
      .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

    if (signedEntries) {
      for (const entry of signedEntries) {
        if (entry.path && entry.signedUrl && !entry.error) {
          signedUrlByPath.set(entry.path, entry.signedUrl);
        }
      }
    }
  }

  const imagesByProperty = new Map<string, PropertyImageWithUrl[]>();
  for (const img of imageRows) {
    const storagePath = rowToStoragePath.get(img.id);
    const signedUrl = storagePath
      ? signedUrlByPath.get(storagePath) ?? null
      : img.image_url.startsWith("http")
        ? img.image_url
        : null;

    const existingList = imagesByProperty.get(img.property_id) ?? [];
    existingList.push({ ...img, signedUrl });
    imagesByProperty.set(img.property_id, existingList);
  }

  const items: PropertyWithImages[] = rows.map((row) => {
    const images = imagesByProperty.get(row.id) ?? [];
    const primary = images.find((i) => i.is_primary) ?? images[0] ?? null;
    return {
      ...row,
      images,
      primaryImageUrl: primary?.signedUrl ?? null,
    };
  });

  return {
    items,
    totalCount,
    page: Math.min(requestedPage, totalPages),
    pageSize,
    totalPages,
    errorMessage: null,
  };
}

export async function fetchPropertyStats(): Promise<PropertyStats> {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("properties").select("status");

  const rows = (data ?? []) as Array<{ status: string }>;
  let available = 0;
  let reserved = 0;
  let closed = 0;

  for (const row of rows) {
    if (row.status === "available") available += 1;
    else if (row.status === "reserved") reserved += 1;
    else if (row.status === "sold" || row.status === "rented") closed += 1;
  }

  return {
    total: rows.length,
    available,
    reserved,
    closed,
  };
}
