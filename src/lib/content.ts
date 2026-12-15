// ─────────────────────────────────────────────────────────────
// Website content that the admin panel can edit: suites, add-ons,
// gallery, contact details and policies.
//
// The values in lib/site.ts are the starting point. Whatever the
// admin saves is stored in MongoDB and replaces that section.
// This file has no server code, so pages and the browser can both use it.
// ─────────────────────────────────────────────────────────────

import {
  addons as defaultAddons,
  gallery as defaultGallery,
  locations as defaultLocations,
  OCCASIONS,
  policies as defaultPolicies,
  site as defaultSite,
  suites as defaultSuites,
  type Addon,
  type GalleryCategory,
  type Location,
  type LocationId,
  type Suite,
} from "./site";
import type { FeeSettings } from "./pricing";

export type { Addon, GalleryCategory, Location, LocationId, Suite };

/** A gallery photo; `video` (a YouTube link) makes it a video, with `image` as its cover. */
export type GalleryItem = { label: string; category: GalleryCategory; image: string; tall?: boolean; video?: string };

/** The 11-character id in a YouTube link (watch, youtu.be, shorts or embed), or "" if it isn't one. */
export function youTubeId(link: string) {
  const m = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})(?:[?&#/].*)?$/.exec(link.trim());
  return m ? m[1] : "";
}
export type Policy = { label: string; value: string };
export type PolicySection = { title: string; text: string };

/** A suite as stored: `hidden` suites stay in the admin (and keep their bookings) but are not shown on the website. */
export type SuiteRecord = Suite & { hidden?: boolean };
export type AddonRecord = Addon & { hidden?: boolean };

/** Contact details and policies, edited together on one admin page. */
export type Settings = {
  phone: string;
  whatsapp: string; // digits only, with country code
  email: string;
  instagramHandle: string;
  instagramUrl: string;
  checkIn: string;
  checkOut: string;
  arrivals: string;
  locations: Location[];
  policies: Policy[];
  houseRules: string[];
  cancellation: PolicySection[];
  invoice?: InvoiceSettings;
  occasions?: string[]; // the occasion list in the booking forms (Settings); OCCASIONS when empty
  onlinePayment?: boolean; // false: website bookings are taken as requests, no Razorpay
};

/** Admin → Settings → Invoices & pricing. */
export type InvoiceSettings = {
  businessName?: string;
  gstin?: string;
  prefix?: string; // invoice numbers look like PREFIX-2026-0001
  note?: string; // thank-you note at the foot of the invoice
  convenienceFee?: number;
  convenienceFeeType?: "fixed" | "percent";
};

/** Everything the admin can edit, as stored. */
export type ContentRecord = {
  suites: SuiteRecord[];
  addons: AddonRecord[];
  gallery: GalleryItem[];
  settings: Settings;
};

export const CATEGORIES: GalleryCategory[] = ["Suites", "Spaces", "Romantic Setups"];
export const LOCATION_IDS: LocationId[] = ["6th-stage", "5th-stage", "jp-nagar"]; // the order shown everywhere

// TODO (from the original site): review these with the Bee Haus team
const defaultHouseRules = [
  `Check-in is from ${defaultSite.checkIn} and check-out is until ${defaultSite.checkOut}. Early check-in or late check-out depends on availability.`,
  "A valid government photo ID is required for every guest at check-in.",
  "Only guests named in the booking may stay in the suite. Visitors are not permitted.",
  "Smoking is not allowed indoors. A fine of ₹2,000 applies.",
  "Pets are not permitted.",
  "Please keep music and noise at a level that respects neighbours, especially after 10:00 PM.",
  "Please use the jacuzzi and plunge pool responsibly. Do not use glassware in or around the water.",
  "Any damage to the property, furnishings or decor will be charged at actual cost.",
  "Outside decorations, confetti, candles with open flame and party poppers are not allowed without prior approval.",
];

const defaultCancellation: PolicySection[] = [
  { title: "Free cancellation", text: "Cancel up to 7 days before your check-in date for a full refund of the amount paid." },
  {
    title: "Within 7 days of check-in",
    text: "Cancellations made within 7 days of check-in are not eligible for a refund. We're happy to help you move your dates, subject to availability.",
  },
  {
    title: "No-shows",
    text: "If you don't arrive on the check-in date without informing us, the booking is treated as a no-show and is non-refundable.",
  },
  { title: "How refunds work", text: "Approved refunds are processed to the original payment method within 7–10 working days." },
];

/** The content as it was before anything was edited in the admin panel. */
export function defaultContent(): ContentRecord {
  return structuredClone({
    suites: defaultSuites,
    addons: defaultAddons.map((a) => ({ ...a, hidden: true })), // celebration decor is not offered
    gallery: defaultGallery,
    settings: {
      phone: defaultSite.phone,
      whatsapp: defaultSite.whatsapp,
      email: defaultSite.email,
      instagramHandle: defaultSite.instagram.handle,
      instagramUrl: defaultSite.instagram.url,
      checkIn: defaultSite.checkIn,
      checkOut: defaultSite.checkOut,
      arrivals: defaultSite.arrivals,
      locations: defaultLocations,
      policies: defaultPolicies,
      houseRules: defaultHouseRules,
      cancellation: defaultCancellation,
    },
  });
}

/** "+91 97398 80045" → "tel:+919739880045" */
export const telHref = (phone: string) => "tel:" + phone.replace(/[^\d+]/g, "");

/**
 * What pages and components read. `suites` and `addons` are only the ones shown on the
 * website; `allSuites` / `allAddons` include hidden ones (for the admin and old bookings).
 */
export function toContent(record: ContentRecord) {
  const s = record.settings;
  const site = {
    ...defaultSite,
    phone: s.phone,
    phoneHref: telHref(s.phone),
    whatsapp: s.whatsapp,
    email: s.email,
    instagram: { handle: s.instagramHandle, url: s.instagramUrl },
    checkIn: s.checkIn,
    checkOut: s.checkOut,
    arrivals: s.arrivals,
  };
  // Only locations with at least one room on the website (a new location stays out of the
  // menus until its rooms are moved to it)
  const shown = s.locations.filter((l) => record.suites.some((x) => x.location === l.id && !x.hidden));
  return {
    site,
    locations: shown.length ? shown : s.locations,
    suites: record.suites.filter((x) => !x.hidden),
    allSuites: record.suites,
    addons: record.addons.filter((x) => !x.hidden),
    allAddons: record.addons,
    gallery: record.gallery,
    policies: s.policies,
    houseRules: s.houseRules,
    cancellation: s.cancellation,
    occasions: s.occasions?.length ? s.occasions : OCCASIONS,
    onlinePayment: s.onlinePayment !== false,
    // Convenience fee on website bookings, and the details printed on invoices
    fees: { convenienceFee: s.invoice?.convenienceFee ?? 0, convenienceFeeType: s.invoice?.convenienceFeeType ?? "fixed" } as FeeSettings,
    invoice: s.invoice ?? {},
  };
}

export type Content = ReturnType<typeof toContent>;

/** Look-ups that work on any copy of the content. */
export const findSuite = (c: Content, slug: string) => c.allSuites.find((s) => s.slug === slug);
export const findLocation = (c: Content, id: LocationId) => c.locations.find((l) => l.id === id) ?? c.locations[0];

/** "Tulum Suite!" → "tulum-suite" */
export const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
