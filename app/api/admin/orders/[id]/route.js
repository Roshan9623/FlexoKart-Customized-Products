import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";

export async function PUT(req, { params }) {
  const guard = await requireAdmin("orders");
  if (guard) return guard;
  await adminLog(req, "orders");
  await connectDB();
  const { id } = await params;
  const body = await req.json();
  const order = await Order.findByIdAndUpdate(id, body, { new: true });
  return NextResponse.json({ order });
}
