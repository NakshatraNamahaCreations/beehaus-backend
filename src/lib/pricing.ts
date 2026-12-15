import { extraGuestCharge, type Addon, type Suite } from "./site";

/** Price for a stay: (nightly rate + any extra-guest charge) × nights + GST, plus celebration add-ons (incl. their GST). */
export function quote(suite: Suite, nights: number, addonSlugs: string[] = [], addonList: Addon[] = [], guests = 0) {
  const stay = suite.price * nights + extraGuestCharge(suite, guests) * nights;
  const stayGst = Math.round((stay * suite.gst) / 100);
  const extras = addonSlugs.reduce((sum, slug) => {
    const a = addonList.find((x) => x.slug === slug);
    return a ? sum + Math.round(a.price * (1 + a.gst / 100)) : sum;
  }, 0);
  return { stay, stayGst, addons: extras, total: stay + stayGst + extras };
}

export type BillInput = {
  nightly: number[]; // the price of each night
  taxRate: number; // GST %
  discount?: number;
  convenienceFee?: number;
  addons?: number; // add-ons incl. GST (older bookings only)
  extraGuests?: number; // extra-guest charge for the whole stay, before GST
};

/** The bill for a stay: nights − discount, GST on what's left, then fees. Same sum on the website, API and admin. */
export function bill({ nightly, taxRate, discount = 0, convenienceFee = 0, addons = 0, extraGuests = 0 }: BillInput) {
  const stay = nightly.reduce((a, b) => a + b, 0);
  const extra = Math.max(0, extraGuests);
  const off = Math.min(Math.max(0, discount), stay + extra);
  const stayGst = Math.round(((stay + extra - off) * taxRate) / 100);
  const fee = Math.max(0, convenienceFee);
  return { stay, extraGuests: extra, discount: off, stayGst, addons, convenienceFee: fee, total: stay + extra - off + stayGst + addons + fee };
}

/** Convenience fee settings (Admin → Settings → Invoices & pricing). Website bookings only. */
export type FeeSettings = { convenienceFee?: number; convenienceFeeType?: "fixed" | "percent" };
/** The convenience fee on a total after GST: a % of it, or a fixed amount. It is not taxed. */
export function convenienceFeeFor(subtotal: number, f?: FeeSettings) {
  const v = Math.max(0, Number(f?.convenienceFee) || 0);
  return Math.round(f?.convenienceFeeType === "percent" ? (subtotal * Math.min(v, 100)) / 100 : v);
}
