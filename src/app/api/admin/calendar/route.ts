import type { NextRequest } from "next/server";
import { addDays } from "@/lib/dates";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Block, Booking, PriceNight } from "@/lib/server/models";

/** GET /api/admin/calendar?month=YYYY-MM → bookings, blocks and special prices touching that month */
export const GET = handle(async (req: NextRequest) => {
  if (!(await currentAdmin())) return unauthorized();
  const month = req.nextUrl.searchParams.get("month") ?? "";
  if (!/^\d{4}-\d{2}$/.test(month)) return bad("month must be YYYY-MM");
  const from = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const to = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10); // first day of next month

  await db();
  const [bookings, blocks, prices] = await Promise.all([
    Booking.find({ status: { $ne: "cancelled" }, checkIn: { $lt: to }, checkOut: { $gt: from } })
      .select("ref suite checkIn checkOut name status guests")
      .lean(),
    Block.find({ from: { $lt: to }, to: { $gt: from } }).lean(),
    PriceNight.find({ date: { $gte: from, $lt: to } }).select("suite date price").lean(),
  ]);
  return Response.json({
    from,
    to,
    lastDay: addDays(to, -1),
    bookings: bookings.map((b) => ({ ...b, id: String(b._id), _id: undefined })),
    blocks: blocks.map((b) => ({ ...b, id: String(b._id), _id: undefined })),
    prices: prices.map((p) => ({ suite: p.suite, date: p.date, price: p.price })),
  });
});
