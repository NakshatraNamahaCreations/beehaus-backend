import type { NextRequest } from "next/server";
import { eachNight, isISODate, nightsBetween } from "@/lib/dates";
import { currentAdmin, unauthorized } from "@/lib/server/auth";
import { loadContentRecord } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { bad, handle } from "@/lib/server/http";
import { PriceNight } from "@/lib/server/models";

/** GET /api/admin/prices?from=&to= → special prices for every suite in [from, to) */
export const GET = handle(async (req: NextRequest) => {
  if (!(await currentAdmin())) return unauthorized();
  const p = req.nextUrl.searchParams;
  const from = p.get("from"), to = p.get("to");
  if (!isISODate(from) || !isISODate(to)) return bad("Choose a date range.");
  await db();
  const rows = await PriceNight.find({ date: { $gte: from, $lt: to } }).select("suite date price").sort({ date: 1 }).lean();
  return Response.json({ prices: rows.map((r) => ({ suite: r.suite, date: r.date, price: r.price })) });
});

/**
 * PUT /api/admin/prices { suites: [slug], from, to, days?: [0-6], price | null }
 * Sets the price of every chosen night (to is exclusive); price null puts the nights back to the usual price.
 */
export const PUT = handle(async (req: Request) => {
  if (!(await currentAdmin())) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const all = (await loadContentRecord()).suites.map((s) => s.slug);
  const suites: string[] = Array.isArray(body.suites) ? body.suites.filter((s: unknown) => typeof s === "string" && all.includes(s)) : [];
  if (!suites.length) return bad("Tick at least one suite or flat.");
  if (!isISODate(body.from) || !isISODate(body.to) || body.to <= body.from) return bad("Choose the first and last night.");
  if (nightsBetween(body.from, body.to) > 400) return bad("Choose up to a year of nights at a time.");
  const days: number[] | null = Array.isArray(body.days) && body.days.length ? body.days.map(Number) : null;
  const nights = eachNight(body.from, body.to).filter((d) => !days || days.includes(new Date(d + "T00:00:00Z").getUTCDay()));
  if (!nights.length) return bad("None of the picked nights fall on the chosen days.");

  const reset = body.price === null || body.price === "";
  const price = Number(body.price);
  if (!reset && !(Number.isFinite(price) && price >= 0 && price <= 1_000_000)) return bad("Enter the nightly price.");

  await db();
  if (reset) {
    await PriceNight.deleteMany({ suite: { $in: suites }, date: { $in: nights } });
  } else {
    await PriceNight.bulkWrite(
      suites.flatMap((suite) =>
        nights.map((date) => ({ updateOne: { filter: { suite, date }, update: { $set: { price: Math.round(price) } }, upsert: true } })),
      ),
    );
  }
  return Response.json({ ok: true, nights: nights.length, suites: suites.length });
});
