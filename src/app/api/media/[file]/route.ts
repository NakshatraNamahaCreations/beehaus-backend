import { isValidObjectId } from "mongoose";
import { db } from "@/lib/server/db";
import { handle } from "@/lib/server/http";
import { Media } from "@/lib/server/models";

/** GET /api/media/<id>.<ext> → an uploaded photo. Uploads never change, so browsers may cache them for a year. */
export const GET = handle(async (_req: Request, ctx: { params: Promise<{ file: string }> }) => {
  const { file } = await ctx.params;
  const id = file.split(".")[0];
  if (!isValidObjectId(id)) return new Response("Not found", { status: 404 });
  await db();
  // Not .lean(): a full document gives the photo as a Node Buffer (lean returns a BSON Binary)
  const media = await Media.findById(id);
  if (!media) return new Response("Not found", { status: 404 });
  return new Response(Uint8Array.from(media.data), {
    headers: {
      "Content-Type": media.type,
      "Content-Length": String(media.data.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
});
