import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { isFree } from "@/lib/server/availability";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Booking } from "@/lib/server/models";
import { markPaid, paymentAccount } from "@/lib/server/payments";
import { razorpayEnabled, settledPayment } from "@/lib/server/razorpay";

/**
 * POST /api/admin/bookings/check-payments → asks Razorpay about every website booking from the
 * last 3 days whose online payment is open or was given up on, and confirms the ones that were paid.
 * A payment that arrived after its nights were released re-opens the booking if the nights are
 * still free; if not, it is kept as paid-but-cancelled with a note, so the team can refund or rebook.
 */
export const POST = handle(async () => {
  if (!(await currentAdmin())) return unauthorized();
  if (!razorpayEnabled()) return bad("Online payment is not set up on the server.");
  await db();
  const since = new Date(Date.now() - 3 * 24 * 60 * 60_000);
  const open = await Booking.find({ "payment.status": { $in: ["created", "expired"] }, createdAt: { $gte: since } }).limit(50);
  let confirmed = 0, clash = 0, failed = 0;
  for (const b of open) {
    try {
      const paid = await settledPayment(paymentAccount(b), b.get("payment.orderId"));
      if (!paid) continue;
      if (b.status === "cancelled") {
        if (await isFree(b.suite, b.checkIn, b.checkOut, String(b._id))) {
          b.status = "pending";
          b.cancelledAt = undefined;
          b.adminNotes = [b.adminNotes, "Payment arrived after the hold ran out; booking re-opened."].filter(Boolean).join("\n");
        } else {
          clash++;
          b.adminNotes = [b.adminNotes, "Paid online after the nights were released, and they have since been booked. Refund or move this guest."].filter(Boolean).join("\n");
        }
      }
      await markPaid(b, paid.id, paid.method);
      if (b.status === "confirmed") confirmed++;
    } catch (err) {
      failed++;
      console.error("[check-payments]", b.ref, err);
    }
  }
  return Response.json({ checked: open.length, confirmed, clash, failed });
});
