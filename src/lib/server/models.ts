import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const BOOKING_STATUSES = ["pending", "confirmed", "checked_in", "checked_out", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
/** Statuses that occupy the suite's nights. Cancelled and checked-out stays free them. */
export const HOLDING: BookingStatus[] = ["pending", "confirmed", "checked_in"];
/** Where a booking came from. "admin" is kept for bookings added before sources were tracked. */
export const BOOKING_SOURCES = ["website", "phone", "whatsapp", "instagram", "facebook", "google", "walk-in", "referral", "other", "admin"] as const;
export const PAYMENT_MODES = ["", "cash", "upi", "card", "bank-transfer", "online", "other"] as const;
export const PAYMENT_STATES = ["created", "paid", "expired"] as const;

const bookingSchema = new Schema(
  {
    ref: { type: String, required: true, unique: true },
    suite: { type: String, required: true, index: true }, // suite slug
    checkIn: { type: String, required: true, index: true }, // YYYY-MM-DD
    checkOut: { type: String, required: true, index: true }, // YYYY-MM-DD (morning of departure)
    nights: { type: Number, required: true },
    guests: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    addons: { type: [String], default: [] },
    notes: { type: String, trim: true },
    adminNotes: { type: String, trim: true },
    occasion: { type: String, trim: true },
    // Price settings the admin can change; empty means the suite's usual price and GST
    rate: Number, // every night at this price
    taxRate: Number, // GST %
    discount: { type: Number, default: 0 },
    convenienceFee: { type: Number, default: 0 },
    // Extra-guest charge per night (before GST) when more guests stay than the price covers
    extraGuestFee: Number,
    amount: {
      stay: Number,
      extraGuests: Number,
      discount: Number,
      stayGst: Number,
      addons: Number,
      convenienceFee: Number,
      total: Number,
    },
    amountPaid: { type: Number, default: 0 },
    paymentMode: { type: String, enum: PAYMENT_MODES, default: "" },
    // Online payment for website bookings (Razorpay); the nights are held until holdUntil
    payment: {
      provider: String,
      account: String, // which Razorpay account took it: a location id, or "" for the default
      orderId: { type: String, index: true },
      paymentId: String,
      method: String, // upi, card, netbanking, wallet…
      status: { type: String, enum: PAYMENT_STATES },
      holdUntil: Date,
      paidAt: Date,
    },
    status: { type: String, enum: BOOKING_STATUSES, default: "pending", index: true },
    source: { type: String, enum: BOOKING_SOURCES, default: "website" },
    // Invoice: numbered once, the first time one is made (PREFIX-YYYY-0001)
    invoiceNo: { type: String, sparse: true, unique: true },
    invoiceDate: Date,
    confirmationEmailAt: Date, // when the confirmation email last went to the guest
    // Guest's government ID for check-in (Aadhaar, PAN, Voter ID…). The files are private (IdDoc):
    // only signed-in admins open them.
    idProof: {
      kind: String, // aadhaar | pan | voter | driving | passport
      docs: { type: [Schema.Types.ObjectId], default: undefined },
      status: { type: String, enum: ["", "uploaded", "verified", "rejected"] },
      note: String, // e.g. why it was rejected
      checkedAt: Date,
      checkedBy: String,
    },
    confirmedAt: Date,
    checkedInAt: Date,
    checkedOutAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true },
);

const blockSchema = new Schema(
  {
    suite: { type: String, required: true, index: true },
    from: { type: String, required: true }, // first blocked night
    to: { type: String, required: true }, // day after the last blocked night
    reason: { type: String, trim: true, default: "Blocked" },
  },
  { timestamps: true },
);

/** A night with a different price from the suite's usual one (set from Calendar → Prices). */
const priceSchema = new Schema(
  {
    suite: { type: String, required: true },
    date: { type: String, required: true }, // the night, YYYY-MM-DD
    price: { type: Number, required: true },
  },
  { timestamps: true },
);
priceSchema.index({ suite: 1, date: 1 }, { unique: true });

const adminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, trim: true, default: "Admin" },
    passwordHash: { type: String, required: true },
    lastLoginAt: Date, // this sign-in
    previousLoginAt: Date, // the one before, shown as "last signed in"
  },
  { timestamps: true },
);

/** Running numbers, e.g. the invoice sequence per year (`_id: "invoice-2026"`). */
const counterSchema = new Schema({ _id: { type: String }, seq: { type: Number, default: 0 } });
export const Counter =
  (mongoose.models.Counter as Model<InferSchemaType<typeof counterSchema>>) || mongoose.model("Counter", counterSchema);

/** Editable website content: one document (`_id: "site"`); each section replaces the default from lib/site.ts once saved. */
const contentSchema = new Schema(
  {
    _id: { type: String },
    suites: { type: Schema.Types.Mixed },
    addons: { type: Schema.Types.Mixed },
    gallery: { type: Schema.Types.Mixed },
    settings: { type: Schema.Types.Mixed },
  },
  { timestamps: true, minimize: false },
);

/** Photos uploaded from the admin panel, served at /api/media/<id>. */
const mediaSchema = new Schema(
  {
    data: { type: Buffer, required: true },
    type: { type: String, required: true },
    size: { type: Number, required: true },
    name: { type: String, trim: true },
  },
  { timestamps: true },
);

/**
 * Government ID documents (photos or PDF: Aadhaar, PAN, Voter ID…). Never public. An upload not yet attached to a
 * booking (the guest is still filling the form) is deleted by MongoDB after expireAt.
 */
const idDocSchema = new Schema(
  {
    data: { type: Buffer, required: true },
    type: { type: String, required: true },
    size: { type: Number, required: true },
    side: { type: String, enum: ["front", "back", "other"], default: "front" },
    booking: { type: Schema.Types.ObjectId, index: true, default: null },
    expireAt: { type: Date, expires: 0 },
  },
  { timestamps: true },
);

export type BookingDoc =InferSchemaType<typeof bookingSchema> & { _id: mongoose.Types.ObjectId };
export type BlockDoc = InferSchemaType<typeof blockSchema> & { _id: mongoose.Types.ObjectId };

// Avoid "OverwriteModelError" on hot reload
export const Booking = (mongoose.models.Booking as Model<InferSchemaType<typeof bookingSchema>>) || mongoose.model("Booking", bookingSchema);
export const Block = (mongoose.models.Block as Model<InferSchemaType<typeof blockSchema>>) || mongoose.model("Block", blockSchema);
export const PriceNight =
  (mongoose.models.PriceNight as Model<InferSchemaType<typeof priceSchema>>) || mongoose.model("PriceNight", priceSchema);
export const Admin = (mongoose.models.Admin as Model<InferSchemaType<typeof adminSchema>>) || mongoose.model("Admin", adminSchema);
export const ContentDoc =
  (mongoose.models.Content as Model<InferSchemaType<typeof contentSchema>>) || mongoose.model("Content", contentSchema);
export const IdDoc = (mongoose.models.IdDoc as Model<InferSchemaType<typeof idDocSchema>>) || mongoose.model("IdDoc", idDocSchema);
export const Media = (mongoose.models.Media as Model<InferSchemaType<typeof mediaSchema>>) || mongoose.model("Media", mediaSchema);
