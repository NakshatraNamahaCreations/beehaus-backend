import { clearAdminCookie } from "@/lib/server/auth";

export async function POST() {
  await clearAdminCookie();
  return Response.json({ ok: true });
}
