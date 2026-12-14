import mongoose from "mongoose";
import DEFAULT_POLICIES from "@/lib/defaultPolicies.json";

const SettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },

    siteName: { type: String, default: "Flexo Kart" },
    tagline: { type: String, default: "Wholesale Supply, Made Easy" },
    logoUrl: { type: String, default: "" },
    faviconUrl: { type: String, default: "" },
    bannerImages: { type: [String], default: [] },
    themeColor: { type: String, default: "#e11d48" }, // primary brand color

    // Homepage hero carousel - each slide is fully admin-managed
    heroSlides: {
      type: [
        {
          imageUrl: { type: String, default: "" },
          title: { type: String, default: "" },
          subtitle: { type: String, default: "" },
          buttonText: { type: String, default: "" },
          buttonLink: { type: String, default: "" },
          align: { type: String, enum: ["left", "center", "right"], default: "left" },
          enabled: { type: Boolean, default: true },
        },
      ],
      default: [],
    },

    // Homepage sections below the hero - fully admin-managed: which ones
    // show, in what order, and (for category-type sections) which
    // category/tag they pull products from.
    homeSections: {
      type: [
        {
          type: {
            type: String,
            enum: ["deals", "featured", "new_arrivals", "category", "custom"],
            default: "category",
          },
          title: { type: String, default: "" },
          categoryName: { type: String, default: "" }, // only used when type = "category"
          // custom = admin hand-picks products (productIds) and a display style
          style: { type: String, enum: ["rail", "grid", "marquee", "spotlight"], default: "rail" },
          productIds: { type: [String], default: [] },
          enabled: { type: Boolean, default: true },
        },
      ],
      default: [
        { type: "deals", title: "Deals of the Day", enabled: true },
        { type: "featured", title: "Featured Picks", enabled: true },
        { type: "new_arrivals", title: "New Arrivals", enabled: true },
      ],
    },

    // Category tiles shown on the homepage ("Shop by Category")
    categoryImages: { type: Map, of: String, default: {} }, // { "Fashion": "https://..." }

    // ---- Feature switches (Admin > Features & Controls) ----
    features: {
      quotes: { type: Boolean, default: true }, // Get Quote form + buttons
      quoteWhatsapp: { type: Boolean, default: true }, // "Send on WhatsApp" for quotes
      customization: { type: Boolean, default: true }, // product customization options
      buyerApproval: { type: Boolean, default: false }, // only approved buyers can order
      guestCheckout: { type: Boolean, default: true }, // allow ordering without login
      enforceMoq: { type: Boolean, default: true },
      lowStockAlerts: { type: Boolean, default: true },
      liveVisitors: { type: Boolean, default: true },
      activityLog: { type: Boolean, default: true },
      trackAbandoned: { type: Boolean, default: true },
      showStockOnProduct: { type: Boolean, default: false },
    },
    inventory: {
      lowStockThreshold: { type: Number, default: 10 },
    },
    heroConfig: {
      style: { type: String, enum: ["slide", "fade", "zoom", "stack"], default: "slide" },
      autoplay: { type: Boolean, default: true },
      intervalSec: { type: Number, default: 4.5 },
      showArrows: { type: Boolean, default: true },
      showDots: { type: Boolean, default: true },
      height: { type: String, enum: ["sm", "md", "lg"], default: "md" },
    },
    quoteWhatsappTemplate: {
      type: String,
      default:
        "Hello {name}, thank you for your enquiry at {site}.\nProduct: {product}\nQuantity: {qty}\nOur rate: {price}\n{note}\nPlease confirm to proceed.",
    },

    // ---- Flexo Kart additions ----
    metaPixelId: { type: String, default: "" },
    theme: {
      defaultTheme: { type: String, default: "light" },
      enabled: { type: [String], default: ["light", "dark", "ocean", "royal", "sunset", "emerald"] },
      showSwitcher: { type: Boolean, default: true },
    },
    b2b: {
      minOrderValue: { type: Number, default: 0 },
      priceNote: { type: String, default: "Bulk discounts apply automatically. Customized orders are quoted per design." },
      showTrustStrip: { type: Boolean, default: true },
      showQuoteBanner: { type: Boolean, default: true },
    },
    testimonials: {
      show: { type: Boolean, default: true },
      title: { type: String, default: "What our business buyers say" },
      items: {
        type: [
          {
            name: { type: String, default: "" },
            company: { type: String, default: "" },
            text: { type: String, default: "" },
            rating: { type: Number, default: 5 },
            visible: { type: Boolean, default: true },
          },
        ],
        default: [
          { name: "Rohit Sharma", company: "Sharma Traders, Delhi", text: "Quality bahut achhi hai aur bulk rate market se better mila. Delivery time pe aayi.", rating: 5, visible: true },
          { name: "Neha Gupta", company: "Gupta Gift Store, Lucknow", text: "Return gifts ke liye customization bahut achha hua. Packing aur printing dono professional. Repeat order de chuki hu.", rating: 5, visible: true },
          { name: "Imran Khan", company: "Khan Wholesale, Mumbai", text: "WhatsApp par quote turant mil gaya. Support team helpful hai.", rating: 4, visible: true },
        ],
      },
    },

    showRequestProductCta: { type: Boolean, default: true },
    whatsappNumber: { type: String, default: "919315122793" }, // digits only, with country code

    socialLinks: {
      facebook: { type: String, default: "" },
      instagram: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      youtube: { type: String, default: "" },
      twitter: { type: String, default: "" },
    },

    showReviews: { type: Boolean, default: true },
    showRatingsDefault: { type: Boolean, default: true },
    // Single site-wide toggle: show the numeric value (e.g. "4.5") next to
    // the star icons everywhere ratings appear (product cards + product page).
    showRatingNumber: { type: Boolean, default: false },
    showCouponField: { type: Boolean, default: true },
    showEstimatedDelivery: { type: Boolean, default: true },
    estimatedDeliveryDaysMin: { type: Number, default: 3 },
    estimatedDeliveryDaysMax: { type: Number, default: 5 },

    freeShipping: { type: Boolean, default: true },
    shippingFee: { type: Number, default: 0 }, // used only if freeShipping = false
    prepaidDiscountAmount: { type: Number, default: 50 },

    // Payment methods control (Admin > Settings > Payment Methods).
    // For each method: `enabled` ON = available on every product,
    // OFF = available only on the products listed in `allowedProductIds`.
    paymentOptions: {
      cod: {
        enabled: { type: Boolean, default: true },
        allowedProductIds: { type: [String], default: [] },
      },
      prepaid: {
        enabled: { type: Boolean, default: true },
        allowedProductIds: { type: [String], default: [] },
      },
      partial: {
        enabled: { type: Boolean, default: false },
        allowedProductIds: { type: [String], default: [] },
        discountAmount: { type: Number, default: 0 }, // Rs off for choosing partial payment
        advanceType: { type: String, enum: ["percent", "fixed"], default: "percent" },
        advanceValue: { type: Number, default: 30 }, // % of total, or fixed Rs
      },
    },

    badges: {
      freeShipping: { type: Boolean, default: true },
      cod: { type: Boolean, default: true },
      securePayment: { type: Boolean, default: true },
      returnPolicy: { type: Boolean, default: true },
      returnDays: { type: Number, default: 5 },
    },

    announcementBar: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: "" },
    },

    policies: {
      privacy: { type: String, default: DEFAULT_POLICIES.privacy },
      terms: { type: String, default: DEFAULT_POLICIES.terms },
      shipping: { type: String, default: DEFAULT_POLICIES.shipping },
      refund: { type: String, default: DEFAULT_POLICIES.refund },
      contact: { type: String, default: DEFAULT_POLICIES.contact },
      wholesale: { type: String, default: DEFAULT_POLICIES.wholesale },
    },

    googleDrive: {
      connected: { type: Boolean, default: false },
      serviceAccountJson: { type: String, default: "" }, // stored encrypted-ish (base64) - see README
      folderId: { type: String, default: "" },
    },

    autoExport: {
      enabled: { type: Boolean, default: false },
      frequencyDays: { type: Number, default: 2 },
      deleteAfterExport: { type: Boolean, default: true },
      lastRunAt: { type: Date },
    },

    adsenseClientId: { type: String, default: "" },
    notificationEmail: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);
