import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";

// track by order number + phone (works for guest + logged in users)
export async function POST(req) {
  await connectDB();
  const { orderNumber, phone } = await req.json();
  const order = await Order.findOne({
    orderNumber: orderNumber?.trim(),
    "address.phone": phone?.trim(),
  }).lean();
  if (!order) {
    return NextResponse.json({ error: "Order number ya phone number galat hai." }, { status: 404 });
  }
  return NextResponse.json({ order });
}
