import mongoose from "mongoose";

const AddressSchema = new mongoose.Schema(
  {
    fullName: String,
    address1: String,
    address2: String,
    landmark: String,
    city: String,
    pincode: String,
    state: String,
    country: { type: String, default: "India" },
    phone: String,
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    email: { type: String },
    passwordHash: { type: String, required: true },
    businessName: { type: String, default: "" },
    // approved = can order. New signups are "pending" only when the owner
    // switches on Buyer Approval; everyone existing stays approved.
    approvalStatus: { type: String, enum: ["approved", "pending", "rejected"], default: "approved", index: true },
    creditLimit: { type: Number, default: 0 },
    creditUsed: { type: Number, default: 0 },
    adminNote: { type: String, default: "" },
    tags: { type: [String], default: [] },
    gender: { type: String, enum: ["male", "female", "other", "unspecified"], default: "unspecified" },
    addresses: [AddressSchema],
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
