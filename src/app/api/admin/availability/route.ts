import type { NextRequest } from "next/server";
import { eachNight, isISODate, nightsBetween } from "@/lib/dates";
import { unitsOf } from "@/lib/site";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { loadContentRecord } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { MAX_NIGHTS } from "@/lib/server/bookings";
import { Block, Booking, HOLDING } from "@/lib/server/models";

/**
 * GET /api/admin/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
 * → for every suite: free for the whole stay or not, and what is in the way.
 */
export const GET = handle(async (req: NextRequest) => {
  if (!(await currentAdmin())) return unauthorized();
  const p = req.nextUrl.searchParams;
  const from = p.get("from"), to = p.get("to");
  if (!isISODate(from) || !isISODate(to) || to <= from) return bad("Choose a check-in date and a later check-out date.");
  if (nightsBetween(from, to) > MAX_NIGHTS) return bad(`Check up to ${MAX_NIGHTS} nights at a time.`);

  await db();
  const [record, bookings, blocks] = await Promise.all([
    loadContentRecord(),
    Booking.find({ status: { $in: HOLDING }, checkIn: { $lt: to }, checkOut: { $gt: from } })
      .select("ref suite checkIn checkOut name status")
      .lean(),
    Block.find({ from: { $lt: to }, to: { $gt: from } }).select("suite from to reason").lean(),
  ]);

  const suites = record.suites.map((s) => {
    const clashes = [
      ...bookings
        .filter((b) => b.suite === s.slug)
        .map((b) => ({ kind: "booking" as const, label: `${b.name} (${b.ref})`, from: b.checkIn, to: b.checkOut, status: b.status })),
      ...blocks.filter((b) => b.suite === s.slug).map((b) => ({ kind: "block" as const, label: b.reason, from: b.from, to: b.to })),
    ].sort((a, b) => a.from.localeCompare(b.from));
    // Free when no night is blocked and no night has all of the listing's rooms booked
    const stays = bookings.filter((b) => b.suite === s.slug);
    const full = eachNight(from, to).some((n) => stays.filter((b) => b.checkIn <= n && n < b.checkOut).length >= unitsOf(s));
    const free = !full && !clashes.some((c) => c.kind === "block");
    return { slug: s.slug, name: s.name, location: s.location, price: s.price, hidden: !!s.hidden, image: s.image, units: unitsOf(s), free, clashes };
  });
  return Response.json({ from, to, nights: nightsBetween(from, to), suites }, { headers: { "Cache-Control": "no-store" } });
});
