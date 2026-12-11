import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { extractStorageObjectPath } from "@/lib/properties/queries";
import {
  PROPERTY_IMAGES_BUCKET,
  type PropertyImageRow,
} from "@/lib/properties/types";
import { createClient as createServerSupabaseClient } from "@/lib/supabase/server";

const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour
const CAIRO_TIME_ZONE = "Africa/Cairo";

const AR_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("ar-EG", {
  weekday: "long",
  timeZone: CAIRO_TIME_ZONE,
});
const EN_WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  timeZone: CAIRO_TIME_ZONE,
});
const CAIRO_DATE_PARTS_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: CAIRO_TIME_ZONE,
});
const AR_MONTH_FORMATTER = new Intl.DateTimeFormat("ar-EG", {
  month: "long",
  timeZone: CAIRO_TIME_ZONE,
});
const EN_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: CAIRO_TIME_ZONE,
});

const AR_WEEKDAY_REGEX =
  /(^|[^\p{L}\p{N}_])(الأحد|الاحد|الإثنين|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة|السبت)(?![\p{L}\p{N}_])/gu;
const EN_WEEKDAY_REGEX =
  /\b(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/gi;

interface AppointmentDateInfo {
  scheduledAt: string;
  dateKey: string;
  year: string;
  month: string;
  day: string;
  arMonth: string;
  enMonth: string;
  arWeekday: string;
  enWeekday: string;
}

function buildAppointmentDateInfo(
  scheduledAt: unknown
): AppointmentDateInfo | null {
  if (typeof scheduledAt !== "string") return null;
  const trimmed = scheduledAt.trim();
  if (!trimmed) return null;

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;

  const parts = CAIRO_DATE_PARTS_FORMATTER.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  if (!year || !month || !day) return null;

  return {
    scheduledAt: trimmed,
    dateKey: `${year}-${month}-${day}`,
    year,
    month,
    day,
    arMonth: AR_MONTH_FORMATTER.format(date),
    enMonth: EN_MONTH_FORMATTER.format(date),
    arWeekday: AR_WEEKDAY_FORMATTER.format(date),
    enWeekday: EN_WEEKDAY_FORMATTER.format(date),
  };
}

function normalizeDigits(text: string): string {
  return text.replace(/[\u0660-\u0669]/g, (ch) =>
    String(ch.charCodeAt(0) - 0x0660)
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function lineContainsAppointmentDate(
  line: string,
  info: AppointmentDateInfo
): boolean {
  const normalized = normalizeDigits(line);
  const mNum = String(Number(info.month));
  const dNum = String(Number(info.day));

  const isoPattern = new RegExp(
    `(?:^|\\D)${info.year}[-/]0?${mNum}[-/]0?${dNum}(?:\\D|$)`
  );
  const dmyPattern = new RegExp(
    `(?:^|\\D)0?${dNum}[-/]0?${mNum}[-/]${info.year}(?:\\D|$)`
  );
  const arMonthPattern = new RegExp(
    `(?:^|\\D)0?${dNum}\\s+${escapeRegExp(info.arMonth)}(?:\\s+${info.year})?(?:\\D|$)`
  );
  const enMonthPattern = new RegExp(
    `(?:\\b${escapeRegExp(info.enMonth)}\\s+0?${dNum}(?:,\\s*${info.year})?\\b|(?:^|\\D)0?${dNum}\\s+${escapeRegExp(info.enMonth)}(?:\\s+${info.year})?(?:\\D|$))`,
    "i"
  );

  return (
    isoPattern.test(normalized) ||
    dmyPattern.test(normalized) ||
    arMonthPattern.test(normalized) ||
    enMonthPattern.test(normalized)
  );
}

function replaceWeekdaysInLine(
  line: string,
  info: AppointmentDateInfo
): string {
  let updated = line.replace(
    AR_WEEKDAY_REGEX,
    (_match, prefix: string) => `${prefix}${info.arWeekday}`
  );
  updated = updated.replace(EN_WEEKDAY_REGEX, info.enWeekday);
  return updated;
}

function correctAppointmentWeekdaysInText(
  text: string,
  appointments: AppointmentDateInfo[]
): string {
  if (appointments.length === 0) return text;

  const lines = text.split("\n");
  const matchedPerLine = lines.map((line) =>
    appointments.filter((appt) => lineContainsAppointmentDate(line, appt))
  );

  const allSameWeekday = appointments.every(
    (appt) => appt.arWeekday === appointments[0].arWeekday
  );
  const uniqueWeekdayInfo = allSameWeekday ? appointments[0] : null;

  const correctedLines = lines.map((line, index) => {
    const matched = matchedPerLine[index];
    if (matched.length === 1) {
      return replaceWeekdaysInLine(line, matched[0]);
    }
    if (matched.length > 1) {
      return line;
    }

    const hasWeekday =
      new RegExp(AR_WEEKDAY_REGEX.source, "u").test(line) ||
      new RegExp(EN_WEEKDAY_REGEX.source, "i").test(line);
    if (!hasWeekday) return line;

    for (const offset of [1, -1, 2, -2, 3, -3]) {
      const neighbor = matchedPerLine[index + offset];
      if (neighbor && neighbor.length === 1) {
        return replaceWeekdaysInLine(line, neighbor[0]);
      }
    }

    if (uniqueWeekdayInfo) {
      return replaceWeekdaysInLine(line, uniqueWeekdayInfo);
    }

    return line;
  });

  return correctedLines.join("\n");
}

interface RawPropertyInput {
  id?: unknown;
  property_id?: unknown;
  title?: unknown;
  google_maps_url?: unknown;
  googleMapsUrl?: unknown;
  images?: unknown;
  image_url?: unknown;
  primary_image_url?: unknown;
  image_path?: unknown;
}

export interface ChatPropertyPayload {
  id?: string;
  title: string;
  googleMapsUrl: string | null;
  images: string[];
}

function sanitizeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

function sanitizeAssistantText(text: string): string {
  const cleaned = text
    // Remove Markdown image syntax: ![alt](url_or_path)
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    // Remove all Markdown links: [text](url)
    .replace(/\[[^\]]*\]\([^)]+\)/g, "")
    // Remove bare Supabase storage URLs
    .replace(/https?:\/\/[^\s)]+\/storage\/v1\/object\/[^\s)]+/gi, "")
    // Remove bare Google Maps URLs
    .replace(
      /https?:\/\/(?:www\.)?(?:maps\.google\.[^\s)]+|google\.com\/maps[^\s)]*|goo\.gl\/maps[^\s)]*|maps\.app\.goo\.gl[^\s)]*)/gi,
      ""
    )
    // Remove bare storage paths like properties/<uuid>/<file> or property-images/properties/...
    .replace(
      /(?:^|[\s(`"'])\/?(?:property-images\/)?properties\/[a-zA-Z0-9_-]+\/[^\s)`"']+/gm,
      ""
    );

  // Drop lines that became empty bullets or orphan image/location labels
  const filteredLines = cleaned.split("\n").filter((line) => {
    const trimmed = line.trim();
    if (/^[-*•]\s*$/.test(trimmed)) return false;
    if (
      /^[-*•]?\s*(?:الصورة(?:\s+الرئيسية)?|صور(?:ة)?(?:\s+العقار)?|رابط\s+الصورة|رابط\s+الموقع(?:\s+على\s+(?:Google\s+Maps|خرائط\s+جوجل))?|الموقع\s+على\s+(?:Google\s+Maps|خرائط\s+جوجل)|Google\s+Maps|Image|Photo|Location|Map)\s*:?\s*$/i.test(
        trimmed
      )
    ) {
      return false;
    }
    return true;
  });

  return filteredLines
    .join("\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractAppointmentRecords(parsed: unknown): Record<string, unknown>[] {
  const records = extractRecordsArray(parsed);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.appointments)) {
      for (const item of obj.appointments) {
        if (item && typeof item === "object" && !Array.isArray(item)) {
          records.push(item as Record<string, unknown>);
        }
      }
    }
    if (
      obj.appointment &&
      typeof obj.appointment === "object" &&
      !Array.isArray(obj.appointment)
    ) {
      records.push(obj.appointment as Record<string, unknown>);
    }
  }
  return records;
}

