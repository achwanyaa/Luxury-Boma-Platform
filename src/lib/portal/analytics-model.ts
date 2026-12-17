// Pure rules for the portal's own visit counting: what a tracking call may
// contain, where a visitor came from, the kind of device, and the console's
// summaries. No database access, so it is unit-tested. Nothing here reads or
// keeps anything that identifies a person.

export const TRACK_KINDS = ["view", "whatsapp", "call", "email", "viewing_request", "map_open", "tour_open", "video_play"] as const;
export type TrackKind = (typeof TRACK_KINDS)[number];

/** Taps that mean someone tried to get in touch. */
export const CONTACT_KINDS: TrackKind[] = ["whatsapp", "call", "email", "viewing_request"];

export const SOURCES = ["whatsapp", "google", "facebook", "instagram", "tiktok", "linkedin", "x", "youtube", "email", "other_site", "direct"] as const;
export type Source = (typeof SOURCES)[number];

export const SOURCE_LABEL: Record<Source, string> = {
  whatsapp: "WhatsApp",
  google: "Google",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
  x: "X (Twitter)",
  youtube: "YouTube",
  email: "Email",
  other_site: "Other websites",
  direct: "Typed in or shared link",
};

export const KIND_LABEL: Record<TrackKind, string> = {
  view: "Page views",
  whatsapp: "WhatsApp taps",
  call: "Call taps",
  email: "Email taps",
  viewing_request: "Viewing requests",
  map_open: "Map opened",
  tour_open: "3D tour opened",
  video_play: "Video played",
};

export type Device = "phone" | "tablet" | "desktop";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Crawlers and link previews (WhatsApp's own preview fetch included) are not visitors. */
export function isBot(userAgent: string): boolean {
  return /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse|pingdom|monitor|curl|wget|python|node-fetch|go-http/i.test(userAgent);
}

export function deviceFrom(userAgent: string): Device {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(userAgent)) return "tablet";
  if (/mobi|iphone|ipod|android|opera mini|iemobile/i.test(userAgent)) return "phone";
  return "desktop";
}

/** Where a visit came from, by the referring site's host or a utm_source tag. */
export function sourceFrom(referrerHost: string | null, utmSource: string | null, ownHost: string): Source {
  const tag = (utmSource ?? "").toLowerCase();
  const host = (referrerHost ?? "").toLowerCase().replace(/^www\./, "");
  const both = `${tag} ${host}`;
  if (/whatsapp|wa\.me/.test(both)) return "whatsapp";
  if (/(^|[ .])google\.|^google$|googleads/.test(both)) return "google";
  if (/facebook|fb\.|^fb$|messenger/.test(both)) return "facebook";
  if (/instagram|^ig$/.test(both)) return "instagram";
  if (/tiktok/.test(both)) return "tiktok";
  if (/linkedin|lnkd\.in/.test(both)) return "linkedin";
  if (/(^|[ .])(x|twitter|t)\.co(m)?$|twitter/.test(both) || tag === "x") return "x";
  if (/youtube|youtu\.be/.test(both)) return "youtube";
  if (/mail|outlook|newsletter/.test(both)) return "email";
  if (host && host !== ownHost.toLowerCase().replace(/^www\./, "")) return "other_site";
  return "direct";
}

export type TrackPayload = {
  kind: TrackKind;
  path: string;
  referrerHost: string | null;
  utmSource: string | null;
  visitKey: string | null;
  viewKey: string | null;
  seconds: number | null;
};

