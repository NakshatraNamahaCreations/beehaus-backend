import { createBooking } from "@/lib/server/bookings";
import { loadContentRecord } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { startPayment } from "@/lib/server/payments";
import { razorpayEnabled } from "@/lib/server/razorpay";

/**
 * POST /api/bookings: a guest books from the website.
 * With Razorpay set up, the nights are held for a few minutes and a payment order is returned
 * (`payment`); the booking is confirmed once /api/bookings/verify checks the payment.
 * Without Razorpay keys it is saved as a "pending" request, as before.
 */
export const POST = handle(async (req: Request) => {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");
  await db();
  const result = await createBooking(body, "website");
  if ("error" in result) return bad(result.error as string, "conflict" in result ? 409 : 400);
  const b = result.booking;

  let payment = null;
  // Admin → Settings can switch online payment off: bookings then come in as requests
  if (razorpayEnabled() && (await loadContentRecord()).settings.onlinePayment !== false) {
    try {
      payment = await startPayment(b);
    } catch (err) {
      // Payment couldn't start: don't keep the nights held for nothing
      console.error("[bookings] Razorpay order failed", b.ref, err);
      await b.deleteOne();
      return bad("Online payment is not available right now. Please try again in a moment.", 502);
    }
  }
  return Response.json(
    { ref: b.ref, nights: b.nights, amount: b.amount, status: b.status, payment, name: b.name, phone: b.phone, email: b.email ?? "" },
    { status: 201 },
  );
});
