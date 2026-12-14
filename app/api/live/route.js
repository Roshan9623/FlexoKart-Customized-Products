import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import LiveSession from "@/lib/models/LiveSession";

export async function POST(req) {
  try {
    const { sessionId, page } = await req.json();
    if (!sessionId || typeof sessionId !== "string" || sessionId.length > 80) return NextResponse.json({ ok: false });
    await connectDB();
    await LiveSession.updateOne(
      { sessionId },
      { $set: { page: String(page || "/").slice(0, 200), lastSeen: new Date() } },
      { upsert: true }
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