/** A tracking call from the browser, checked field by field. Null when it doesn't make sense. */
export function readPayload(body: unknown): TrackPayload | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const kind = b.k;
  if (typeof kind !== "string") return null;
  const isLeave = kind === "leave";
  if (!isLeave && !(TRACK_KINDS as readonly string[]).includes(kind as string)) return null;
  const path = typeof b.p === "string" ? b.p.split(/[?#]/)[0].slice(0, 200) : "";
  if (!path.startsWith("/") || /[\s<>"']/.test(path)) return null;
  const host = typeof b.r === "string" && /^[a-z0-9.-]{1,120}$/i.test(b.r) ? b.r.toLowerCase() : null;
  const utm = typeof b.u === "string" && /^[\w.-]{1,40}$/.test(b.u) ? b.u : null;
  const visitKey = typeof b.v === "string" && UUID.test(b.v) ? b.v : null;
  const viewKey = typeof b.w === "string" && UUID.test(b.w) ? b.w : null;
  const seconds = typeof b.s === "number" && Number.isFinite(b.s) ? Math.min(7200, Math.max(0, Math.round(b.s))) : null;
  if (isLeave) return viewKey && seconds !== null ? { kind: "view", path, referrerHost: null, utmSource: null, visitKey, viewKey, seconds } : null;
  return { kind: kind as TrackKind, path, referrerHost: host, utmSource: utm, visitKey, viewKey, seconds: null };
}

/** The listing a path is about: /properties/<slug> or /properties/<slug>/fit. */
export function slugFromPath(path: string): string | null {
  const match = /^\/properties\/([a-z0-9-]{1,80})(?:\/fit)?\/?$/.exec(path);
  return match ? match[1] : null;
}

// ---------------------------------------------------------------------------
// Console summaries
// ---------------------------------------------------------------------------

export type ViewRow = {
  kind: string;
  path: string;
  source: string;
  country: string | null;
  device: string;
  visit_key: string | null;
  seconds: number | null;
  property_id: string | null;
  created_at: string;
};

export type Count = { key: string; count: number };

const rank = (map: Map<string, number>): Count[] =>
  [...map.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export type ListingStats = { propertyId: string; views: number; contacts: number; whatsapp: number; calls: number; medianSeconds: number | null };

export type Summary = {
  visits: number;
  pageViews: number;
  contacts: number;
  /** Share of visits with at least one contact tap, 0 to 1. */
  contactRate: number;
  medianSeconds: number | null;
  byDay: Count[];
  sources: Count[];
  countries: Count[];
  devices: Count[];
  pages: Count[];
  actions: Count[];
  listings: ListingStats[];
};

/** `days` are the ISO dates (Nairobi time) to show, oldest first, so empty days appear as 0. */
export function summarise(rows: ViewRow[], days: string[]): Summary {
  const views = rows.filter((r) => r.kind === "view");
  const contacts = rows.filter((r) => (CONTACT_KINDS as string[]).includes(r.kind));
  const visitKeys = new Set(views.map((r) => r.visit_key ?? `solo-${r.created_at}-${r.path}`));
  const contactVisits = new Set(contacts.map((r) => r.visit_key).filter(Boolean));

  const count = (list: ViewRow[], key: (r: ViewRow) => string | null) => {
    const map = new Map<string, number>();
    for (const r of list) {
      const k = key(r);
      if (k) map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  };

  const dayOf = (iso: string) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  const perDay = count(views, (r) => dayOf(r.created_at));

  // The first page of each visit says where the visit came from.
  const firstOfVisit = new Map<string, ViewRow>();
  for (const r of views.toSorted((a, b) => a.created_at.localeCompare(b.created_at))) {
    const key = r.visit_key ?? `solo-${r.created_at}-${r.path}`;
    if (!firstOfVisit.has(key)) firstOfVisit.set(key, r);
  }
  const entries = [...firstOfVisit.values()];

  const listingIds = new Set(rows.map((r) => r.property_id).filter((id): id is string => !!id));
  const listings: ListingStats[] = [...listingIds]
    .map((id) => {
      const own = rows.filter((r) => r.property_id === id);
      const ownViews = own.filter((r) => r.kind === "view");
      return {
        propertyId: id,
        views: ownViews.length,
        contacts: own.filter((r) => (CONTACT_KINDS as string[]).includes(r.kind)).length,
        whatsapp: own.filter((r) => r.kind === "whatsapp").length,
        calls: own.filter((r) => r.kind === "call").length,
        medianSeconds: median(ownViews.map((r) => r.seconds).filter((s): s is number => s !== null)),
      };
    })
    .sort((a, b) => b.views - a.views || b.contacts - a.contacts);

  return {
    visits: visitKeys.size,
    pageViews: views.length,
    contacts: contacts.length,
    contactRate: visitKeys.size ? contactVisits.size / visitKeys.size : 0,
    medianSeconds: median(views.map((r) => r.seconds).filter((s): s is number => s !== null)),
    byDay: days.map((d) => ({ key: d, count: perDay.get(d) ?? 0 })),
    sources: rank(count(entries, (r) => r.source)),
    countries: rank(count(entries, (r) => r.country ?? "Unknown")),
    devices: rank(count(entries, (r) => r.device)),
    pages: rank(count(views, (r) => r.path)).slice(0, 12),
    actions: rank(count(rows.filter((r) => r.kind !== "view"), (r) => r.kind)),
    listings,
  };
}

/** "2 min 05 s", "45 s". */
export function durationText(seconds: number | null): string {
  if (seconds === null) return "—";
  if (seconds < 60) return `${seconds} s`;
  return `${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")} s`;
}
