import {
  CATEGORIES,
  defaultContent,
  LOCATION_IDS,
  slugify,
  toContent,
  type AddonRecord,
  type ContentRecord,
  type GalleryItem,
  youTubeId,
  type Settings,
  type SuiteRecord,
} from "../content";
import { db } from "./db";
import { ContentDoc } from "./models";

type Section = keyof ContentRecord;

/** The stored content merged over the defaults, straight from the database (not cached). */
export async function loadContentRecord(): Promise<ContentRecord> {
  const base = defaultContent();
  await db();
  const doc = await ContentDoc.findById("site").lean();
  if (!doc) return base;
  return {
    suites: Array.isArray(doc.suites) ? doc.suites.map(dropNulls) : base.suites,
    addons: Array.isArray(doc.addons) ? doc.addons.map(dropNulls) : base.addons,
    gallery: Array.isArray(doc.gallery) ? doc.gallery.map(dropNulls) : base.gallery,
    settings: doc.settings && typeof doc.settings === "object" ? withAllLocations({ ...base.settings, ...doc.settings }, base.settings) : base.settings,
  };
}

/**
 * Saved settings list the locations that existed when they were saved. Keep every built-in
 * location (a new one like 6th Stage appears at once), with any saved details on top.
 */
function withAllLocations(settings: ContentRecord["settings"], base: ContentRecord["settings"]): ContentRecord["settings"] {
  const saved = Array.isArray(settings.locations) ? settings.locations : [];
  return { ...settings, locations: base.locations.map((loc) => ({ ...loc, ...(saved.find((l) => l?.id === loc.id) ?? {}) })) };
}

/**
 * Website content (GET /api/content). If the database can't be reached, the built-in content is
 * sent instead, so the website still shows something.
 */
export async function getContent() {
  try {
    return toContent(await loadContentRecord());
  } catch (err) {
    console.error("[content] using built-in content:", err);
    return toContent(defaultContent());
  }
}

/** Optional fields that are empty come back from MongoDB as null; treat them as not set. */
function dropNulls<T>(item: T): T {
  if (!item || typeof item !== "object") return item;
  return Object.fromEntries(Object.entries(item).filter(([, v]) => v !== null && v !== undefined)) as T;
}

/** Save one section; the website picks it up the next time it asks GET /api/content. */
export async function saveSection<K extends Section>(section: K, value: ContentRecord[K]) {
  await db();
  // JSON round-trip leaves out empty optional fields instead of storing them as null
  const clean = JSON.parse(JSON.stringify(value));
  await ContentDoc.updateOne({ _id: "site" }, { $set: { [section]: clean } }, { upsert: true });
}

// ── Validation: everything coming from the admin is checked and trimmed before it is stored ──

