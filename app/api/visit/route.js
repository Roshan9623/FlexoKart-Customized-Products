import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Visit from "@/lib/models/Visit";

export async function POST(req) {
  try {
    await connectDB();
    const { sessionId, page } = await req.json();
    const day = new Date().toISOString().slice(0, 10);
    await Visit.create({ sessionId, page, day });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false });
  }
}
