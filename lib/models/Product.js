import mongoose from "mongoose";

const ComboTierSchema = new mongoose.Schema(
  {
    quantity: { type: Number, required: true }, // e.g. buy 2
    totalPrice: { type: Number, required: true }, // e.g. 350 for 2
    label: { type: String }, // e.g. "Buy 2 & Save"
  },
  { _id: false }
);

const CountdownSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    endsAt: { type: Date },
    label: { type: String, default: "Deal ends in" },
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, default: "" }, // HTML
    category: { type: String, default: "Uncategorized", index: true },
    tags: [{ type: String }],
    images: [{ type: String }],

    price: { type: Number, required: true }, // selling price
    compareAtPrice: { type: Number }, // MRP, if higher than price => shows % off

    sku: { type: String },
    stock: { type: Number, default: 100 },

    ratingEnabled: { type: Boolean, default: true },
    // Admin-set "seed" rating so a brand-new product doesn't show 0 reviews.
    // Real customer reviews get blended on top of this (see lib/ratings.js).
    ratingBaseValue: { type: Number, default: 4.5, min: 0, max: 5 },
    ratingBaseCount: { type: Number, default: 0, min: 0 },
    // Computed/displayed values (auto-recalculated - do not edit directly)
    ratingValue: { type: Number, default: 4.5, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },

    // ---- B2B / wholesale fields (all editable from Admin > Products) ----
    moq: { type: Number, default: 1, min: 0.001 }, // minimum order quantity
    qtyStep: { type: Number, default: 1, min: 0.001 }, // sold in multiples (e.g. cartons of 12)
    unitLabel: { type: String, default: "pcs" }, // pcs / box / carton / kg ...
    // Volume pricing: "50+ units => Rs 90 each". Highest matching tier wins.
    bulkTiers: {
      type: [
        new mongoose.Schema(
          { minQty: { type: Number, required: true }, unitPrice: { type: Number, required: true }, label: { type: String, default: "" } },
          { _id: false }
        ),
      ],
      default: [],
    },
    leadTimeDays: { type: Number, default: 0 }, // dispatch time for bulk orders
    // ---- Customization (return gifts, printed bags, etc.) ----
    customization: {
      enabled: { type: Boolean, default: false },
      title: { type: String, default: "Customize your product" },
      note: { type: String, default: "" },
      fields: {
        type: [
          new mongoose.Schema(
            {
              key: { type: String, required: true },
              label: { type: String, required: true },
              type: { type: String, enum: ["text", "textarea", "select", "multiselect", "image", "number", "date"], default: "text" },
              required: { type: Boolean, default: false },
              placeholder: { type: String, default: "" },
              helpText: { type: String, default: "" },
              maxLength: { type: Number, default: 0 },
              maxSelect: { type: Number, default: 0 },
              priceAdd: { type: Number, default: 0 },
              priceMode: { type: String, enum: ["per_unit", "flat"], default: "per_unit" },
              options: {
                type: [
                  new mongoose.Schema(
                    { label: { type: String, required: true }, priceAdd: { type: Number, default: 0 }, priceMode: { type: String, default: "per_unit" }, color: { type: String, default: "" } },
                    { _id: false }
                  ),
                ],
                default: [],
              },
            },
            { _id: false }
          ),
        ],
        default: [],
      },
    },
    quoteOnly: { type: Boolean, default: false }, // hide Add-to-cart, show only "Get Quote"
    brand: { type: String, default: "" },
    costPrice: { type: Number, default: 0, select: false }, // for profit reports (never shown to customers)
    lowStockThreshold: { type: Number, default: 0 }, // 0 = use site default

    countdown: { type: [CountdownSchema], default: [] }, // multiple countdowns allowed
    comboTiers: { type: [ComboTierSchema], default: [] }, // "buy more save more"

    // Digital products (ebooks etc.) skip shipping address at checkout,
    // require an email, and can't be paid via Cash on Delivery.
    productType: { type: String, enum: ["physical", "digital"], default: "physical" },
    digitalFileUrl: { type: String, default: "" },

    // Admin can turn off the site-wide prepaid discount for specific
    // products (e.g. already low-margin items).
    prepaidDiscountEligible: { type: Boolean, default: true },

    // Untick to stop customers using "Partial Payment" (advance + COD) for
    // this product.
    partialPaymentEligible: { type: Boolean, default: true },

    badges: {
      freeShipping: { type: Boolean, default: true },
      cod: { type: Boolean, default: true },
      securePayment: { type: Boolean, default: true },
      returnPolicy: { type: Boolean, default: true },
    },

    status: { type: String, enum: ["active", "draft"], default: "active" },
    featured: { type: Boolean, default: false },

    seoTitle: String,
    seoDescription: String,
  },
  { timestamps: true }
);

ProductSchema.index({ title: "text", tags: "text", category: "text" });

export default mongoose.models.Product || mongoose.model("Product", ProductSchema);
