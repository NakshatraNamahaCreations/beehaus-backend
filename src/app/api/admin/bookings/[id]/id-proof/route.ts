import { isValidObjectId } from "mongoose";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { idFileError, idKind, saveIdFile } from "@/lib/server/idproof";
import { Booking, IdDoc } from "@/lib/server/models";

type Ctx = RouteContext<"/api/admin/bookings/[id]/id-proof">;
const reply = (b: InstanceType<typeof Booking>) => Response.json({ booking: { ...b.toObject(), id: String(b._id), _id: undefined } });

async function load(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return null;
  await db();
  return Booking.findById(id);
}

/**
 * POST /api/admin/bookings/:id/id-proof
 *  - JSON { status: "verified" | "rejected" | "uploaded", note? } → mark the guest's ID checked (or not)
 *  - form { file, side, kind? } → add an ID the team collected (phone or walk-in bookings)
 *  - JSON { kind } → set which ID it is
 */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const admin = await currentAdmin();
  if (!admin) return unauthorized();
  const booking = await load(ctx);
  if (!booking) return bad("Booking not found.", 404);

  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    const error = idFileError(file);
    if (error) return bad(error);
    const docs = booking.get("idProof.docs") ?? [];
    if (docs.length >= 4) return bad("This booking already has 4 ID files. Remove one first.");
    const doc = await saveIdFile(file as File, String(form?.get("side") ?? "front"), booking._id);
    booking.set("idProof.docs", [...docs, doc._id]);
    if (idKind(form?.get("kind"))) booking.set("idProof.kind", idKind(form?.get("kind")));
    if (!booking.get("idProof.status") || booking.get("idProof.status") === "rejected") booking.set("idProof.status", "uploaded");
    await booking.save();
    return reply(booking);
  }

  const body = (await req.json().catch(() => null)) as { status?: unknown; note?: unknown; kind?: unknown } | null;
  if (body?.kind !== undefined && body?.status === undefined) {
    if (!idKind(body.kind)) return bad("Unknown ID type.");
    booking.set("idProof.kind", idKind(body.kind));
    await booking.save();
    return reply(booking);
  }
  const status = String(body?.status ?? "");
  if (!["verified", "rejected", "uploaded"].includes(status)) return bad("Unknown ID status.");
  if (status !== "uploaded" && !(booking.get("idProof.docs") ?? []).length) return bad("There is no ID on this booking yet.");
  booking.set("idProof.status", status);
  booking.set("idProof.note", String(body?.note ?? "").trim().slice(0, 300) || undefined);
  booking.set("idProof.checkedAt", status === "uploaded" ? undefined : new Date());
  booking.set("idProof.checkedBy", status === "uploaded" ? undefined : admin.name || admin.email);
  await booking.save();
  return reply(booking);
});

/** DELETE /api/admin/bookings/:id/id-proof?doc=<file id> → remove one ID file from the booking. */
export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  if (!(await currentAdmin())) return unauthorized();
  const booking = await load(ctx);
  if (!booking) return bad("Booking not found.", 404);
  const docId = new URL(req.url).searchParams.get("doc") ?? "";
  const docs: { toString(): string }[] = booking.get("idProof.docs") ?? [];
  if (!docs.some((d) => String(d) === docId)) return bad("That file is not on this booking.", 404);
  await IdDoc.deleteOne({ _id: docId, booking: booking._id });
  const left = docs.filter((d) => String(d) !== docId);
  booking.set("idProof.docs", left);
  if (!left.length) booking.set("idProof", { docs: [], status: "" });
  await booking.save();
  return reply(booking);
});
