import type { NextRequest } from "next/server";
import { addDays, isISODate, todayIST } from "@/lib/dates";
import { takenNights } from "@/lib/server/availability";
import { db } from "@/lib/server/db";
import { loadContentRecord } from "@/lib/server/content";
import { bad, handle } from "@/lib/server/http";

/** GET /api/availability?suite=tulum[&from=YYYY-MM-DD&to=YYYY-MM-DD] → { taken: ["2026-12-19", ...] } */
export const GET = handle(async (req: NextRequest) => {
  const p = req.nextUrl.searchParams;
  const slug = p.get("suite") ?? "";
  const suite = (await loadContentRecord()).suites.find((s) => s.slug === slug);
  if (!suite) return bad("Unknown suite.");
  const from = isISODate(p.get("from")) ? (p.get("from") as string) : todayIST();
  const to = isISODate(p.get("to")) ? (p.get("to") as string) : addDays(from, 400);
  await db();
  const taken = await takenNights(suite.slug, from, to);
  return Response.json({ suite: suite.slug, from, to, taken: [...taken].sort() }, { headers: { "Cache-Control": "no-store" } });
});
