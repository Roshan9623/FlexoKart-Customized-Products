import mongoose from "mongoose";

const ActivityLogSchema = new mongoose.Schema(
  {
    actorName: String,
    actorEmail: String,
    isOwner: { type: Boolean, default: false },
    action: String, // created / updated / deleted / imported ...
    area: String, // products, orders, settings ...
    method: String,
    path: String,
    targetId: String,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
ActivityLogSchema.index({ createdAt: -1 });

export default mongoose.models.ActivityLog || mongoose.model("ActivityLog", ActivityLogSchema);
