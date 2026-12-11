// Create (or reset the password of) an admin login for the Bee Haus admin panel.
//
// Usage (reads MONGODB_URI from .env.local):
//   node --env-file=.env.local scripts/create-admin.mjs you@example.com "a-strong-password" "Your Name"
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const [email, password, name = "Admin"] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin.mjs <email> "<password>" ["Name"]');
  process.exit(1);
}
if (password.length < 10) {
  console.error("Please use a password of at least 10 characters.");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set. Add it to .env.local first.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || "beehaus" });
const Admin =
  mongoose.models.Admin ||
  mongoose.model(
    "Admin",
    new mongoose.Schema(
      { email: { type: String, unique: true, lowercase: true, trim: true }, name: String, passwordHash: String },
      { timestamps: true },
    ),
  );
const passwordHash = await bcrypt.hash(password, 12);
const existing = await Admin.findOneAndUpdate(
  { email: email.toLowerCase().trim() },
  { $set: { passwordHash, name } },
  { upsert: true, returnDocument: "before" },
);
console.log(existing ? `Updated password for ${email}` : `Created admin ${email}`);
await mongoose.disconnect();
