import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import { getUserFromCookies } from "@/lib/auth";

// logged-in user's own orders
export async function GET() {
  const session = await getUserFromCookies();
  if (!session) return NextResponse.json({ orders: [] });
  await connectDB();
  const orders = await Order.find({ user: session.id, status: { $ne: "pending_payment" } })
    .sort({ createdAt: -1 })
    .lean();
  return NextResponse.json({ orders });
}
