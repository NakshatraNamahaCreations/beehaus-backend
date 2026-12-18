import { randomBytes } from "node:crypto";
import { attachIdDocs, freeIdDocs, idKind } from "./idproof";
import { addDays, isISODate, nightsBetween, todayIST } from "../dates";
import { bill, convenienceFeeFor, quote } from "../pricing";
import { toContent } from "../content";
import { addonOffered, extraGuestCharge, offerDiscount } from "../site";
import { isFree } from "./availability";
import { loadContentRecord } from "./content";
import { BOOKING_SOURCES, BOOKING_STATUSES, Booking, HOLDING, PAYMENT_MODES, type BookingStatus } from "./models";
import { nightlyPrices } from "./prices";

/** Longest stay one booking can be: about 6 months, so 2 to 3 month stays go through. */
export const MAX_NIGHTS = 180;

/** Short, readable booking reference like BH-7K3QX (no easily-confused characters). */
function newRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(5);
  return "BH-" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export type BookingInput = {
  idDocs?: unknown; // the guest's ID uploads (ids from /api/id-documents)
  idKind?: unknown; // which ID it is: aadhaar | pan | voter | driving | passport
  suite?: unknown;
  checkIn?: unknown;
  checkOut?: unknown;
  guests?: unknown;
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  addons?: unknown;
  notes?: unknown;
  occasion?: unknown;
  // Admin only
  rate?: unknown;
  taxRate?: unknown;
  discount?: unknown;
  convenienceFee?: unknown;
  amountPaid?: unknown;
  paymentMode?: unknown;
  status?: unknown;
  source?: unknown;
  adminNotes?: unknown;
};

type PaymentMode = (typeof PAYMENT_MODES)[number];
type BookingSource = (typeof BOOKING_SOURCES)[number];

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** A money / percent field: empty → undefined, else a number from 0 to max (NaN if not valid). */
function amount(v: unknown, max = 10_000_000) {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : NaN;
}

/** When each status was reached, for the booking's timeline. */
const STAMP: Partial<Record<BookingStatus, "confirmedAt" | "checkedInAt" | "checkedOutAt" | "cancelledAt">> = {
  confirmed: "confirmedAt",
  checked_in: "checkedInAt",
  checked_out: "checkedOutAt",
  cancelled: "cancelledAt",
};

/** Read the admin's price and payment fields; returns an error message or the clean values. */
function priceFields(input: BookingInput) {
  const rate = amount(input.rate, 1_000_000);
  const taxRate = amount(input.taxRate, 28);
  const discount = amount(input.discount);
  const convenienceFee = amount(input.convenienceFee);
  const amountPaid = amount(input.amountPaid);
  for (const [k, v] of Object.entries({ "base fee": rate, "GST %": taxRate, discount, "convenience fee": convenienceFee, "amount paid": amountPaid })) {
    if (Number.isNaN(v)) return { error: `Enter a valid number for the ${k}.` } as const;
  }
  const paymentMode = str(input.paymentMode, 20);
  if (paymentMode && !(PAYMENT_MODES as readonly string[]).includes(paymentMode)) return { error: "Unknown payment mode." } as const;
  const source = str(input.source, 20);
  if (source && !(BOOKING_SOURCES as readonly string[]).includes(source)) return { error: "Unknown source." } as const;
  const status = str(input.status, 20);
  if (status && !(BOOKING_STATUSES as readonly string[]).includes(status)) return { error: "Unknown status." } as const;
  return {
    rate,
    taxRate,
    discount,
    convenienceFee,
    amountPaid,
    paymentMode: paymentMode as PaymentMode,
    source: source as BookingSource | "",
    status: status as BookingStatus | "",
  } as const;
}

/**
 * Validate and save a booking. The price is always calculated on the server, and the
 * nights are re-checked so two people can never hold the same suite on the same night.
 */
