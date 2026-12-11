import { currentAdmin, unauthorized } from "@/lib/server/auth";

export async function GET() {
  const admin = await currentAdmin();
  return admin ? Response.json(admin) : unauthorized();
}
