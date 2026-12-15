import bcrypt from "bcryptjs";
import { setAdminCookie, signAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { Admin } from "@/lib/server/models";

// Simple brute-force protection: 8 failed attempts per IP → locked for 15 minutes
const attempts = new Map<string, { count: number; until: number }>();

export const POST = handle(async (req: Request) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const rec = attempts.get(ip);
  if (rec && rec.until > Date.now()) return bad("Too many attempts. Please wait 15 minutes and try again.", 429);

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return bad("Enter your email and password.");

  await db();
  const admin = await Admin.findOne({ email }).lean();
  const ok = admin ? await bcrypt.compare(password, admin.passwordHash) : false;
  if (!admin || !ok) {
    const count = (rec?.count ?? 0) + 1;
    attempts.set(ip, { count, until: count >= 8 ? Date.now() + 15 * 60 * 1000 : 0 });
    return bad("Incorrect email or password.", 401);
  }
  attempts.delete(ip);
  await Admin.updateOne({ _id: admin._id }, { $set: { previousLoginAt: admin.lastLoginAt, lastLoginAt: new Date() } });
  await setAdminCookie(await signAdmin({ id: String(admin._id), email: admin.email, name: admin.name ?? "Admin" }));
  return Response.json({ ok: true, name: admin.name });
});
