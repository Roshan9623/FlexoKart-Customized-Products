import mongoose from "mongoose";

// Uploaded images/files live here, each in their own small document, NOT
// embedded inside Settings or Product documents. This is the fix for a real
// production bug: embedding uploaded images directly in Settings (as base64
// data URIs) made that single, constantly-read document balloon to several
// megabytes, which made EVERY page load slow (Settings is fetched on nearly
// every request) and broke Next.js's 2MB data-cache limit.
const MediaSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    mimeType: { type: String, required: true },
    fileName: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Media || mongoose.model("Media", MediaSchema);
