import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay online payments, through its REST API (no SDK needed). The secret never leaves the server.
 *
 * Accounts: RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are the default (Bee Haus) account. A location can
 * take its payments into its own Razorpay account with keys named after it, e.g. for "6th-stage":
 * RAZORPAY_KEY_ID_6TH_STAGE and RAZORPAY_KEY_SECRET_6TH_STAGE. Each booking stores the account its
 * order was made in (`payment.account`: the location id, or "" for the default), so it is always
 * checked against the right one.
 */
const API = "https://api.razorpay.com/v1";

/** "6th-stage" → "_6TH_STAGE"; "" → "" */
const suffix = (account: string) => (account ? "_" + account.toUpperCase().replace(/[^A-Z0-9]+/g, "_") : "");
const env = (name: string, account: string) => (process.env[name + suffix(account)] ?? "").trim();
const keys = (account: string) => ({ keyId: env("RAZORPAY_KEY_ID", account), secret: env("RAZORPAY_KEY_SECRET", account) });
const hasKeys = (account: string) => {
  const k = keys(account);
  return Boolean(k.keyId && k.secret);
};

/** The account a location's bookings are paid into: its own when set, else the default ("" ). */
export const accountFor = (location?: string) => (location && hasKeys(location) ? location : "");
/** Online payment works for a location once it (or the default account) has both keys. */
export const razorpayEnabledFor = (location?: string) => hasKeys(accountFor(location));
/** Any account set up at all (for the payment checks that run across every booking). */
export const razorpayEnabled = () => hasKeys("") || Object.keys(process.env).some((k) => k.startsWith("RAZORPAY_KEY_ID_") && hasKeys(k.slice(16).toLowerCase().replace(/_/g, "-")));
export const razorpayKeyId = (account = "") => keys(account).keyId;

async function call<T>(account: string, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const k = keys(account);
  const res = await fetch(API + path, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: "Basic " + Buffer.from(`${k.keyId}:${k.secret}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) throw new Error(`Razorpay ${path}: ${res.status} ${data.error?.description ?? ""}`.trim());
  return data;
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };
export type RazorpayPayment = { id: string; order_id: string; amount: number; status: string; method?: string };

/** A Razorpay order for the amount in rupees (sent in paise), in the given account. */
export const createOrder = (account: string, rupees: number, receipt: string, notes: Record<string, string>) =>
  call<RazorpayOrder>(account, "/orders", { method: "POST", body: { amount: Math.round(rupees * 100), currency: "INR", receipt, notes } });

const getPayment = (account: string, id: string) => call<RazorpayPayment>(account, `/payments/${encodeURIComponent(id)}`);
const orderPayments = (account: string, orderId: string) => call<{ items: RazorpayPayment[] }>(account, `/orders/${encodeURIComponent(orderId)}/payments`);
const capture = (account: string, p: RazorpayPayment) =>
  call<RazorpayPayment>(account, `/payments/${encodeURIComponent(p.id)}/capture`, { method: "POST", body: { amount: p.amount, currency: "INR" } });

/** Checkout's proof that the payment is genuine: HMAC-SHA256 of "order_id|payment_id" with the account's key secret. */
export function signatureValid(account: string, orderId: string, paymentId: string, signature: string) {
  const secret = keys(account).secret;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The payment that settles an order, if any: captured, or authorized (then captured here, in case
 * the account doesn't capture automatically). Null when nothing was paid.
 */
export async function settledPayment(account: string, orderId: string, paymentId?: string) {
  const payments = paymentId ? [await getPayment(account, paymentId)] : (await orderPayments(account, orderId)).items;
  for (const p of payments) {
    if (p.order_id !== orderId) continue;
    if (p.status === "captured") return p;
    if (p.status === "authorized") return capture(account, p);
  }
  return null;
}
