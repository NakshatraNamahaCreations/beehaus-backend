import nodemailer from "nodemailer";
import { toContent } from "../content";
import { loadContentRecord } from "./content";
import { Booking } from "./models";

// Booking confirmation emails, sent through Gmail (as on Casa Saga).
// SMTP_USER is the Gmail address and SMTP_PASS a Gmail *app password* (Google account →
// Security → 2-Step Verification → App passwords), never the account's normal password.
// MAIL_NOTIFY (optional) gets a copy of every confirmation, e.g. the team's inbox.
// A location can send from its own Gmail: the same names ending in the location id, e.g. for
// "6th-stage" SMTP_USER_6TH_STAGE, SMTP_PASS_6TH_STAGE and MAIL_NOTIFY_6TH_STAGE (the copy goes
// to that location's address when MAIL_NOTIFY_… is not set). Other locations use the default.

const suffix = (account: string) => (account ? "_" + account.toUpperCase().replace(/[^A-Z0-9]+/g, "_") : "");
const env = (name: string, account: string) => process.env[name + suffix(account)] ?? "";
const user = (account = "") => env("SMTP_USER", account).trim();
const pass = (account = "") => env("SMTP_PASS", account).replace(/\s+/g, "");
/** The mail account a location sends from: its own when set, else the default (""). */
const mailAccountFor = (location?: string) => (location && user(location) && pass(location) ? location : "");
const notifyOf = (account: string) => env("MAIL_NOTIFY", account).trim() || (account ? user(account) : "");
/** True once a Gmail address and app password are set (the default, or the location's own). */
export const mailEnabled = (location?: string) => Boolean(user(mailAccountFor(location)) && pass(mailAccountFor(location)));

const transports = new Map<string, nodemailer.Transporter>();
const transporter = (account: string) => {
  let t = transports.get(account);
  if (!t) transports.set(account, (t = nodemailer.createTransport({ service: "gmail", auth: { user: user(account), pass: pass(account) } })));
  return t;
};

type BookingRecord = InstanceType<typeof Booking>;

const SITE = (process.env.PUBLIC_SITE_URL || "https://bhaus.in").replace(/\/$/, "");
const inr = (n?: number | null) => `₹${(Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// The website's dark theme
const C = { bg: "#161513", card: "#1d1b19", line: "#34302b", ink: "#f4ece0", muted: "#b5aa9b", gold: "#d9b36c" };

export async function compose(b: BookingRecord) {
  const content = toContent(await loadContentRecord());
  const { site } = content;
  const suite = content.allSuites.find((s) => s.slug === b.suite);
  const location = suite ? content.locations.find((l) => l.id === suite.location) : undefined;
  const business = content.invoice.businessName || site.name;
  const a = b.amount ?? { stay: 0, stayGst: 0, addons: 0, total: 0 };
  const paid = b.amountPaid ?? 0;
  const balance = Math.max(0, (a.total ?? 0) - paid);
  const addonNames = (b.addons ?? []).map((s) => content.allAddons.find((x) => x.slug === s)?.name ?? s);
  const cancel = content.policies.find((p) => /cancel/i.test(p.label))?.value;
  const status = b.status === "confirmed" || b.status === "checked_in" ? "confirmed" : b.status === "pending" ? "received" : b.status.replace("_", " ");

  const row = (k: string, v: string, strong = false) =>
    `<tr><td style="padding:7px 0;color:${C.muted};font-size:14px">${esc(k)}</td><td style="padding:7px 0;text-align:right;font-size:${strong ? 17 : 14}px;color:${strong ? C.gold : C.ink};font-weight:${strong ? 700 : 400}">${esc(v)}</td></tr>`;
  const bill = [
    row(`Base fee · ${plural(b.nights, "night")}`, inr(a.stay)),
    a.extraGuests ? row("Extra guest", inr(a.extraGuests)) : "",
    a.discount ? row("Offer / discount", `− ${inr(a.discount)}`) : "",
    row(`GST on stay (${b.taxRate ?? suite?.gst ?? 0}%)`, inr(a.stayGst)),
    a.addons ? row(`Add-ons incl. GST${addonNames.length ? ` · ${addonNames.join(", ")}` : ""}`, inr(a.addons)) : "",
    a.convenienceFee ? row("Convenience fee", inr(a.convenienceFee)) : "",
    `<tr><td colspan="2" style="border-top:1px solid ${C.line};padding-top:4px"></td></tr>`,
    row("Total", inr(a.total), true),
    row(b.paymentMode === "online" ? "Paid online" : "Paid", inr(paid)),
    balance > 0 ? row("Balance due at check-in", inr(balance)) : "",
  ].join("");
  const stay = [
    row("Booking ref", b.ref),
    b.invoiceNo ? row("Invoice no", b.invoiceNo) : "",
    row("Suite", suite?.name ?? b.suite),
    location ? row("Location", location.name) : "",
    row("Check-in", `${day(b.checkIn)} · from ${site.checkIn}`),
    row("Check-out", `${day(b.checkOut)} · until ${site.checkOut}`),
    row("Guests", `${b.guests} · ${plural(b.nights, "night")}`),
    b.occasion ? row("Occasion", b.occasion) : "",
  ].join("");

  const html = `<!doctype html><html><body style="margin:0;background:${C.bg};font-family:Helvetica,Arial,sans-serif;color:${C.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:8px 4px 22px;text-align:center">
  <div style="font-family:Georgia,serif;font-size:30px;letter-spacing:6px;color:${C.gold}">${esc(business.toUpperCase())}</div>
  <div style="margin-top:6px;font-size:11px;letter-spacing:3px;color:${C.muted}">LUXURY STAYS · BANGALORE</div>