function extractAppointmentDates(
  payload: Record<string, unknown>
): AppointmentDateInfo[] {
  const byDateKey = new Map<string, AppointmentDateInfo>();

  const addCandidate = (scheduledAt: unknown) => {
    const info = buildAppointmentDateInfo(scheduledAt);
    if (info && !byDateKey.has(info.dateKey)) {
      byDateKey.set(info.dateKey, info);
    }
  };

  if (Array.isArray(payload.intermediateSteps)) {
    for (const step of payload.intermediateSteps) {
      if (!step || typeof step !== "object") continue;
      const stepObj = step as Record<string, unknown>;
      const action =
        stepObj.action && typeof stepObj.action === "object"
          ? (stepObj.action as Record<string, unknown>)
          : null;
      const toolName =
        typeof action?.tool === "string" ? action.tool.trim().toLowerCase() : "";

      if (!toolName.includes("appointment")) continue;

      const parsed = parseObservation(stepObj.observation);
      const records = extractAppointmentRecords(parsed);
      for (const rec of records) {
        addCandidate(rec.scheduled_at);
      }
    }
  }

  addCandidate(payload.scheduled_at);
  for (const rec of extractAppointmentRecords(payload)) {
    if ("scheduled_at" in rec) {
      addCandidate(rec.scheduled_at);
    }
  }

  return Array.from(byDateKey.values());
}

