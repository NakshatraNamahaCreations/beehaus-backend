import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { idFileError, saveIdFile } from "@/lib/server/idproof";
import { IdDoc } from "@/lib/server/models";

/**
 * POST /api/id-documents (form fields "file", "side": front | back) → { id }
 * A guest uploads a government ID (Aadhaar, PAN, Voter ID…) while booking; the id is sent with the booking, which
 * claims it. Uploads never claimed are deleted after a few hours. Files are never served publicly.
 */
export const POST = handle(async (req: Request) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const error = idFileError(file);
  if (error) return bad(error);
  await db();
  // A simple brake on floods: only so many unclaimed uploads at a time
  if ((await IdDoc.countDocuments({ booking: null })) > 500) return bad("Uploads are busy right now. Please try again in a few minutes.", 429);
  const doc = await saveIdFile(file as File, String(form?.get("side") ?? "front"));
  return Response.json({ id: String(doc._id) }, { status: 201 });
});
