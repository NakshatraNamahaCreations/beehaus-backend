import type { NextRequest } from "next/server";
import { isISODate, nightsBetween } from "@/lib/dates";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { loadContentRecord } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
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
  if (nightsBetween(from, to) > 60) return bad("Check up to 60 nights at a time.");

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
    return { slug: s.slug, name: s.name, location: s.location, price: s.price, hidden: !!s.hidden, image: s.image, free: clashes.length === 0, clashes };
  });
  return Response.json({ from, to, nights: nightsBetween(from, to), suites }, { headers: { "Cache-Control": "no-store" } });
});
