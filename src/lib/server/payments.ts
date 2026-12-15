import { toContent } from "../content";
import { loadContentRecord } from "./content";
import { confirmByEmailOnce } from "./mail";
import { Booking } from "./models";
import { accountFor, createOrder, razorpayEnabled, razorpayEnabledFor, razorpayKeyId, settledPayment } from "./razorpay";

/** How long a website booking holds its nights while the guest pays. */
export const HOLD_MINUTES = 15;

type BookingRecord = InstanceType<typeof Booking>;

/** The location a suite is at (its payment and email accounts follow it). */
export async function locationOfSuite(suiteId: string) {
  return toContent(await loadContentRecord()).allSuites.find((s) => s.slug === suiteId)?.location ?? "";
}
/** Can a booking for this suite be paid online (its location's account, or the default one)? */
export const onlinePaymentFor = async (suiteId: string) => razorpayEnabledFor(await locationOfSuite(suiteId));
/** The Razorpay account a booking's order was made in ("" = the default account). */
export const paymentAccount = (b: BookingRecord) => String(b.get("payment.account") ?? "");

/** Start online payment for a just-made website booking: holds the nights and opens a Razorpay order. */
export async function startPayment(booking: BookingRecord) {
  const total = booking.amount?.total ?? 0;
  const account = accountFor(await locationOfSuite(booking.suite));
  const order = await createOrder(account, total, booking.ref, { ref: booking.ref, suite: booking.suite, checkIn: booking.checkIn, checkOut: booking.checkOut });
  booking.set("payment", {
    provider: "razorpay",
    account,
    orderId: order.id,
    status: "created",
    holdUntil: new Date(Date.now() + HOLD_MINUTES * 60_000),
  });
  await booking.save();
  return { keyId: razorpayKeyId(account), orderId: order.id, amount: order.amount, currency: order.currency, holdMinutes: HOLD_MINUTES };
}

/** Mark a booking paid in full and confirmed. */
export async function markPaid(booking: BookingRecord, paymentId: string, method?: string) {
  booking.set("payment.status", "paid");
  booking.set("payment.paymentId", paymentId);
  booking.set("payment.method", method ?? "");
  booking.set("payment.paidAt", new Date());
  booking.amountPaid = booking.amount?.total ?? 0;
  booking.paymentMode = "online";
  if (booking.status === "pending") {
    booking.status = "confirmed";
    booking.confirmedAt = new Date();
  }
  await booking.save();
  await confirmByEmailOnce(booking);
}

/** Free the nights of a booking whose online payment didn't happen. */
export async function releaseUnpaid(booking: BookingRecord, why: string) {
  booking.set("payment.status", "expired");
  booking.status = "cancelled";
  booking.cancelledAt = new Date();
  booking.adminNotes = [booking.adminNotes, why].filter(Boolean).join("\n");
  await booking.save();
}

/**
 * Website bookings whose payment time ran out: confirm them if Razorpay shows they were paid
 * (say the guest closed the page right after paying), otherwise free their nights.
 * Runs before availability is read, so a stale hold never blocks other guests.
 */
export async function settleExpiredHolds() {
  if (!razorpayEnabled()) return;
  const stale = await Booking.find({ status: "pending", "payment.status": "created", "payment.holdUntil": { $lt: new Date() } }).limit(20);
  for (const b of stale) {
    try {
      const paid = await settledPayment(paymentAccount(b), b.get("payment.orderId"));
      if (paid) await markPaid(b, paid.id, paid.method);
      else await releaseUnpaid(b, "Online payment not completed in time; the nights were released.");
    } catch (err) {
      console.error("[payments] could not settle", b.ref, err);
    }
  }
}
