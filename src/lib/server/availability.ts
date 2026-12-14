import { eachNight } from "../dates";
import { Block, Booking, HOLDING } from "./models";
import { settleExpiredHolds } from "./payments";

/** Nights that are taken (by a booking or a block) for a suite within [from, to). */
export async function takenNights(suite: string, from: string, to: string, ignoreBookingId?: string) {
  await settleExpiredHolds();
  const [bookings, blocks] = await Promise.all([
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
  const taken = new Set<string>();
  for (const b of bookings) for (const n of eachNight(b.checkIn, b.checkOut)) if (n >= from && n < to) taken.add(n);
  for (const b of blocks) for (const n of eachNight(b.from, b.to)) if (n >= from && n < to) taken.add(n);
  return taken;
}

/** True if every night from check-in to check-out is free. */
export async function isFree(suite: string, checkIn: string, checkOut: string, ignoreBookingId?: string) {
  return (await takenNights(suite, checkIn, checkOut, ignoreBookingId)).size === 0;
}
