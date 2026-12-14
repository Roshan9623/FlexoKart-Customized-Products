import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Settings from "@/lib/models/Settings";

// Admin pastes their Google service-account JSON + target Drive folder ID here.
export async function POST(req) {
  const guard = await requireAdmin("data");
  if (guard) return guard;
  await adminLog(req, "data");
  await connectDB();
  const { serviceAccountJson, folderId } = await req.json();

  try {
    JSON.parse(serviceAccountJson); // validate it's real JSON
  } catch {
    return NextResponse.json({ error: "Service account JSON valid nahi hai." }, { status: 400 });
  }

  const settings = await Settings.findOneAndUpdate(
    { key: "main" },
    {
      googleDrive: { connected: true, serviceAccountJson, folderId },
    },
    { new: true, upsert: true }
  );
  return NextResponse.json({ ok: true, connected: settings.googleDrive.connected });
}
