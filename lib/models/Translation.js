import mongoose from "mongoose";

// One document per UI text key. `values` maps language code -> translated text,
// e.g. { en: "Add to Cart", hi: "कार्ट में डालें" }
const TranslationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    group: { type: String, default: "general" }, // for organizing the admin UI (nav, checkout, etc.)
    values: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

export default mongoose.models.Translation || mongoose.model("Translation", TranslationSchema);
