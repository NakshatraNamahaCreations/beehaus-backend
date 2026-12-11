import { db } from "@/lib/server/db";

/** GET /api/health → is the API up, and can it reach the database? */
export async function GET() {
  try {
    await db();
    return Response.json({ ok: true, database: "connected" }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[health]", err);
    return Response.json({ ok: false, database: "not reachable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
