import mongoose from "mongoose";

// Latest live alert/voice-announcement shown to everyone currently browsing
const BroadcastSchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    speak: { type: Boolean, default: false }, // read aloud via browser TTS
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Broadcast || mongoose.model("Broadcast", BroadcastSchema);
