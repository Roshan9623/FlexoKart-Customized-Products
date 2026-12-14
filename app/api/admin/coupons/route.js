import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Coupon from "@/lib/models/Coupon";

export async function GET() {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await connectDB();
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ coupons });
}

export async function POST(req) {
  const guard = await requireAdmin("marketing");
  if (guard) return guard;
  await adminLog(req, "marketing");
  await connectDB();
  const body = await req.json();
  body.code = body.code?.toUpperCase();
  const coupon = await Coupon.create(body);
  return NextResponse.json({ coupon });
}
