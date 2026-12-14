import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import ProductRequest from "@/lib/models/ProductRequest";

export async function GET() {
  const guard = await requireAdmin("reviews");
  if (guard) return guard;
  await connectDB();
  const requests = await ProductRequest.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ requests });
}
