import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getOrCreateSettings } from "@/lib/settings";
import Broadcast from "@/lib/models/Broadcast";

// Polled every ~10s by the storefront to show announcement bar + latest live broadcast
export async function GET() {
  await connectDB();
  const settings = await getOrCreateSettings();
  const broadcast = await Broadcast.findOne({ active: true }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({
    announcementBar: settings?.announcementBar || { enabled: false, text: "" },
    broadcast: broadcast || null,
  });
}
