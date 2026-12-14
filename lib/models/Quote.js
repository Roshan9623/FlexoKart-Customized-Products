import mongoose from "mongoose";

const QuoteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    businessName: { type: String, default: "" },
    phone: { type: String, required: true },
    email: { type: String, default: "" },
    city: { type: String, default: "" },
    productTitle: { type: String, default: "" },
    productId: { type: String, default: "" },
    qty: { type: Number, default: 0 },
    message: { type: String, default: "" },
    status: { type: String, enum: ["new", "contacted", "quoted", "won", "lost"], default: "new", index: true },
    quotedPrice: { type: String, default: "" },
    adminNote: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Quote || mongoose.model("Quote", QuoteSchema);
