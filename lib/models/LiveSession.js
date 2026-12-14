import mongoose from "mongoose";

// One tiny doc per browser tab session; auto-deleted by Mongo (TTL) 10 min
// after the last heartbeat, so it never grows.
const LiveSessionSchema = new mongoose.Schema({
  sessionId: { type: String, unique: true, index: true },
  page: String,
  lastSeen: { type: Date, default: Date.now, expires: 600 },
});

export default mongoose.models.LiveSession || mongoose.model("LiveSession", LiveSessionSchema);
