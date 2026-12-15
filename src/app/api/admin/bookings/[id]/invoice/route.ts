import { isValidObjectId } from "mongoose";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { loadContentRecord } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Booking, Counter } from "@/lib/server/models";

/**
 * POST /api/admin/bookings/:id/invoice → gives the booking its invoice number the first time
 * (PREFIX-YYYY-0001, counting up through the year, from Settings → Invoices & pricing),
 * and returns it again unchanged after that. Returns the saved booking.
 */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/admin/bookings/[id]/invoice">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Booking not found.", 404);

  await db();
  const booking = await Booking.findById(id);
  if (!booking) return bad("Booking not found.", 404);
  if (booking.status === "cancelled") return bad("A cancelled booking has no invoice.");

  if (!booking.invoiceNo) {
    const prefix = (await loadContentRecord()).settings.invoice?.prefix || "BH";
    const year = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric" }).format(new Date());
    const c = await Counter.findOneAndUpdate({ _id: `invoice-${year}` }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
    // Only set it if no one else numbered this booking meanwhile
    await Booking.updateOne(
      { _id: booking._id, invoiceNo: { $exists: false } },
      { $set: { invoiceNo: `${prefix}-${year}-${String(c.seq).padStart(4, "0")}`, invoiceDate: new Date() } },
    );
  }
  const saved = await Booking.findById(id);
  return Response.json({ booking: { ...saved!.toObject(), id: String(saved!._id), _id: undefined } });
});
