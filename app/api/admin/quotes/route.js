import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Quote from "@/lib/models/Quote";

export async function GET() {
  const guard = await requireAdmin("quotes");
  if (guard) return guard;
  await connectDB();
  const quotes = await Quote.find().sort({ createdAt: -1 }).limit(1000).lean();
  return NextResponse.json({ quotes });
}
