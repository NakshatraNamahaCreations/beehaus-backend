import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { handle } from "@/lib/server/http";
import { Booking } from "@/lib/server/models";

/** GET /api/admin/suites → { counts: { [suiteSlug]: bookings } }, all time, cancelled bookings left out. */
export const GET = handle(async () => {
  if (!(await currentAdmin())) return unauthorized();
  await db();
  const rows = await Booking.aggregate([
    { $match: { status: { $ne: "cancelled" } } },
    { $group: { _id: "$suite", n: { $sum: 1 } } },
  ]);
  return Response.json({ counts: Object.fromEntries(rows.map((r) => [r._id, r.n])) });
});
