import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Feedback from "@/lib/models/Feedback";

export async function GET() {
  const guard = await requireAdmin("reviews");
  if (guard) return guard;
  await connectDB();
  const feedback = await Feedback.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ feedback });
}