function sanitizeResponseTextFields(
  dataObj: Record<string, unknown>,
  appointments: AppointmentDateInfo[] = []
): Record<string, unknown> {
  const result = { ...dataObj };
  for (const key of ["output", "reply", "text", "response", "message"]) {
    if (typeof result[key] === "string") {
      const sanitized = sanitizeAssistantText(result[key] as string);
      result[key] = correctAppointmentWeekdaysInText(sanitized, appointments);
    }
  }
  return result;
}

interface RawImageRecord {
  image_url?: unknown;
  url?: unknown;
  path?: unknown;
  is_primary?: unknown;
  property_id?: unknown;
}

function parseObservation(observation: unknown): unknown {
  if (typeof observation === "string") {
    const trimmed = observation.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "string") {
        try {
          return JSON.parse(parsed);
        } catch {
          return null;
        }
      }
      return parsed;
    } catch {
      return null;
    }
  }

  if (observation && typeof observation === "object") {
    return observation;
  }

  return null;
}

function extractRecordsArray(parsed: unknown): Record<string, unknown>[] {
  if (!parsed) return [];
  if (Array.isArray(parsed)) {
    return parsed.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && !Array.isArray(item)
    );
  }
  if (typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    for (const key of ["data", "results", "properties", "images", "items", "rows"]) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === "object" && !Array.isArray(item)
        );
      }
    }
    return [obj];
  }
  return [];
}

