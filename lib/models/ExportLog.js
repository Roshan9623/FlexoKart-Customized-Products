import mongoose from "mongoose";

const ExportLogSchema = new mongoose.Schema(
  {
    fileName: String,
    driveFileId: String,
    driveLink: String,
    ordersExported: { type: Number, default: 0 },
    visitsExported: { type: Number, default: 0 },
    ordersDeleted: { type: Number, default: 0 },
    triggeredBy: { type: String, enum: ["auto", "manual"], default: "manual" },
    status: { type: String, enum: ["success", "failed"], default: "success" },
    error: String,
  },
  { timestamps: true }
);

export default mongoose.models.ExportLog || mongoose.model("ExportLog", ExportLogSchema);
