import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { Admin } from "@/lib/server/models";

/** GET /api/admin/me → the signed-in admin, with when they last signed in before this time. */
export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return unauthorized();
  await db();
  const rec = await Admin.findById(admin.id).select("previousLoginAt").lean().catch(() => null);
  return Response.json({ ...admin, lastSignedIn: rec?.previousLoginAt ?? null });
}
