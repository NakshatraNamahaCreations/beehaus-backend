import type { NextRequest } from "next/server";
import { addDays, isISODate, todayIST } from "@/lib/dates";
import { loadContentRecord } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { priceOverrides } from "@/lib/server/prices";

/** GET /api/prices?suite=tulum[&from=&to=] → { usual, gst, special: { "2026-12-31": 14000 } } for the website's price */
export const GET = handle(async (req: NextRequest) => {
  const p = req.nextUrl.searchParams;
  const suite = (await loadContentRecord()).suites.find((s) => s.slug === (p.get("suite") ?? "") && !s.hidden);
  if (!suite) return bad("Unknown suite.");
  const from = isISODate(p.get("from")) ? (p.get("from") as string) : todayIST();
  const to = isISODate(p.get("to")) ? (p.get("to") as string) : addDays(from, 400);
  await db();
  const special = await priceOverrides(suite.slug, from, to);
  return Response.json(
    { suite: suite.slug, usual: suite.price, gst: suite.gst, special: Object.fromEntries(special) },
    { headers: { "Cache-Control": "no-store" } },
  );
});