function extractFromIntermediateSteps(
  steps: unknown
): { properties: RawPropertyInput[]; imagesByPropertyId: Map<string, string[]> } {
  const propertiesById = new Map<string, RawPropertyInput>();
  const rawPropertiesWithoutId: RawPropertyInput[] = [];
  const photoRecordsByPropertyId = new Map<
    string,
    Array<{ path: string; isPrimary: boolean }>
  >();

  if (!Array.isArray(steps)) {
    return { properties: [], imagesByPropertyId: new Map() };
  }

  for (const step of steps) {
    if (!step || typeof step !== "object") continue;
    const stepObj = step as Record<string, unknown>;
    const action =
      stepObj.action && typeof stepObj.action === "object"
        ? (stepObj.action as Record<string, unknown>)
        : null;
    const toolName =
      typeof action?.tool === "string" ? action.tool.trim().toLowerCase() : "";

    if (!toolName) continue;

    const parsed = parseObservation(stepObj.observation);
    const records = extractRecordsArray(parsed);
    if (records.length === 0) continue;

    if (toolName.includes("photo")) {
      for (const rec of records) {
        const imgRec = rec as RawImageRecord;
        const propId =
          typeof imgRec.property_id === "string" && imgRec.property_id.trim()
            ? imgRec.property_id.trim()
            : null;
        const rawUrl = imgRec.image_url ?? imgRec.path ?? imgRec.url;
        const imgPath =
          typeof rawUrl === "string" && rawUrl.trim() ? rawUrl.trim() : null;

        if (!propId || !imgPath) continue;

        const list = photoRecordsByPropertyId.get(propId) ?? [];
        list.push({
          path: imgPath,
          isPrimary: imgRec.is_primary === true,
        });
        photoRecordsByPropertyId.set(propId, list);
      }
    } else if (toolName.includes("search")) {
      for (const rec of records) {
        const propInput = rec as RawPropertyInput;
        const propId =
          typeof propInput.id === "string" && propInput.id.trim()
            ? propInput.id.trim()
            : typeof propInput.property_id === "string" &&
                propInput.property_id.trim()
              ? propInput.property_id.trim()
              : null;

        if (propId) {
          if (!propertiesById.has(propId)) {
            propertiesById.set(propId, propInput);
          }
        } else {
          rawPropertiesWithoutId.push(propInput);
        }
      }
    }
  }

  const imagesByPropertyId = new Map<string, string[]>();
  for (const [propId, imgs] of photoRecordsByPropertyId.entries()) {
    const sorted = [...imgs].sort(
      (a, b) => Number(b.isPrimary) - Number(a.isPrimary)
    );
    imagesByPropertyId.set(
      propId,
      Array.from(new Set(sorted.map((img) => img.path)))
    );

    if (!propertiesById.has(propId)) {
      propertiesById.set(propId, { id: propId });
    }
  }

  return {
    properties: [...propertiesById.values(), ...rawPropertiesWithoutId],
    imagesByPropertyId,
  };
}

function collectImageInputs(raw: RawPropertyInput): string[] {
  const candidates: Array<{ path: string; isPrimary: boolean }> = [];

  if (Array.isArray(raw.images)) {
    for (const item of raw.images) {
      if (typeof item === "string" && item.trim()) {
        candidates.push({ path: item.trim(), isPrimary: false });
      } else if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        const val = record.image_url ?? record.path ?? record.url;
        if (typeof val === "string" && val.trim()) {
          candidates.push({
            path: val.trim(),
            isPrimary: record.is_primary === true,
          });
        }
      }
    }
  }

  if (typeof raw.primary_image_url === "string" && raw.primary_image_url.trim()) {
    candidates.push({ path: raw.primary_image_url.trim(), isPrimary: true });
  }

  for (const single of [raw.image_url, raw.image_path]) {
    if (typeof single === "string" && single.trim()) {
      candidates.push({ path: single.trim(), isPrimary: false });
    }
  }

  candidates.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  return Array.from(new Set(candidates.map((c) => c.path)));
}

async function getSupabaseForChat() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const hasSupabaseUrl = Boolean(url);
  const hasServiceRoleKey = Boolean(serviceRoleKey);

  console.info("[chat] getSupabaseForChat env check", {
    hasSupabaseUrl,
    hasServiceRoleKey,
  });

  if (!hasServiceRoleKey) {
    console.warn(
      "[chat] SUPABASE_SERVICE_ROLE_KEY is missing; falling back to cookie-based Supabase client"
    );
  }

  if (url && serviceRoleKey) {
    return createSupabaseClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return createServerSupabaseClient();
}

