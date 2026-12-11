import mongoose from "mongoose";

// Reuse one connection across hot reloads and requests.
const g = globalThis as unknown as { _beehausDb?: Promise<typeof mongoose> };

export function db() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Add it to .env.local (see .env.example).");
  if (!g._beehausDb) {
    g._beehausDb = mongoose.connect(uri, { dbName: process.env.MONGODB_DB || "beehaus", serverSelectionTimeoutMS: 8000 });
    g._beehausDb.catch(() => (g._beehausDb = undefined)); // allow a retry after a failed connect
  }
  return g._beehausDb;
}
