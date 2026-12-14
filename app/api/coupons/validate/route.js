import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Coupon from "@/lib/models/Coupon";

export async function POST(req) {
  await connectDB();
  const { code, subtotal } = await req.json();
  const coupon = await Coupon.findOne({ code: (code || "").toUpperCase(), active: true });
  if (!coupon) {
    return NextResponse.json({ error: "Ye coupon code valid nahi hai." }, { status: 404 });
  }
  if (coupon.expiresAt && new Date() > coupon.expiresAt) {
    return NextResponse.json({ error: "Ye coupon expire ho chuka hai." }, { status: 400 });
  }
  if (subtotal < coupon.minOrderAmount) {
    return NextResponse.json(
      { error: `Is coupon ke liye minimum order ₹${coupon.minOrderAmount} ka hona chahiye.` },
      { status: 400 }
    );
  }
  const discount =
    coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;

  return NextResponse.json({ code: coupon.code, discount, type: coupon.type, value: coupon.value });
}
