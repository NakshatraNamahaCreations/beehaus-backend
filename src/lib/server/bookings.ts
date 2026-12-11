import { randomBytes } from "node:crypto";
import { addDays, isISODate, nightsBetween, todayIST } from "../dates";
import { quote } from "../pricing";
import { isFree } from "./availability";
import { loadContentRecord } from "./content";
import { Booking } from "./models";

const MAX_NIGHTS = 30;

/** Short, readable booking reference like BH-7K3QX (no easily-confused characters). */
function newRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(5);
  return "BH-" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export type BookingInput = {
  suite?: unknown;
  checkIn?: unknown;
  checkOut?: unknown;
  guests?: unknown;
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  addons?: unknown;
  notes?: unknown;
};

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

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

  // Celebration decor is only offered at JP Nagar 7th Phase
  const requested = Array.isArray(input.addons) ? input.addons.filter((a): a is string => typeof a === "string") : [];
  const addons = suite.location === "jp-nagar" ? requested.filter((a) => allAddons.some((x) => x.slug === a)) : [];

  if (!(await isFree(suite.slug, checkIn, checkOut))) {
    return { error: `Sorry, ${suite.name} is no longer free for those dates. Please pick other dates.`, conflict: true } as const;
  }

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
        amount: quote(suite, nights, addons, allAddons),
        status: source === "admin" ? "confirmed" : "pending",
        source,
      });
      return { booking } as const;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  throw new Error("Could not create a booking reference.");
}
