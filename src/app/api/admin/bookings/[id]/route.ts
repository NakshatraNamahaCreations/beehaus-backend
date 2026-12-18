import { isValidObjectId } from "mongoose";
import { deleteIdDocs } from "@/lib/server/idproof";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { updateBooking } from "@/lib/server/bookings";
import { confirmByEmailOnce } from "@/lib/server/mail";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Booking } from "@/lib/server/models";

const view = (b: { _id: unknown; toObject: () => Record<string, unknown> }) => ({ ...b.toObject(), id: String(b._id), _id: undefined });

/**
 * PATCH /api/admin/bookings/:id — change anything on a booking: guest, suite, dates, prices, payment, status, notes.
 * { settle: true } with a check-out marks the balance as paid. Returns the saved booking.
 */
export const PATCH = handle(async (req: Request, ctx: RouteContext<"/api/admin/bookings/[id]">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Booking not found.", 404);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");

  await db();
  const booking = await Booking.findById(id);
  if (!booking) return bad("Booking not found.", 404);
  const before = booking.status;
  const result = await updateBooking(booking, body);
  if ("error" in result) return bad(result.error as string, "conflict" in result ? 409 : 400);
  // Just confirmed (e.g. a website request): email the guest their confirmation, once, in the background
  if (before !== "confirmed" && result.booking.status === "confirmed") void confirmByEmailOnce(result.booking);
  return Response.json({ ok: true, status: result.booking.status, booking: view(result.booking) });
});

/** DELETE /api/admin/bookings/:id — remove a booking for good (e.g. a test or duplicate). */
export const DELETE = handle(async (_req: Request, ctx: RouteContext<"/api/admin/bookings/[id]">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Booking not found.", 404);
  await db();
  const gone = await Booking.findByIdAndDelete(id);
  if (gone) await deleteIdDocs(gone._id); // the guest's ID goes with the booking
  return Response.json({ ok: true });
});
