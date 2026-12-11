import { isValidObjectId } from "mongoose";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Block } from "@/lib/server/models";

/** DELETE /api/admin/blocks/:id — reopen blocked nights */
export const DELETE = handle(async (_req: Request, ctx: RouteContext<"/api/admin/blocks/[id]">) => {
  if (!(await currentAdmin())) return unauthorized();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return bad("Not found.", 404);
  await db();
  await Block.findByIdAndDelete(id);
  return Response.json({ ok: true });
});
