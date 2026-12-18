import { isValidObjectId, type Types } from "mongoose";
import { IdDoc } from "./models";

/** Government ID a guest can give (stored as the key). */
export const ID_KINDS: Record<string, string> = {
  aadhaar: "Aadhaar card",
  pan: "PAN card",
  voter: "Voter ID",
  driving: "Driving licence",
  passport: "Passport",
};
/** A known ID kind, or "" */
export const idKind = (v: unknown) => (typeof v === "string" && ID_KINDS[v] ? v : "");

/** Government ID uploads: photos or a PDF. */
export const ID_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
export const ID_MAX_BYTES = 5 * 1024 * 1024;
export const ID_SIDES = ["front", "back", "other"] as const;
export type IdSide = (typeof ID_SIDES)[number];
/** How long an upload waits for its booking before it is deleted (the guest abandoned the form). */
const UNATTACHED_HOURS = 3;

/** Check an uploaded file; returns an error message or "". */
export function idFileError(file: unknown) {
  if (!(file instanceof File)) return "Choose a photo or PDF of your government ID.";
  if (!ID_TYPES[file.type]) return "Please upload a photo (JPG, PNG) or a PDF of your ID.";
  if (file.size > ID_MAX_BYTES) return "That file is too large. Please use one under 5 MB.";
  if (file.size < 1024) return "That file looks empty. Please choose another.";
  return "";
}

/** Save an ID file. Without a booking it waits a few hours to be attached, then is deleted. */
export async function saveIdFile(file: File, side: string, booking?: Types.ObjectId) {
  return IdDoc.create({
    data: Buffer.from(await file.arrayBuffer()),
    type: file.type,
    size: file.size,
    side: ((ID_SIDES as readonly string[]).includes(side) ? side : "front") as IdSide,
    booking: booking ?? null,
    expireAt: booking ? undefined : new Date(Date.now() + UNATTACHED_HOURS * 3600_000),
  });
}

/** The guest's uploads for a new booking: valid, existing and not used by another booking. */
export async function freeIdDocs(input: unknown) {
  const ids = [...new Set(Array.isArray(input) ? input.filter((x): x is string => typeof x === "string" && isValidObjectId(x)) : [])].slice(0, 4);
  if (!ids.length) return [];
  const found = await IdDoc.find({ _id: { $in: ids }, booking: null }).select("_id").lean();
  return found.map((d) => d._id);
}

/** Tie uploads to their booking for good (they no longer expire). */
export const attachIdDocs = (ids: Types.ObjectId[], booking: Types.ObjectId) =>
  ids.length ? IdDoc.updateMany({ _id: { $in: ids }, booking: null }, { $set: { booking }, $unset: { expireAt: 1 } }) : null;

/** Delete a booking's ID files (the booking was deleted, or its payment never started). */
export const deleteIdDocs = (booking: Types.ObjectId) => IdDoc.deleteMany({ booking });
