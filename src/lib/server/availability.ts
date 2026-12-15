import { eachNight } from "../dates";
import { unitsOf } from "../site";
import { loadContentRecord } from "./content";
import { Block, Booking, HOLDING } from "./models";
import { settleExpiredHolds } from "./payments";

/**
 * Nights that are taken for a suite within [from, to): every unit of it is booked, or it is blocked.
 * A suite with several identical units (e.g. ten 1-bedroom flats) stays open until all are booked.
 */
export async function takenNights(suite: string, from: string, to: string, ignoreBookingId?: string) {
  await settleExpiredHolds();
  const [content, bookings, blocks] = await Promise.all([
    loadContentRecord(),
    Booking.find({
      suite,
      status: { $in: HOLDING },
      checkIn: { $lt: to },
      checkOut: { $gt: from },
      ...(ignoreBookingId ? { _id: { $ne: ignoreBookingId } } : {}),
    })
      .select("checkIn checkOut")
      .lean(),
    Block.find({ suite, from: { $lt: to }, to: { $gt: from } }).select("from to").lean(),
  ]);
  const units = unitsOf(content.suites.find((s) => s.slug === suite));
  const booked = new Map<string, number>();
  for (const b of bookings) for (const n of eachNight(b.checkIn, b.checkOut)) if (n >= from && n < to) booked.set(n, (booked.get(n) ?? 0) + 1);
  const taken = new Set<string>([...booked].filter(([, c]) => c >= units).map(([n]) => n));
  for (const b of blocks) for (const n of eachNight(b.from, b.to)) if (n >= from && n < to) taken.add(n);
  return taken;
}

/** True if every night from check-in to check-out is free. */
export async function isFree(suite: string, checkIn: string, checkOut: string, ignoreBookingId?: string) {
  return (await takenNights(suite, checkIn, checkOut, ignoreBookingId)).size === 0;
}
