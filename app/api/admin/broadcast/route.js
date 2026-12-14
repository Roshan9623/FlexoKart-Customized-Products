import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Broadcast from "@/lib/models/Broadcast";

// So the admin panel can show "here's what's currently live" after a page
// refresh, instead of always looking like an empty compose box.
export async function GET() {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await connectDB();
  const broadcast = await Broadcast.findOne({ active: true }).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ broadcast });
}

// Admin sends a message to everyone currently on the site right now.
// It's shown as a banner and (optionally) read aloud via the browser's
// built-in text-to-speech on every visitor's device.
export async function POST(req) {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await adminLog(req, "marketing");
  await connectDB();
  const { message, speak } = await req.json();
  if (!message) return NextResponse.json({ error: "Message likhein." }, { status: 400 });

  await Broadcast.updateMany({}, { active: false });
  const broadcast = await Broadcast.create({ message, speak, active: true });
  return NextResponse.json({ broadcast });
}

export async function DELETE() {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await connectDB();
  await Broadcast.updateMany({}, { active: false });
  return NextResponse.json({ ok: true });
}
