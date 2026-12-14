// Run once after setting up MONGODB_URI in .env.local:
//   node scripts/seed.js
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");

const SettingsSchema = new mongoose.Schema({}, { strict: false, timestamps: true });
const Settings = mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);

const POLICIES = require("../lib/defaultPolicies.json");

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI .env.local me set nahi hai. Pehle .env.example ko .env.local me copy karein.");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);

  const existing = await Settings.findOne({ key: "main" });
  if (existing) {
    console.log("Settings pehle se maujood hain, kuch nahi kiya.");
  } else {
    await Settings.create({
      key: "main",
      siteName: "Flexo Kart",
      tagline: "Wholesale Supply, Made Easy",
      policies: POLICIES,
    });
    console.log("✅ Default settings + policies ban gayi.");
  }

  console.log("\nAdmin panel login: .env.local me ADMIN_EMAIL / ADMIN_PASSWORD se login karein.");
  console.log("Admin URL: /admin/login");
  console.log("Languages (English + Hindi) pehli website visit par khud-ba-khud ban jayengi.\n");

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