</td></tr>
<tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:18px;padding:28px 26px">
  <p style="margin:0;font-size:11px;letter-spacing:3px;color:${C.gold}">BOOKING ${esc(status.toUpperCase())}</p>
  <h1 style="margin:10px 0 6px;font-family:Georgia,serif;font-weight:400;font-size:26px;color:${C.ink}">Thank you, ${esc(b.name.split(" ")[0])}</h1>
  <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:${C.muted}">${b.status === "pending" ? "We've received your booking request and will confirm it shortly." : "Your stay is booked. Here is everything you need."}</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${stay}</table>
  <p style="margin:22px 0 4px;font-size:11px;letter-spacing:3px;color:${C.gold}">YOUR BILL</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${bill}</table>
  ${location ? `<p style="margin:22px 0 0;font-size:14px;line-height:1.6;color:${C.muted}">${esc(location.address)}<br><a href="${esc(location.mapsUrl)}" style="color:${C.gold}">Get directions</a></p>` : ""}
  ${b.notes ? `<p style="margin:16px 0 0;font-size:13px;color:${C.muted}">Your requests: ${esc(b.notes)}</p>` : ""}
  ${cancel ? `<p style="margin:16px 0 0;font-size:13px;color:${C.muted}">Cancellation: ${esc(cancel)} · <a href="${SITE}/cancellation-policy" style="color:${C.gold}">policy</a></p>` : ""}
</td></tr>
<tr><td style="padding:22px 8px;text-align:center;font-size:13px;line-height:1.7;color:${C.muted}">
  Questions? Call <a href="tel:${esc(site.phone.replace(/\s/g, ""))}" style="color:${C.gold}">${esc(site.phone)}</a> or <a href="https://wa.me/${esc(site.whatsapp)}" style="color:${C.gold}">WhatsApp us</a>.<br>
  <a href="${SITE}" style="color:${C.muted}">${SITE.replace(/^https?:\/\//, "")}</a>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    `Thank you, ${b.name.split(" ")[0]}. Your booking at ${business} is ${status}.`,
    `Booking ref: ${b.ref}`,
    `Suite: ${suite?.name ?? b.suite}${location ? `, ${location.name}` : ""}`,
    `Check-in: ${day(b.checkIn)} from ${site.checkIn}`,
    `Check-out: ${day(b.checkOut)} until ${site.checkOut}`,
    `Guests: ${b.guests} · ${plural(b.nights, "night")}`,
    `Total: ${inr(a.total)} · Paid: ${inr(paid)}${balance ? ` · Balance: ${inr(balance)}` : ""}`,
    location ? `Directions: ${location.mapsUrl}` : "",
    `Questions? ${site.phone}`,
  ].filter(Boolean).join("\n");

  return { subject: `Your booking ${b.ref} at ${business}${location ? `, ${location.name}` : ""} is ${status}`, html, text, business, locationId: suite?.location ?? "" };
}

/** Email the guest their booking (a copy goes to MAIL_NOTIFY) and note when it was sent. */
export async function sendConfirmation(b: BookingRecord) {
  if (!b.email) throw new Error("This booking has no email address.");
  const m = await compose(b);
  // Sent from the Gmail of the booking's location when it has one (e.g. 6th Stage), else the default
  const account = mailAccountFor(m.locationId);
  if (!user(account) || !pass(account)) throw new Error("Email is not set up on the server (SMTP_USER and SMTP_PASS).");
  const notify = notifyOf(account);
  await transporter(account).sendMail({
    from: { name: m.business, address: user(account) },
    to: b.email,
    bcc: notify || undefined,
    replyTo: notify || user(account),
    subject: m.subject,
    html: m.html,
    text: m.text,
  });
  await Booking.updateOne({ _id: b._id }, { $set: { confirmationEmailAt: new Date() } });
}

/** After an online payment: email the guest once, without holding up the payment if mail fails. */
export async function confirmByEmailOnce(b: BookingRecord) {
  if (!b.email || b.get("confirmationEmailAt")) return;
  try {
    await sendConfirmation(b);
  } catch (err) {
    console.error("[mail] confirmation not sent", b.ref, err);
  }
}
