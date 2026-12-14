import mongoose from "mongoose";

const AddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    // These are only required for physical orders - enforced at the API
    // layer (see /api/checkout), not here, so a fully-digital (ebook) order
    // can be created without a shipping address.
    address1: { type: String },
    address2: { type: String },
    landmark: { type: String },
    city: { type: String },
    pincode: { type: String },
    state: { type: String },
    country: { type: String, default: "India" },
    phone: { type: String, required: true },
    email: { type: String },
    // B2B buyer details
    businessName: { type: String, default: "" },
  },
  { _id: false }
);

const OrderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    title: String,
    image: String,
    price: Number,
    qty: Number,
    // Snapshotted at order time so downloads keep working even if the
    // admin later edits/removes the product.
    costPrice: { type: Number, default: 0 },
    unitLabel: { type: String, default: "pcs" },
    flatAdd: { type: Number, default: 0 }, // one-time customization charges for the line
    custom: {
      type: [
        new mongoose.Schema(
          { key: String, label: String, type: String, value: String, display: String, priceAdd: Number, priceMode: String },
          { _id: false }
        ),
      ],
      default: [],
    },
    productType: { type: String, enum: ["physical", "digital"], default: "physical" },
    digitalFileUrl: { type: String, default: "" },
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // null = guest
    items: [OrderItemSchema],
    address: AddressSchema,

    couponCode: String,
    subtotal: Number,
    discount: { type: Number, default: 0 },
    prepaidDiscount: { type: Number, default: 0 },
    // Partial payment: customer pays `advanceAmount` online now and
    // `balanceAmount` in cash on delivery. `total` is always the full amount.
    partialDiscount: { type: Number, default: 0 },
    advanceAmount: { type: Number, default: 0 },
    balanceAmount: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    adminNote: { type: String, default: "" },
    total: Number,

    paymentMethod: { type: String, enum: ["cod", "prepaid", "partial"], required: true },
    paymentStatus: {
      type: String,
      // partially_paid = advance received online, balance due in cash on delivery
      enum: ["pending", "paid", "partially_paid", "failed"],
      default: "pending",
    },
    razorpayOrderId: String,
    razorpayPaymentId: String,

    // pending_payment / abandoned = customer filled details but didn't finish
    // confirmed = order placed successfully (COD confirmed OR prepaid paid)
    status: {
      type: String,
      enum: [
        "pending_payment",
        "abandoned",
        "confirmed",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "pending_payment",
    },

    estimatedDeliveryDate: Date,
    shiprocket: {
      awbCode: String,
      courierName: String,
      trackingUrl: String,
    },
    invoiceNumber: String,

    // links the order to its auto-saved checkout draft (abandoned checkout tracking)
    draftId: String,

    // for analytics
    gender: String,
    city: String,
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