export async function createBooking(input: BookingInput, source: "website" | "admin") {
  // Prices and add-ons come straight from the database, so a just-saved change applies at once.
  // Guests can only book suites shown on the website; the admin can also book hidden ones.
  const content = await loadContentRecord();
  const slug = str(input.suite, 60);
  const suite = content.suites.find((s) => s.slug === slug && (source === "admin" || !s.hidden));
  if (!suite) return { error: "Please choose a suite." } as const;
  const allAddons = content.addons.filter((a) => source === "admin" || !a.hidden);

  const checkIn = input.checkIn, checkOut = input.checkOut;
  if (!isISODate(checkIn) || !isISODate(checkOut)) return { error: "Please choose your check-in and check-out dates." } as const;
  if (source === "website" && checkIn < todayIST()) return { error: "Check-in can't be in the past." } as const;
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) return { error: "Check-out must be after check-in." } as const;
  if (nights > MAX_NIGHTS) return { error: `Stays can be up to ${MAX_NIGHTS} nights. Please contact us for longer stays.` } as const;
  if (checkIn > addDays(todayIST(), 400)) return { error: "We take bookings up to a year ahead." } as const;

  const guests = Math.floor(Number(input.guests) || 0);
  if (guests < 1 || guests > suite.guests) return { error: `${suite.name} sleeps up to ${suite.guests} guest${suite.guests > 1 ? "s" : ""}.` } as const;

  const name = str(input.name, 80);
  const phone = str(input.phone, 20);
  if (name.length < 2) return { error: "Please enter your name." } as const;
  if (!/^[+\d][\d\s-]{6,18}$/.test(phone)) return { error: "Please enter a valid phone number." } as const;

  // Celebration decor only where each add-on is offered (set per add-on in the admin; 6th Stage)
  const requested = Array.isArray(input.addons) ? input.addons.filter((a): a is string => typeof a === "string") : [];
  const addons = [...new Set(requested)].filter((slug) => allAddons.some((x) => x.slug === slug && addonOffered(x, suite.location)));

  // Only the admin sets prices, payments, status and source
  const p = source === "admin" ? priceFields(input) : null;
  if (p && "error" in p) return { error: p.error } as const;
  const status: BookingStatus = p?.status || (source === "admin" ? "confirmed" : "pending");

  if (HOLDING.includes(status) && !(await isFree(suite.slug, checkIn, checkOut))) {
    return { error: `Sorry, ${suite.name} is no longer free for those dates. Please pick other dates.`, conflict: true } as const;
  }

  // Website guests upload a government ID with the booking (Aadhaar, PAN, Voter ID…)
  const idDocs = await freeIdDocs(input.idDocs);
  const kind = idKind(input.idKind);
  if (source === "website" && !kind) return { error: "Please choose which government ID you are giving." } as const;
  if (source === "website" && !idDocs.length) return { error: "Please upload your government ID (a photo or PDF) to book." } as const;

  const nightly = await nightlyPrices(suite, checkIn, checkOut, p?.rate);
  const extras = quote(suite, nights, addons, allAddons).addons;
  const taxRate = p?.taxRate ?? suite.gst;
  // Guests beyond those the price covers (e.g. a 3rd guest in a suite for 2) pay extra each night
  const extraPerNight = extraGuestCharge(suite, guests);
  // Website bookings: the suite's offer comes off the base fee, and the convenience fee from
  // Settings goes on top of the total after GST. The admin sets both by hand on its own bookings.
  const settings = toContent(content);
  const discount = p ? p.discount : offerDiscount(suite, nightly, checkIn);
  const before = bill({ nightly, taxRate, discount, addons: extras, extraGuests: extraPerNight * nights });
  const convenienceFee = p ? p.convenienceFee : settings.onlinePayment ? convenienceFeeFor(before.total, settings.fees) : 0;
  const amountDue = bill({ nightly, taxRate, discount, convenienceFee, addons: extras, extraGuests: extraPerNight * nights });
  const stamp = STAMP[status];

  // Retry on the very unlikely event of a duplicate reference
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const booking = await Booking.create({
        ref: newRef(),
        suite: suite.slug,
        checkIn,
        checkOut,
        nights,
        guests,
        name,
        phone,
        email: str(input.email, 120) || undefined,
        addons,
        notes: str(input.notes, 1000) || undefined,
        occasion: str(input.occasion, 40) || undefined,
        adminNotes: p ? str(input.adminNotes, 1000) || undefined : undefined,
        rate: p?.rate,
        taxRate: p?.taxRate,
        discount: discount ?? 0,
        convenienceFee: convenienceFee ?? 0,
        extraGuestFee: extraPerNight || undefined,
        amount: amountDue,
        amountPaid: p?.amountPaid ?? 0,
        paymentMode: p?.paymentMode ?? "",
        status,
        source: (source === "admin" ? p?.source || "phone" : "website") as BookingSource,
        ...(stamp ? { [stamp]: new Date() } : {}),
        ...(idDocs.length ? { idProof: { kind: kind || undefined, docs: idDocs, status: "uploaded" } } : {}),
      });
      await attachIdDocs(idDocs, booking._id);
      return { booking } as const;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  throw new Error("Could not create a booking reference.");
}

type BookingRecord = InstanceType<typeof Booking>;

/**
 * Apply an admin's changes to a booking: guest details, dates, suite, prices, payment, status.
 * Moved dates are checked against other bookings and blocks, and the bill is worked out again.
 */
