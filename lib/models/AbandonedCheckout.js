import mongoose from "mongoose";

const DraftItemSchema = new mongoose.Schema(
  {
    productId: String,
    title: String,
    image: String,
    price: Number,
    qty: Number,
    unitLabel: String,
    custom: String,
  },
  { _id: false }
);

// One document per checkout "session" (browser). It is created / updated
// automatically while the customer types on the checkout page, long before
// they press "Place Order". If they never finish, the admin sees it under
// Admin > Abandoned Checkouts and can call them.
const AbandonedCheckoutSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },

    name: { type: String, default: "" },
    phone: { type: String, default: "", index: true },
    email: { type: String, default: "" },
    businessName: { type: String, default: "" },
    address1: { type: String, default: "" },
    address2: { type: String, default: "" },
    landmark: { type: String, default: "" },
    city: { type: String, default: "" },
    pincode: { type: String, default: "" },
    state: { type: String, default: "" },
    country: { type: String, default: "" },
    gender: { type: String, default: "" },

    paymentMethod: { type: String, default: "" },
    couponCode: { type: String, default: "" },
    items: [DraftItemSchema],
    cartValue: { type: Number, default: 0 },
    buyNow: { type: Boolean, default: false },

    // typing = still filling the form, payment_started = tapped Pay/Place Order
    // but never completed it
    stage: { type: String, enum: ["typing", "payment_started"], default: "typing" },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },

    // becomes true automatically when the customer finally places the order
    converted: { type: Boolean, default: false, index: true },
    convertedAt: Date,

    // admin follow-up tracking
    followUpStatus: {
      type: String,
      enum: ["new", "called", "no_answer", "will_order", "not_interested"],
      default: "new",
    },
    adminNote: { type: String, default: "" },

    lastActivityAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export default mongoose.models.AbandonedCheckout ||
  mongoose.model("AbandonedCheckout", AbandonedCheckoutSchema);
