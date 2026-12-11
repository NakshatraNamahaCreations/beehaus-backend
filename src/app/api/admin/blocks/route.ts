import { isISODate } from "@/lib/dates";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { isFree } from "@/lib/server/availability";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { loadContentRecord } from "@/lib/server/content";
import { Block } from "@/lib/server/models";

/** POST /api/admin/blocks { suite, from, to, reason } — close nights for maintenance or private use */
export const POST = handle(async (req: Request) => {
  if (!(await currentAdmin())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const suite = (await loadContentRecord()).suites.find((s) => s.slug === String(body.suite ?? ""));
  if (!suite) return bad("Choose a suite.");
  if (!isISODate(body.from) || !isISODate(body.to) || body.to <= body.from) return bad("Choose a valid date range.");
  await db();
  if (!(await isFree(suite.slug, body.from, body.to))) return bad("Some of those nights are already booked or blocked.", 409);
  const block = await Block.create({
    suite: suite.slug,
    from: body.from,
    to: body.to,
    reason: typeof body.reason === "string" && body.reason.trim() ? body.reason.trim().slice(0, 120) : "Blocked",
  });
  return Response.json({ id: String(block._id) }, { status: 201 });
});