export async function updateBooking(booking: BookingRecord, input: BookingInput & { settle?: unknown }) {
  const content = await loadContentRecord();
  const has = (k: keyof BookingInput) => input[k] !== undefined;

  const slug = has("suite") ? str(input.suite, 60) : booking.suite;
  const suite = content.suites.find((s) => s.slug === slug);
  if (!suite) return { error: "Choose a suite." } as const;

  const checkIn = has("checkIn") ? input.checkIn : booking.checkIn;
  const checkOut = has("checkOut") ? input.checkOut : booking.checkOut;
  if (!isISODate(checkIn) || !isISODate(checkOut)) return { error: "Choose the check-in and check-out dates." } as const;
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) return { error: "Check-out must be after check-in." } as const;
  if (nights > MAX_NIGHTS) return { error: `Stays can be up to ${MAX_NIGHTS} nights.` } as const;

  const guests = has("guests") ? Math.floor(Number(input.guests) || 0) : booking.guests;
  if (guests < 1 || guests > suite.guests) return { error: `${suite.name} sleeps up to ${suite.guests} guest${suite.guests > 1 ? "s" : ""}.` } as const;

  if (has("name")) {
    const name = str(input.name, 80);
    if (name.length < 2) return { error: "Enter the guest's name." } as const;
    booking.name = name;
  }
  if (has("phone")) {
    const phone = str(input.phone, 20);
    if (!/^[+\d][\d\s-]{6,18}$/.test(phone)) return { error: "Enter a valid phone number." } as const;
    booking.phone = phone;
  }
  if (has("email")) booking.email = str(input.email, 120) || undefined;
  if (has("occasion")) booking.occasion = str(input.occasion, 40) || undefined;
  if (has("notes")) booking.notes = str(input.notes, 1000) || undefined;
  if (has("adminNotes")) booking.adminNotes = str(input.adminNotes, 1000) || undefined;

  // Add-ons: kept unless the admin sends a new list, or the stay moves to a place that doesn't offer them
  const before = (booking.addons ?? []).join(",");
  const wanted = has("addons") && Array.isArray(input.addons) ? input.addons.filter((a): a is string => typeof a === "string") : (booking.addons ?? []);
  const addons = [...new Set(wanted)].filter((s) => content.addons.some((x) => x.slug === s && addonOffered(x, suite.location)));
  const addonsChanged = addons.join(",") !== before;

  const p = priceFields(input);
  if ("error" in p) return { error: p.error } as const;
  if (p.source) booking.source = p.source;
  if (has("paymentMode")) booking.paymentMode = p.paymentMode;
  if (has("rate")) booking.rate = p.rate ?? undefined;
  if (has("taxRate")) booking.taxRate = p.taxRate ?? undefined;
  if (has("discount")) booking.discount = p.discount ?? 0;
  if (has("convenienceFee")) booking.convenienceFee = p.convenienceFee ?? 0;
  if (has("amountPaid")) booking.amountPaid = p.amountPaid ?? 0;

  const from = booking.status as BookingStatus;
  const next = (p.status || from) as BookingStatus;
  const moved = slug !== booking.suite || checkIn !== booking.checkIn || checkOut !== booking.checkOut;
  // A booking that holds nights must not clash with anything else (re-opening a cancelled one included)
  if (HOLDING.includes(next) && (moved || !HOLDING.includes(from))) {
    if (!(await isFree(slug, checkIn, checkOut, String(booking._id)))) {
      return {
        error: moved
          ? "This suite has no room left on some of these nights. Choose other dates or another suite."
          : "Those nights have since been booked or blocked, so this booking can't be re-opened.",
        conflict: true,
      } as const;
    }
  }

  // The bill is worked out again whenever the stay or the prices change
  const priceChanged =
    moved || addonsChanged || guests !== booking.guests || ["rate", "taxRate", "discount", "convenienceFee"].some((k) => has(k as keyof BookingInput));
  if (priceChanged || !booking.amount?.total) {
    const nightly = await nightlyPrices(suite, checkIn, checkOut, booking.rate);
    // A booking keeps the extra-guest fee it was made with, unless its suite or guests change
    const extraPerNight = moved || guests !== booking.guests ? extraGuestCharge(suite, guests) : (booking.extraGuestFee ?? 0);
    booking.extraGuestFee = extraPerNight || undefined;
    booking.amount = bill({
      nightly,
      taxRate: booking.taxRate ?? suite.gst,
      discount: booking.discount ?? 0,
      convenienceFee: booking.convenienceFee ?? 0,
      addons: addonsChanged ? quote(suite, nights, addons, content.addons).addons : (booking.amount?.addons ?? 0),
      extraGuests: extraPerNight * nights,
    });
  }
  Object.assign(booking, { suite: slug, checkIn, checkOut, nights, guests, addons });

  if (next !== from) {
    booking.status = next;
    const stamp = STAMP[next];
    if (stamp) booking.set(stamp, new Date());
    if (next === "pending") booking.set("cancelledAt", undefined);
  }
  // Checking out with money still due: take the rest now
  if (input.settle === true && booking.amount?.total) {
    booking.amountPaid = booking.amount.total;
    if (p.paymentMode) booking.paymentMode = p.paymentMode;
  }
  await booking.save();
  return { booking } as const;
}
