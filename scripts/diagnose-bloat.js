// Read-only diagnostic - changes NOTHING in the database.
// Run: node scripts/diagnose-bloat.js
//
// Prints the exact byte size of the Settings document, broken down field by
// field, plus the 5 largest Product documents and which of their fields is
// the heaviest. This tells us exactly what is still bloated instead of
// guessing.
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");

const SettingsSchema = new mongoose.Schema({}, { strict: false, timestamps: true });
const Settings = mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);

const ProductSchema = new mongoose.Schema({}, { strict: false, timestamps: true });
const Product = mongoose.models.Product || mongoose.model("Product", ProductSchema);

function bytesOf(value) {
  return Buffer.byteLength(JSON.stringify(value ?? null));
}

function fmt(n) {
  if (n > 1024 * 1024) return (n / (1024 * 1024)).toFixed(2) + " MB";
  if (n > 1024) return (n / 1024).toFixed(1) + " KB";
  return n + " B";
}

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI .env.local me set nahi hai.");
    process.exit(1);
  }
  // Print which database this script (and therefore the app, if it uses the
  // same .env.local) is actually talking to - to rule out a mismatch.
  const uri = process.env.MONGODB_URI;
  const dbNameMatch = /\/([^/?]+)(\?|$)/.exec(uri.replace(/^mongodb(\+srv)?:\/\/[^@]*@/, ""));
  console.log("Connecting to host:", uri.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@"));
  console.log("Database name:", dbNameMatch ? dbNameMatch[1] : "(default)");

  await mongoose.connect(process.env.MONGODB_URI);

  console.log("\n========== SETTINGS ==========");
  const settings = await Settings.findOne({ key: "main" }).lean();
  if (!settings) {
    console.log("No settings document found.");
  } else {
    const total = bytesOf(settings);
    console.log(`TOTAL settings document size: ${fmt(total)} (${total} bytes)`);
    console.log("\nField-by-field breakdown (sorted biggest first):");
    const sizes = Object.entries(settings)
      .map(([key, value]) => ({ key, size: bytesOf(value) }))
      .sort((a, b) => b.size - a.size);
    for (const { key, size } of sizes) {
      if (size > 500) console.log(`  ${key.padEnd(24)} ${fmt(size)}`);
    }

    if (settings.categoryImages) {
      console.log("\ncategoryImages entries (key -> value length / first 60 chars):");
      const entries = settings.categoryImages instanceof Map
        ? [...settings.categoryImages.entries()]
        : Object.entries(settings.categoryImages);
      for (const [key, value] of entries) {
        const type = typeof value;
        const preview = type === "string" ? value.slice(0, 60) : JSON.stringify(value).slice(0, 60);
        const len = type === "string" ? value.length : JSON.stringify(value).length;
        console.log(`  [${key}] type=${type} length=${len} preview="${preview}..."`);
      }
    }
  }

  console.log("\n========== PRODUCTS ==========");
  const products = await Product.find({}).lean();
  console.log(`Total products in DB: ${products.length}`);
  const withSizes = products
    .map((p) => ({ slug: p.slug, title: p.title, total: bytesOf(p) }))
    .sort((a, b) => b.total - a.total);

  console.log("\nTop 5 biggest product documents:");
  for (const p of withSizes.slice(0, 5)) {
    console.log(`\n  ${p.slug}  ->  ${fmt(p.total)}`);
    const full = products.find((x) => x.slug === p.slug);
    const fieldSizes = Object.entries(full)
      .map(([key, value]) => ({ key, size: bytesOf(value) }))
      .sort((a, b) => b.size - a.size)
      .filter((f) => f.size > 500);
    for (const { key, size } of fieldSizes) {
      console.log(`      ${key.padEnd(20)} ${fmt(size)}`);
    }
  }

  const totalAll = withSizes.reduce((sum, p) => sum + p.total, 0);
  console.log(`\nAverage product size: ${fmt(totalAll / (products.length || 1))}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
