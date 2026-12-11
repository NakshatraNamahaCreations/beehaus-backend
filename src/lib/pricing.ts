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
