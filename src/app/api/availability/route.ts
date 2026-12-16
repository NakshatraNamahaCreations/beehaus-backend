import type { NextRequest } from "next/server";
import { addDays, isISODate, todayIST } from "@/lib/dates";
import { takenNights } from "@/lib/server/availability";
import { MAX_NIGHTS } from "@/lib/server/bookings";
import { db } from "@/lib/server/db";
import { loadContentRecord } from "@/lib/server/content";
import { bad, handle } from "@/lib/server/http";

/**
 * GET /api/availability?suite=tulum[&from=YYYY-MM-DD&to=YYYY-MM-DD] → { taken: ["2026-12-19", ...] }
 * GET /api/availability?from=…&to=… (no suite) → { soldOut: ["tulum", ...] }: suites with any night
 * taken between check-in (from) and check-out (to), for the booking page's suite list.
 */
export const GET = handle(async (req: NextRequest) => {
  const p = req.nextUrl.searchParams;
  const slug = p.get("suite") ?? "";
  const content = await loadContentRecord();
  if (!slug) {
    const from = p.get("from"), to = p.get("to");
    if (!isISODate(from) || !isISODate(to) || to <= from || to > addDays(from, MAX_NIGHTS)) return bad("Choose check-in and check-out dates.");
    await db();
    const shown = content.suites.filter((s) => !s.hidden);
    const taken = await Promise.all(shown.map(async (s) => ((await takenNights(s.slug, from, to)).size ? s.slug : null)));
    return Response.json({ from, to, soldOut: taken.filter(Boolean) }, { headers: { "Cache-Control": "no-store" } });
  }
  const suite = content.suites.find((s) => s.slug === slug);
  if (!suite) return bad("Unknown suite.");
  const from = isISODate(p.get("from")) ? (p.get("from") as string) : todayIST();
  const to = isISODate(p.get("to")) ? (p.get("to") as string) : addDays(from, 400);
  await db();
  const taken = await takenNights(suite.slug, from, to);
  return Response.json({ suite: suite.slug, from, to, taken: [...taken].sort() }, { headers: { "Cache-Control": "no-store" } });
});
