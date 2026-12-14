// Run once after updating to this version, if you had already uploaded
// images (hero slides, category images, logo, product images) before this
// fix existed:
//   node scripts/migrate-embedded-media.js
//
// It finds any old base64 "data:" URIs still embedded directly in your
// Settings or Product documents, moves each one into its own small Media
// document, and replaces the embedded string with a short /api/media/{id}
// reference - exactly what new uploads do automatically now. This is what
// fixes an already-bloated Settings document (the cause of the "everything
// is suddenly very slow" + "items over 2MB can not be cached" errors).
//
// NOTE: this writes with collection.updateOne({...}, { $set: {...} })
// directly through the native MongoDB driver, not doc.save(). An earlier
// version of this script used doc.save() on a loose/strict:false Mongoose
// document, which reported success but silently did not persist changes
// to Mixed-typed paths like categoryImages - updateOne avoids that
// ambiguity entirely and is guaranteed to write exactly what we pass it.
require("dotenv").config({ path: ".env.local" });
const mongoose = require("mongoose");

const MediaSchema = new mongoose.Schema({ data: Buffer, mimeType: String, fileName: String }, { timestamps: true });
const Media = mongoose.models.Media || mongoose.model("Media", MediaSchema);

const SettingsSchema = new mongoose.Schema({}, { strict: false, timestamps: true });
const Settings = mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);

const ProductSchema = new mongoose.Schema({}, { strict: false, timestamps: true });
const Product = mongoose.models.Product || mongoose.model("Product", ProductSchema);

async function migrateDataUri(dataUri) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUri);
  if (!match) return null;
  const [, mimeType, base64] = match;
  const media = await Media.create({ data: Buffer.from(base64, "base64"), mimeType, fileName: "" });
  return `/api/media/${media._id}`;
}

// Some fields (product/policy descriptions) are free-form HTML where an
// admin may have pasted a data: image in the middle of the text (e.g.
// "<p>...</p><img src=\"data:image/png;base64,AAAA...\">"), not as the
// field's entire value. This finds every data: URI *anywhere* inside a
// string - however many - and swaps each one out for its /api/media/{id}
// link in place, leaving the rest of the HTML untouched.
const INLINE_DATA_URI_RE = /data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/g;

async function migrateInlineDataUris(text) {
  if (typeof text !== "string" || !text.includes("data:")) return { text, count: 0 };
  let count = 0;
  const matches = [...text.matchAll(INLINE_DATA_URI_RE)];
  let result = text;
  for (const m of matches) {
    const [full, mimeType, base64] = m;
    const media = await Media.create({ data: Buffer.from(base64, "base64"), mimeType, fileName: "" });
    result = result.replace(full, `/api/media/${media._id}`);
    count++;
  }
  return { text: result, count };
}

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI .env.local me set nahi hai.");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);

  let converted = 0;

  // --- Settings: logoUrl, faviconUrl, heroSlides[].imageUrl,
  // categoryImages{}, bannerImages[], policies{} ---
  const settings = await Settings.findOne({ key: "main" }).lean();
  if (settings) {
    const set = {}; // built up as a plain object, written via one updateOne at the end

    for (const field of ["logoUrl", "faviconUrl"]) {
      if (settings[field]?.startsWith("data:")) {
        const url = await migrateDataUri(settings[field]);
        if (url) {
          set[field] = url;
          converted++;
        }
      }
    }

    if (Array.isArray(settings.heroSlides)) {
      const slides = settings.heroSlides.map((s) => ({ ...s }));
      let slidesChanged = false;
      for (const slide of slides) {
        if (slide.imageUrl?.startsWith("data:")) {
          const url = await migrateDataUri(slide.imageUrl);
          if (url) {
            slide.imageUrl = url;
            converted++;
            slidesChanged = true;
          }
        }
      }
      if (slidesChanged) set.heroSlides = slides;
    }

    if (settings.categoryImages) {
      const catImages = settings.categoryImages instanceof Map
        ? Object.fromEntries(settings.categoryImages)
        : { ...settings.categoryImages };
      let catChanged = false;
      for (const key of Object.keys(catImages)) {
        if (typeof catImages[key] === "string" && catImages[key].startsWith("data:")) {
          const url = await migrateDataUri(catImages[key]);
          if (url) {
            catImages[key] = url;
            converted++;
            catChanged = true;
          }
        }
      }
      if (catChanged) set.categoryImages = catImages;
    }

    if (Array.isArray(settings.bannerImages)) {
      const banners = [...settings.bannerImages];
      let bannersChanged = false;
      for (let i = 0; i < banners.length; i++) {
        if (banners[i]?.startsWith("data:")) {
          const url = await migrateDataUri(banners[i]);
          if (url) {
            banners[i] = url;
            converted++;
            bannersChanged = true;
          }
        }
      }
      if (bannersChanged) set.bannerImages = banners;
    }

    if (settings.policies) {
      const policies = { ...settings.policies };
      let policiesChanged = false;
      for (const field of ["privacy", "terms", "shipping", "refund", "contact"]) {
        const { text, count } = await migrateInlineDataUris(policies[field]);
        if (count > 0) {
          policies[field] = text;
          converted += count;
          policiesChanged = true;
        }
      }
      if (policiesChanged) set.policies = policies;
    }

    if (Object.keys(set).length > 0) {
      await Settings.collection.updateOne({ key: "main" }, { $set: set });
      const verify = await Settings.findOne({ key: "main" }).lean();
      const verifySize = Buffer.byteLength(JSON.stringify(verify));
      console.log(`  Settings updated. Document size now: ${verifySize} bytes.`);
    } else {
      console.log("  Settings: nothing to migrate.");
    }
  }

  // --- Products: images[], digitalFileUrl, description, seoDescription ---
  // Every product is checked here (not just ones matching a "starts with
  // data:" filter) because description/seoDescription can have a data: URI
  // buried in the middle of pasted HTML, which that kind of filter misses.
  const products = await Product.find({}).lean();
  for (const product of products) {
    const set = {};

    if (Array.isArray(product.images)) {
      const images = [...product.images];
      let imagesChanged = false;
      for (let i = 0; i < images.length; i++) {
        if (images[i]?.startsWith("data:")) {
          const url = await migrateDataUri(images[i]);
          if (url) {
            images[i] = url;
            converted++;
            imagesChanged = true;
          }
        }
      }
      if (imagesChanged) set.images = images;
    }

    if (product.digitalFileUrl?.startsWith("data:")) {
      const url = await migrateDataUri(product.digitalFileUrl);
      if (url) {
        set.digitalFileUrl = url;
        converted++;
      }
    }

    for (const field of ["description", "seoDescription"]) {
      const { text, count } = await migrateInlineDataUris(product[field]);
      if (count > 0) {
        set[field] = text;
        converted += count;
      }
    }

    if (Object.keys(set).length > 0) {
      await Product.collection.updateOne({ _id: product._id }, { $set: set });
    }
  }

  console.log(`✅ Done. ${converted} embedded file(s) moved out into the Media collection.`);
  console.log("Settings aur Products ab chhote/fast honge.");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
