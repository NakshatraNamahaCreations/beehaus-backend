import { isValidObjectId } from "mongoose";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { compose, mailEnabled, sendConfirmation } from "@/lib/server/mail";
import { Booking } from "@/lib/server/models";

/** POST /api/admin/bookings/:id/email → emails the guest their booking confirmation now. */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/admin/bookings/[id]/email">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Booking not found.", 404);
  if (!mailEnabled()) return bad("Email is not set up on the server yet (Gmail address and app password).");
  await db();
  const booking = await Booking.findById(id);
  if (!booking) return bad("Booking not found.", 404);
  if (!booking.email) return bad("This booking has no email address. Add one with Edit booking.");
  try {
    await sendConfirmation(booking);
  } catch (err) {
    console.error("[mail]", booking.ref, err);
    return bad("The email could not be sent. Check the Gmail app password on the server.", 502);
  }
  const saved = await Booking.findById(id);
  return Response.json({ booking: { ...saved!.toObject(), id: String(saved!._id), _id: undefined } });
});

/** GET /api/admin/bookings/:id/email → the confirmation email as the guest would get it (nothing is sent). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/admin/bookings/[id]/email">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Booking not found.", 404);
  await db();
  const booking = await Booking.findById(id);
  if (!booking) return bad("Booking not found.", 404);
  const m = await compose(booking);
  return new Response(m.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
});
