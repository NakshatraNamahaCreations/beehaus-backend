import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Booking } from "@/lib/server/models";
import { markPaid, paymentAccount, releaseUnpaid } from "@/lib/server/payments";
import { settledPayment } from "@/lib/server/razorpay";

/**
 * POST /api/bookings/release { ref, orderId }
 * The guest closed Razorpay Checkout without paying: free the nights at once.
 * The order id is needed, so only the person paying can release it; if Razorpay shows
 * a payment after all, the booking is confirmed instead.
 */
export const POST = handle(async (req: Request) => {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const ref = String(body?.ref ?? ""), orderId = String(body?.orderId ?? "");
  if (!ref || !orderId) return bad("Invalid request.");
  await db();
  const booking = await Booking.findOne({ ref, "payment.orderId": orderId, "payment.status": "created", status: "pending" });
  if (!booking) return Response.json({ ok: true, released: false });
  const paid = await settledPayment(paymentAccount(booking), orderId);
  if (paid) {
    await markPaid(booking, paid.id, paid.method);
    return Response.json({ ok: true, released: false, paid: true });
  }
  await releaseUnpaid(booking, "Guest closed the payment window without paying; the nights were released.");
  return Response.json({ ok: true, released: true });
});
