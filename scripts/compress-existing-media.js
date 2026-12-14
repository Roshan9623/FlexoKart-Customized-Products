// Run once to shrink images that were uploaded BEFORE automatic compression
// was added to the upload route (app/api/admin/upload/route.js):
//   node scripts/compress-existing-media.js
//
// These are the large product/category photos that were making pages feel
// slow to load (large files every visitor's browser has to download).
// Each Media document keeps its same _id, so every /api/media/{id} link
// already saved on Settings/Products keeps working - nothing else needs to
// change.
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");
const sharp = require("sharp");

const MediaSchema = new mongoose.Schema({ data: Buffer, mimeType: String, fileName: String }, { strict: false, timestamps: true });
const Media = mongoose.models.Media || mongoose.model("Media", MediaSchema);

const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 82;
// Not worth re-compressing something already tiny.
const SKIP_UNDER_BYTES = 80 * 1024; // 80KB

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
  await mongoose.connect(process.env.MONGODB_URI);

  const docs = await Media.find({
    mimeType: { $regex: "^image/", $ne: "image/svg+xml" },
  }).lean();

  console.log(`Found ${docs.length} image(s) in the Media collection.`);

  let totalBefore = 0;
  let totalAfter = 0;
  let shrunk = 0;

  for (const doc of docs) {
    const original = doc.data?.buffer ? Buffer.from(doc.data.buffer) : Buffer.from(doc.data);
    if (original.length < SKIP_UNDER_BYTES) {
      totalBefore += original.length;
      totalAfter += original.length;
      continue;
    }
    try {
      const compressed = await sharp(original)
        .rotate()
        .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer();

      totalBefore += original.length;
      if (compressed.length < original.length) {
        await Media.collection.updateOne(
          { _id: doc._id },
          { $set: { data: compressed, mimeType: "image/webp" } }
        );
        totalAfter += compressed.length;
        shrunk++;
        console.log(
          `  ${doc.fileName || doc._id}: ${fmt(original.length)} -> ${fmt(compressed.length)}`
        );
      } else {
        totalAfter += original.length;
      }
    } catch (err) {
      console.log(`  Skipped ${doc.fileName || doc._id} (could not process: ${err.message})`);
      totalBefore += original.length;
      totalAfter += original.length;
    }
  }

  console.log(`\n✅ Done. ${shrunk} image(s) compressed.`);
  console.log(`Total size: ${fmt(totalBefore)} -> ${fmt(totalAfter)}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
