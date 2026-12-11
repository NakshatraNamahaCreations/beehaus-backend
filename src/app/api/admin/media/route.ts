import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Media } from "@/lib/server/models";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 3.5 * 1024 * 1024; // the admin shrinks photos before upload; this is a safety limit

// The API's own address (PUBLIC_API_URL, e.g. https://api.bhaus.in): photo links are given in full,
// because the website and the admin panel are on other domains. Empty = a path like /api/media/…
const API_URL = (process.env.PUBLIC_API_URL || "").replace(/\/$/, "");

/** POST /api/admin/media (form field "file") → { url: "https://api.bhaus.in/api/media/<id>.<ext>" } */
export const POST = handle(async (req: Request) => {
  if (!(await currentAdmin())) return unauthorized();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return bad("Choose a photo to upload.");
  const ext = TYPES[file.type];
  if (!ext) return bad("Please upload a JPG, PNG or WebP photo.");
  if (file.size > MAX_BYTES) return bad("That photo is too large. Please use one under 3.5 MB.");

  await db();
  const media = await Media.create({
    data: Buffer.from(await file.arrayBuffer()),
    type: file.type,
    size: file.size,
    name: file.name.slice(0, 120),
  });
  return Response.json({ url: `${API_URL}/api/media/${media._id}.${ext}` }, { status: 201 });
});
