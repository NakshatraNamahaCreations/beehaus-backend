import type { Addon, Suite } from "./site";

/** Price for a stay: nightly rate × nights + GST, plus celebration add-ons (incl. their GST). */
export function quote(suite: Suite, nights: number, addonSlugs: string[] = [], addonList: Addon[] = []) {
  const stay = suite.price * nights;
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
};

/** The bill for a stay: nights − discount, GST on what's left, then fees. Same sum on the website, API and admin. */
export function bill({ nightly, taxRate, discount = 0, convenienceFee = 0, addons = 0 }: BillInput) {
  const stay = nightly.reduce((a, b) => a + b, 0);
  const off = Math.min(Math.max(0, discount), stay);
  const stayGst = Math.round(((stay - off) * taxRate) / 100);
  const fee = Math.max(0, convenienceFee);
  return { stay, discount: off, stayGst, addons, convenienceFee: fee, total: stay - off + stayGst + addons + fee };
}
