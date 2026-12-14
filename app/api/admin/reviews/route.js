import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Review from "@/lib/models/Review";

export async function GET() {
  const guard = await requireAdmin("reviews");
  if (guard) return guard;
  await connectDB();
  const reviews = await Review.find().populate("product", "title slug").sort({ createdAt: -1 }).lean();
  return NextResponse.json({ reviews });
}
