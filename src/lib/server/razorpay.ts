import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay online payments, through its REST API (no SDK needed).
 * Keys come from RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET; the secret never leaves the server.
 */
const API = "https://api.razorpay.com/v1";

export const razorpayKeyId = () => (process.env.RAZORPAY_KEY_ID ?? "").trim();
const secret = () => (process.env.RAZORPAY_KEY_SECRET ?? "").trim();
/** Online payment is switched on once both keys are set. */
export const razorpayEnabled = () => Boolean(razorpayKeyId() && secret());

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(API + path, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: "Basic " + Buffer.from(`${razorpayKeyId()}:${secret()}`).toString("base64"),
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

/** A Razorpay order for the amount in rupees (sent in paise). */
export const createOrder = (rupees: number, receipt: string, notes: Record<string, string>) =>
  call<RazorpayOrder>("/orders", { method: "POST", body: { amount: Math.round(rupees * 100), currency: "INR", receipt, notes } });

export const getPayment = (id: string) => call<RazorpayPayment>(`/payments/${encodeURIComponent(id)}`);
const orderPayments = (orderId: string) => call<{ items: RazorpayPayment[] }>(`/orders/${encodeURIComponent(orderId)}/payments`);
const capture = (p: RazorpayPayment) =>
  call<RazorpayPayment>(`/payments/${encodeURIComponent(p.id)}/capture`, { method: "POST", body: { amount: p.amount, currency: "INR" } });

/** Checkout's proof that the payment is genuine: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function signatureValid(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", secret()).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * The payment that settles an order, if any: captured, or authorized (then captured here, in case
 * the account doesn't capture automatically). Null when nothing was paid.
 */
export async function settledPayment(orderId: string, paymentId?: string) {
  const payments = paymentId ? [await getPayment(paymentId)] : (await orderPayments(orderId)).items;
  for (const p of payments) {
    if (p.order_id !== orderId) continue;
    if (p.status === "captured") return p;
    if (p.status === "authorized") return capture(p);
  }
  return null;
}
