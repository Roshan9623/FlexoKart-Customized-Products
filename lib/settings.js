import Settings from "./models/Settings";

// Every route that reads Settings should use this instead of Settings.findOne()
// directly — it guarantees a document always exists (auto-creates defaults on
// first ever call), so the site works even if the admin forgets to run the
// seed script.
export async function getOrCreateSettings(lean = true) {
  let settings = await Settings.findOne({ key: "main" });
  if (!settings) {
    settings = await Settings.create({ key: "main" });
  }
  if (!lean) return settings;

  // flattenMaps: true is required so Map fields (like categoryImages) come
  // out as plain JSON-serializable objects instead of silently turning into
  // "{}" when sent through NextResponse.json().
  //
  // The JSON.parse(JSON.stringify(...)) round-trip on top is NOT redundant:
  // .toObject() alone still leaves nested subdocument _id fields (e.g. each
  // entry in heroSlides) as real Mongoose/BSON ObjectId instances, not
  // plain strings. Passing those straight into a Client Component prop
  // crashes with "Only plain objects can be passed to Client Components...
  // Objects with toJSON methods are not supported" - ObjectId has exactly
  // that kind of custom toJSON(). The round-trip forces every value through
  // its toJSON()/toString(), guaranteeing a fully plain, safe object tree
  // regardless of how deeply nested the array/subdocument is.
  return JSON.parse(JSON.stringify(settings.toObject({ flattenMaps: true })));
}

// IMPORTANT: use this (never the full settings doc) anywhere the result can
// reach the browser — API JSON responses or props passed into a Client
// Component. The full doc contains secrets (Google Drive service account
// private key) that must never leave the server.
export async function getPublicSettings() {
  const settings = await getOrCreateSettings();
  const {
    siteName,
    tagline,
    logoUrl,
    faviconUrl,
    bannerImages,
    themeColor,
    heroSlides,
    homeSections,
    categoryImages,
    showRequestProductCta,
    whatsappNumber,
    socialLinks,
    showReviews,
    showRatingsDefault,
    showRatingNumber,
    showCouponField,
    showEstimatedDelivery,
    estimatedDeliveryDaysMin,
    estimatedDeliveryDaysMax,
    freeShipping,
    shippingFee,
    prepaidDiscountAmount,
    badges,
    announcementBar,
    adsenseClientId,
    policies,
    theme,
    b2b,
    testimonials,
    features,
    inventory,
    heroConfig,
  } = settings;

  return {
    siteName,
    tagline,
    logoUrl,
    faviconUrl,
    bannerImages,
    themeColor,
    heroSlides,
    homeSections,
    categoryImages,
    showRequestProductCta,
    whatsappNumber,
    socialLinks,
    showReviews,
    showRatingsDefault,
    showRatingNumber,
    showCouponField,
    showEstimatedDelivery,
    estimatedDeliveryDaysMin,
    estimatedDeliveryDaysMax,
    freeShipping,
    shippingFee,
    prepaidDiscountAmount,
    badges,
    announcementBar,
    adsenseClientId,
    policies,
    theme,
    b2b,
    testimonials,
    features,
    inventory: inventory && { lowStockThreshold: inventory.lowStockThreshold },
    heroConfig,
  };
}
