import type { NextRequest } from "next/server";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { createBooking } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { BOOKING_STATUSES, Booking } from "@/lib/server/models";
import { confirmByEmailOnce } from "@/lib/server/mail";
import { settleExpiredHolds } from "@/lib/server/payments";
import { todayIST } from "@/lib/dates";

/** Bookings made without online payment (admin, phone…) or whose Razorpay payment went through */
const PAID_OR_OFFLINE = { "payment.status": { $nin: ["created", "expired"] as ("created" | "expired")[] } };

/** GET /api/admin/bookings?status=&suite=&q=&when=upcoming|past|all → bookings + counts */
export const GET = handle(async (req: NextRequest) => {
  if (!(await currentAdmin())) return unauthorized();
  const p = req.nextUrl.searchParams;
  // Website bookings show only once paid: an online payment still open, or never made, is left out
  const filter: Record<string, unknown> = { ...PAID_OR_OFFLINE };
  const status = p.get("status");
  if (status && (BOOKING_STATUSES as readonly string[]).includes(status)) filter.status = status;
  const suite = p.get("suite");
  if (suite) filter.suite = suite;
  const when = p.get("when") ?? "upcoming";
  const today = todayIST();
  if (when === "upcoming") filter.checkOut = { $gte: today };
  if (when === "past") filter.checkOut = { $lt: today };
  const q = p.get("q")?.trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { phone: rx }, { ref: rx }, { email: rx }, { invoiceNo: rx }];
  }

  await db();
  await settleExpiredHolds();
  const [bookings, counts, arrivals, departures] = await Promise.all([
    Booking.find(filter).sort(when === "past" ? { checkIn: -1 } : { checkIn: 1 }).limit(500).lean(),
    Booking.aggregate([{ $match: { checkOut: { $gte: today }, ...PAID_OR_OFFLINE } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    Booking.countDocuments({ checkIn: today, status: { $in: ["confirmed", "pending"] }, ...PAID_OR_OFFLINE }),
    Booking.countDocuments({ checkOut: today, status: "checked_in" }),
  ]);
  return Response.json({
    bookings: bookings.map((b) => ({ ...b, id: String(b._id), _id: undefined })),
    counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    today: { date: today, arrivals, departures },
  });
});

/** POST /api/admin/bookings: add a phone / walk-in booking (saved as "confirmed"). */
export const POST = handle(async (req: Request) => {
  if (!(await currentAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body) return bad("Invalid request.");
  await db();
  const result = await createBooking(body, "admin");
  if ("error" in result) return bad(result.error as string, "conflict" in result ? 409 : 400);
  const b = result.booking;
  // A confirmed booking with an email: the guest gets their confirmation (once), in the background
  if (b.status === "confirmed") void confirmByEmailOnce(b);
  return Response.json({ ref: b.ref, booking: { ...b.toObject(), id: String(b._id), _id: undefined } }, { status: 201 });
});