async function enrichProperties(
  payload: Record<string, unknown>
): Promise<ChatPropertyPayload[]> {
  const rawList: RawPropertyInput[] = [];
  const stepData = extractFromIntermediateSteps(payload.intermediateSteps);

  for (const stepProp of stepData.properties) {
    rawList.push(stepProp);
  }

  if (Array.isArray(payload.properties)) {
    for (const item of payload.properties) {
      if (typeof item === "string" && item.trim()) {
        rawList.push({ id: item.trim() });
      } else if (item && typeof item === "object") {
        rawList.push(item as RawPropertyInput);
      }
    }
  }

  const extraIds = payload.property_ids ?? payload.propertyIds;
  if (Array.isArray(extraIds)) {
    const existingIds = new Set(
      rawList
        .map((r) => (typeof r.id === "string" ? r.id : typeof r.property_id === "string" ? r.property_id : null))
        .filter((v): v is string => Boolean(v))
    );
    for (const id of extraIds) {
      if (typeof id === "string" && id.trim() && !existingIds.has(id.trim())) {
        rawList.push({ id: id.trim() });
        existingIds.add(id.trim());
      }
    }
  }

  if (rawList.length === 0) {
    return [];
  }

  const normalized = rawList.map((raw) => {
    const id =
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : typeof raw.property_id === "string" && raw.property_id.trim()
          ? raw.property_id.trim()
          : undefined;
    const title =
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim()
        : undefined;
    const googleMapsUrl = sanitizeHttpUrl(
      raw.google_maps_url ?? raw.googleMapsUrl
    );
    const stepImgs = id ? stepData.imagesByPropertyId.get(id) ?? [] : [];
    const inlineImgs = collectImageInputs(raw);
    const imageInputs = Array.from(new Set([...stepImgs, ...inlineImgs]));
    return { id, title, googleMapsUrl, imageInputs };
  });

  const idsNeedingPropertyMeta = Array.from(
    new Set(
      normalized
        .filter((item) => item.id && (!item.title || !item.googleMapsUrl))
        .map((item) => item.id as string)
    )
  );

  const idsNeedingImages = Array.from(
    new Set(
      normalized
        .filter((item) => item.id && item.imageInputs.length === 0)
        .map((item) => item.id as string)
    )
  );

  const needsSupabase =
    idsNeedingPropertyMeta.length > 0 ||
    idsNeedingImages.length > 0 ||
    normalized.some((item) =>
      item.imageInputs.some((img) => Boolean(extractStorageObjectPath(img)))
    );

  const propertyMetaById = new Map<
    string,
    { title: string; google_maps_url: string | null }
  >();
  const imagesByPropertyId = new Map<string, string[]>();
  const signedUrlByPath = new Map<string, string>();

  if (needsSupabase) {
    const supabase = await getSupabaseForChat();

    const [propsResult, imgsResult] = await Promise.all([
      idsNeedingPropertyMeta.length > 0
        ? supabase
            .from("properties")
            .select("id, title, google_maps_url")
            .in("id", idsNeedingPropertyMeta)
        : Promise.resolve({ data: null }),
      idsNeedingImages.length > 0
        ? supabase
            .from("property_images")
            .select("id, property_id, image_url, is_primary, created_at")
            .in("property_id", idsNeedingImages)
            .order("is_primary", { ascending: false })
            .order("created_at", { ascending: true })
        : Promise.resolve({ data: null }),
    ]);

    if (Array.isArray(propsResult.data)) {
      for (const row of propsResult.data) {
        if (row && typeof row.id === "string") {
          propertyMetaById.set(row.id, {
            title: typeof row.title === "string" ? row.title : "عقار",
            google_maps_url:
              typeof row.google_maps_url === "string"
                ? row.google_maps_url
                : null,
          });
        }
      }
    }

    if (Array.isArray(imgsResult.data)) {
      for (const row of imgsResult.data as PropertyImageRow[]) {
        const list = imagesByPropertyId.get(row.property_id) ?? [];
        if (row.image_url) {
          list.push(row.image_url);
        }
        imagesByPropertyId.set(row.property_id, list);
      }
    }

    const storagePaths: string[] = [];
    for (const item of normalized) {
      const rawImgs =
        item.imageInputs.length > 0
          ? item.imageInputs
          : item.id
            ? imagesByPropertyId.get(item.id) ?? []
            : [];

      for (const img of rawImgs) {
        const path = extractStorageObjectPath(img);
        if (path) {
          storagePaths.push(path);
        }
      }
    }

    if (storagePaths.length > 0) {
      const uniquePaths = Array.from(new Set(storagePaths));
      console.info(
        "[chat] createSignedUrls uniquePaths",
        uniquePaths.map((path, index) => ({
          index,
          path,
          startsWithHttp:
            path.startsWith("http://") || path.startsWith("https://"),
          hasWhitespace: /\s/.test(path),
          hasQueryOrHash: path.includes("?") || path.includes("#"),
          startsWithBucketPrefix:
            path === PROPERTY_IMAGES_BUCKET ||
            path.startsWith(`${PROPERTY_IMAGES_BUCKET}/`),
        }))
      );
      const { data: signedEntries, error: signedError } = await supabase.storage
        .from(PROPERTY_IMAGES_BUCKET)
        .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

      if (signedError) {
        console.error("[chat] createSignedUrls error:", signedError.message);
      }

      let succeededCount = 0;
      let failedCount = 0;

      if (signedEntries) {
        for (const entry of signedEntries) {
          if (entry.error) {
            failedCount += 1;
            console.error("[chat] createSignedUrls entry error", {
              path: entry.path ?? null,
              error: entry.error,
            });
          } else if (entry.path && entry.signedUrl) {
            signedUrlByPath.set(entry.path, entry.signedUrl);
            succeededCount += 1;
          } else {
            failedCount += 1;
          }
        }
      } else if (!signedError) {
        failedCount = uniquePaths.length;
      }

      console.info("[chat] createSignedUrls summary", {
        requestedCount: uniquePaths.length,
        succeededCount,
        failedCount,
      });
    }
  }

  return normalized.map((item) => {
    const dbMeta = item.id ? propertyMetaById.get(item.id) : undefined;
    const rawImgs =
      item.imageInputs.length > 0
        ? item.imageInputs
        : item.id
          ? imagesByPropertyId.get(item.id) ?? []
          : [];

    const resolvedImages: string[] = [];
    for (const img of rawImgs) {
      const storagePath = extractStorageObjectPath(img);
      if (storagePath) {
        const signed = signedUrlByPath.get(storagePath);
        if (signed) {
          resolvedImages.push(signed);
        }
      } else {
        const safeUrl = sanitizeHttpUrl(img);
        if (safeUrl) {
          resolvedImages.push(safeUrl);
        }
      }
    }

    return {
      ...(item.id ? { id: item.id } : {}),
      title: item.title ?? dbMeta?.title ?? "عقار مقترح",
      googleMapsUrl:
        item.googleMapsUrl ?? sanitizeHttpUrl(dbMeta?.google_maps_url),
      images: resolvedImages,
    };
  });
}

