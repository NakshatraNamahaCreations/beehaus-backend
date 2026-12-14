import { eachNight } from "../dates";
import type { Suite } from "../site";
import { PriceNight } from "./models";

/** Special prices set for a suite within [from, to), by night. */
export async function priceOverrides(suite: string, from: string, to: string) {
  const rows = await PriceNight.find({ suite, date: { $gte: from, $lt: to } }).select("date price").lean();
  return new Map(rows.map((r) => [r.date, r.price]));
}

/** The price of each night of a stay: a fixed rate if given, else the calendar's special price, else the usual price. */
export async function nightlyPrices(suite: Suite, checkIn: string, checkOut: string, rate?: number | null) {
  const nights = eachNight(checkIn, checkOut);
  if (typeof rate === "number" && rate >= 0) return nights.map(() => rate);
  const special = await priceOverrides(suite.slug, checkIn, checkOut);
  return nights.map((n) => special.get(n) ?? suite.price);
}
