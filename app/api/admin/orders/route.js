import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";

// GET /api/admin/orders?status=confirmed|pending_payment|shipped|delivered|cancelled|abandoned
export async function GET(req) {
  const guard = await requireAdmin("orders");
  if (guard) return guard;
  await connectDB();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const query = {};
  if (status === "abandoned") query.status = "pending_payment";
  else if (status) query.status = status;
  const orders = await Order.find(query).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ orders });
}
