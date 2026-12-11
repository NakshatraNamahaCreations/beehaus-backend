import { isValidObjectId } from "mongoose";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { isFree } from "@/lib/server/availability";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { BOOKING_STATUSES, Booking, HOLDING, type BookingStatus } from "@/lib/server/models";

/** PATCH /api/admin/bookings/:id  { status?, adminNotes? } */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/admin/bookings/[id]">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Booking not found.", 404);
  const body = await req.json().catch(() => ({}));

  await db();
  const booking = await Booking.findById(id);
  if (!booking) return bad("Booking not found.", 404);

  if (body.status !== undefined) {
    const next = body.status as BookingStatus;
    if (!BOOKING_STATUSES.includes(next)) return bad("Unknown status.");
    // Re-activating a cancelled booking must not clash with anything booked since
    if (!HOLDING.includes(booking.status as BookingStatus) && HOLDING.includes(next)) {
      if (!(await isFree(booking.suite, booking.checkIn, booking.checkOut, id))) {
        return bad("Those nights have since been booked or blocked, so this booking can't be re-opened.", 409);
      }
    }
    booking.status = next;
  }
  if (typeof body.adminNotes === "string") booking.adminNotes = body.adminNotes.slice(0, 1000);
  await booking.save();
  return Response.json({ ok: true, status: booking.status });
});
