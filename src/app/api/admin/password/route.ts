import bcrypt from "bcryptjs";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Admin } from "@/lib/server/models";

/** PUT /api/admin/password { current, next } → changes the signed-in admin's password. */
export const PUT = handle(async (req: Request) => {
  const me = await currentAdmin();
  if (!me) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const current = typeof body.current === "string" ? body.current : "";
  const next = typeof body.next === "string" ? body.next : "";
  if (next.length < 8) return bad("The new password needs at least 8 characters.");
  if (!/[A-Za-z]/.test(next) || !/\d/.test(next)) return bad("Use letters and at least one number in the new password.");
  await db();
  const admin = await Admin.findById(me.id);
  if (!admin || !(await bcrypt.compare(current, admin.passwordHash))) return bad("Your current password is not right.", 400);
  admin.passwordHash = await bcrypt.hash(next, 12);
  await admin.save();
  return Response.json({ ok: true });
});