export async function POST(request: NextRequest) {
  try {
    const { message, sessionId } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const webhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!webhookUrl) {
      return NextResponse.json(
        { error: "Webhook URL is not configured" },
        { status: 500 }
      );
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        sessionId,
      }),
      cache: "no-store",
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error("n8n Error:", response.status, responseText);
      return NextResponse.json(
        { error: "AI Agent request failed" },
        { status: 502 }
      );
    }

    try {
      const parsed = JSON.parse(responseText);
      const dataObj =
        Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === "object"
          ? (parsed[0] as Record<string, unknown>)
          : parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null;

      if (!dataObj) {
        return NextResponse.json(parsed);
      }

      const properties = await enrichProperties(dataObj);
      const appointments = extractAppointmentDates(dataObj);
      const sanitizedObj = sanitizeResponseTextFields(dataObj, appointments);
      if (properties.length > 0) {
        return NextResponse.json({
          ...sanitizedObj,
          properties,
        });
      }

      return NextResponse.json(sanitizedObj);
    } catch {
      return NextResponse.json({ reply: sanitizeAssistantText(responseText) });
    }
  } catch (error) {
    console.error("Chat API Error:", error);

    return NextResponse.json(
      { error: "Failed to communicate with AI Agent" },
      { status: 500 }
    );
  }
}
