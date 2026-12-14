import mongoose from "mongoose";

const ProductRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    productName: { type: String, required: true },
    details: { type: String },
    status: { type: String, enum: ["new", "seen", "added"], default: "new" },
  },
  { timestamps: true }
);

export default mongoose.models.ProductRequest ||
  mongoose.model("ProductRequest", ProductRequestSchema);
