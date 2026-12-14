import mongoose from "mongoose";

const VisitSchema = new mongoose.Schema(
  {
    sessionId: String,
    page: String,
    day: { type: String, index: true }, // YYYY-MM-DD for quick daily counts
  },
  { timestamps: true }
);

export default mongoose.models.Visit || mongoose.model("Visit", VisitSchema);
