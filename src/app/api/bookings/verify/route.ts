import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Booking } from "@/lib/server/models";
import { markPaid } from "@/lib/server/payments";
import { settledPayment, signatureValid } from "@/lib/server/razorpay";

/**
 * POST /api/bookings/verify { ref, razorpay_order_id, razorpay_payment_id, razorpay_signature }
 * Called by the website right after Razorpay Checkout succeeds. Checks the signature and the
 * payment with Razorpay, then confirms the booking.
 */
export const POST = handle(async (req: Request) => {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const ref = String(body?.ref ?? ""), orderId = String(body?.razorpay_order_id ?? "");
  const paymentId = String(body?.razorpay_payment_id ?? ""), signature = String(body?.razorpay_signature ?? "");
  if (!ref || !orderId || !paymentId || !signature) return bad("Invalid request.");
  if (!signatureValid(orderId, paymentId, signature)) return bad("We couldn't verify this payment.", 400);

  await db();
  const booking = await Booking.findOne({ ref, "payment.orderId": orderId });
  if (!booking) return bad("Booking not found.", 404);
  if (booking.get("payment.status") === "paid") return Response.json({ ok: true, ref, status: booking.status, paid: booking.amountPaid });

  const paid = await settledPayment(orderId, paymentId).catch((err) => {
    console.error("[verify] Razorpay check failed", ref, err);
    return null;
  });
  if (!paid) return bad("The payment hasn't gone through yet. If money was taken, please contact us with your booking reference.", 402);
  await markPaid(booking, paid.id, paid.method);
  return Response.json({ ok: true, ref, status: booking.status, paid: booking.amountPaid });
});
