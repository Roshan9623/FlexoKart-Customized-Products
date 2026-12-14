import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";

export async function GET(req, { params }) {
  await connectDB();
  const { id } = await params;
  const order = await Order.findById(id).lean();
  if (!order) return NextResponse.json({ error: "Order nahi mila." }, { status: 404 });
  return NextResponse.json({ order });
}
