import mongoose from "mongoose";

const LanguageSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true }, // e.g. "en", "hi"
    name: { type: String, required: true }, // e.g. "English", "Hindi"
    nativeName: { type: String }, // e.g. "हिन्दी"
    active: { type: Boolean, default: true }, // shown in the language switcher
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Language || mongoose.model("Language", LanguageSchema);
