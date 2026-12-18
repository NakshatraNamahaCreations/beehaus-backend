import { isValidObjectId } from "mongoose";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { IdDoc } from "@/lib/server/models";

/** GET /api/admin/id-documents/:id → the ID file itself, for signed-in admins only (never cached). */
export const GET = handle(async (_req: Request, ctx: RouteContext<"/api/admin/id-documents/[id]">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Not found.", 404);
  await db();
  const doc = await IdDoc.findById(id);
  if (!doc) return bad("Not found.", 404);
  return new Response(new Uint8Array(doc.data), {
    headers: { "Content-Type": doc.type, "Cache-Control": "private, no-store", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" },
  });
});