export class InvalidContent extends Error {}
const fail = (msg: string): never => {
  throw new InvalidContent(msg);
};

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const required = (v: unknown, label: string, max = 300) => text(v, max) || fail(`${label} can't be empty.`);
const num = (v: unknown, label: string, min = 0, max = 10_000_000) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) fail(`${label} must be a number between ${min} and ${max.toLocaleString("en-IN")}.`);
  return Math.round(n);
};
const list = (v: unknown, label: string, maxItems = 200): unknown[] => (Array.isArray(v) ? v.slice(0, maxItems) : fail(`${label} must be a list.`));
const strings = (v: unknown, max = 300) => (Array.isArray(v) ? v.map((x) => text(x, max)).filter(Boolean).slice(0, 50) : []);
/** Image paths are site files (/images/…) or uploads (/api/media/…), or full https links. */
const imagePath = (v: unknown) => {
  const s = text(v, 500);
  return s && (/^\/(images|api\/media)\/[\w./-]+$/.test(s) || /^https:\/\/[^\s"'<>]+$/.test(s)) ? s : "";
};
const url = (v: unknown, label: string) => {
  const s = text(v, 1000);
  if (s && !/^https?:\/\/[^\s"'<>]+$/.test(s)) fail(`${label} must start with https://`);
  return s;
};

export function cleanSuites(v: unknown): SuiteRecord[] {
  const seen = new Set<string>();
  const out = list(v, "Suites", 60).map((raw, i) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const name = required(r.name, `Suite ${i + 1} name`, 80);
    const slug = slugify(text(r.slug, 60) || name) || fail(`Suite "${name}" needs a web address.`);
    if (seen.has(slug)) fail(`Two suites use the web address "${slug}".`);
    seen.add(slug);
    const location = LOCATION_IDS.includes(r.location as never) ? (r.location as SuiteRecord["location"]) : fail(`Choose a location for ${name}.`);
    const image = imagePath(r.image);
    return {
      slug,
      name,
      theme: text(r.theme, 80),
      location,
      price: num(r.price, `${name} price`, 0),
      gst: num(r.gst, `${name} GST`, 0, 28),
      size: text(r.size, 40) || undefined,
      guests: num(r.guests, `${name} guests`, 1, 30),
      // Optional: guests the price covers, and the charge per extra guest per night
      includedGuests: r.includedGuests === undefined || r.includedGuests === null || r.includedGuests === "" ? undefined : num(r.includedGuests, `${name} guests included in the price`, 1, 30),
      extraGuestFee: r.extraGuestFee === undefined || r.extraGuestFee === null || r.extraGuestFee === "" ? undefined : num(r.extraGuestFee, `${name} extra guest fee`, 0, 1_000_000) || undefined,
      offer: cleanOffer(r.offer, name),
      units: r.units === undefined || r.units === null || r.units === "" ? undefined : num(r.units, `${name} number of rooms`, 1, 100),
      short: text(r.short, 200),
      description: text(r.description, 2000),
      features: strings(r.features, 80),
      amenities: strings(r.amenities, 80).length ? strings(r.amenities, 80) : undefined,
      image: image || undefined,
      gallery: Array.isArray(r.gallery) ? r.gallery.map(imagePath).filter(Boolean).slice(0, 30) : [],
      tone: text(r.tone, 80) || "from-[#c99a5b] to-[#6b4a2b]",
      hidden: r.hidden === true || undefined,
    };
  });
  if (!out.some((s) => !s.hidden)) fail("Keep at least one suite visible on the website.");
  return out;
}

function cleanOffer(v: unknown, name: string): SuiteRecord["offer"] {
  const o = (v ?? {}) as Record<string, unknown>;
  if (o.value === undefined || o.value === null || o.value === "" || Number(o.value) === 0) return undefined;
  const type = o.type === "fixed" ? "fixed" : "percent";
  const value = num(o.value, `${name} offer`, 0, type === "percent" ? 90 : 1_000_000);
  const until = text(o.until, 10);
  if (until && !/^\d{4}-\d{2}-\d{2}$/.test(until)) fail(`${name} offer end date is not a date.`);
  return { type, value, label: text(o.label, 40) || undefined, until: until || undefined };
}

export function cleanAddons(v: unknown): AddonRecord[] {
  const seen = new Set<string>();
  return list(v, "Add-ons", 40).map((raw, i) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const name = required(r.name, `Add-on ${i + 1} name`, 80);
    const slug = slugify(text(r.slug, 60) || name) || fail(`Add-on "${name}" needs a short name.`);
    if (seen.has(slug)) fail(`Two add-ons use the name "${slug}".`);
    seen.add(slug);
    return {
      slug,
      name,
      description: text(r.description, 400),
      price: num(r.price, `${name} price`, 0),
      gst: num(r.gst, `${name} GST`, 0, 28),
      image: imagePath(r.image) || undefined,
      tone: text(r.tone, 80) || "from-[#d9b36c] to-[#5b3d1c]",
      occasion: text(r.occasion, 40) || undefined,
      // Where it's offered; none ticked = the old default (JP Nagar and 6th Stage)
      locations: Array.isArray(r.locations) && r.locations.some((l) => LOCATION_IDS.includes(l as never))
        ? [...new Set(r.locations.filter((l): l is SuiteRecord["location"] => LOCATION_IDS.includes(l as never)))]
        : undefined,
      hidden: r.hidden === true || undefined,
    };
  });
}

export function cleanGallery(v: unknown): GalleryItem[] {
  return list(v, "Gallery", 300)
    .map((raw) => {
      const r = (raw ?? {}) as Record<string, unknown>;
      // A video is a YouTube link; without a cover photo it uses YouTube's own picture
      const id = youTubeId(text(r.video, 300));
      const image = imagePath(r.image) || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "");
      if (!image) return null;
      return {
        label: text(r.label, 120) || (id ? "Video" : "Photo"),
        category: CATEGORIES.includes(r.category as never) ? (r.category as GalleryItem["category"]) : "Suites",
        image,
        tall: r.tall === true || undefined,
        video: id ? `https://www.youtube.com/watch?v=${id}` : undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

export function cleanSettings(v: unknown): Settings {
  const r = (v ?? {}) as Record<string, unknown>;
  const base = defaultContent().settings;
  const whatsapp = text(r.whatsapp, 20).replace(/\D/g, "");
  if (whatsapp.length < 10) fail("WhatsApp number needs the country code and number, digits only (e.g. 919739880045).");
  const email = required(r.email, "Email", 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Please enter a valid email address.");
  const locIn = Array.isArray(r.locations) ? (r.locations as Record<string, unknown>[]) : [];
  return {
    phone: required(r.phone, "Phone", 30),
    whatsapp,
    email,
    instagramHandle: text(r.instagramHandle, 60),
    instagramUrl: url(r.instagramUrl, "Instagram link"),
    checkIn: required(r.checkIn, "Check-in time", 40),
    checkOut: required(r.checkOut, "Check-out time", 40),
    arrivals: text(r.arrivals, 120),
    // The locations are fixed (suites point at them); only their details can change.
    locations: base.locations.map((loc) => {
      const l = locIn.find((x) => x?.id === loc.id) ?? {};
      return {
        ...loc,
        name: text(l.name, 80) || loc.name,
        short: text(l.short, 40) || loc.short,
        address: text(l.address, 300) || loc.address,
        mapsUrl: url(l.mapsUrl, `${loc.name} map link`) || loc.mapsUrl,
        embedUrl: url(l.embedUrl, `${loc.name} map embed link`) || loc.embedUrl,
      };
    }),
    policies: list(r.policies ?? [], "Policies", 20)
      .map((p) => ({ label: text((p as Policy)?.label, 60), value: text((p as Policy)?.value, 200) }))
      .filter((p) => p.label && p.value),
    houseRules: strings(r.houseRules, 500),
    cancellation: list(r.cancellation ?? [], "Cancellation policy", 20)
      .map((p) => ({ title: text((p as Section2)?.title, 100), text: text((p as Section2)?.text, 1000) }))
      .filter((p) => p.title && p.text),
    invoice: cleanInvoice(r.invoice),
    occasions: strings(r.occasions, 40).slice(0, 20),
    onlinePayment: r.onlinePayment === false ? false : undefined,
  };
}
function cleanInvoice(v: unknown): Settings["invoice"] {
  const r = (v ?? {}) as Record<string, unknown>;
  const gstin = text(r.gstin, 20).toUpperCase();
  if (gstin && !/^[0-9A-Z]{15}$/.test(gstin)) fail("GSTIN has 15 letters and digits.");
  const prefix = text(r.prefix, 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const type = r.convenienceFeeType === "percent" ? "percent" : "fixed";
  const fee = r.convenienceFee === undefined || r.convenienceFee === null || r.convenienceFee === "" ? 0 : num(r.convenienceFee, "Convenience fee", 0, type === "percent" ? 20 : 100_000);
  return {
    businessName: text(r.businessName, 100) || undefined,
    gstin: gstin || undefined,
    prefix: prefix || undefined,
    note: text(r.note, 300) || undefined,
    convenienceFee: fee || undefined,
    convenienceFeeType: type,
  };
}
type Policy = { label?: unknown; value?: unknown };
type Section2 = { title?: unknown; text?: unknown };
