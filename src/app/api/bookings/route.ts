import { createBooking } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";

/** POST /api/bookings: a guest's booking request from the website (saved as "pending"). */
export const POST = handle(async (req: Request) => {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return bad("Invalid request.");
  await db();
  const result = await createBooking(body, "website");
  if ("error" in result) return bad(result.error as string, "conflict" in result ? 409 : 400);
  const b = result.booking;
  return Response.json({ ref: b.ref, nights: b.nights, amount: b.amount, status: b.status }, { status: 201 });
});
