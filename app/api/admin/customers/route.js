import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import Order from "@/lib/models/Order";

export async function GET() {
  const guard = await requireAdmin("customers");
  if (guard) return guard;
  await connectDB();
  const users = await User.find().select("-passwordHash").sort({ createdAt: -1 }).lean();

  // one aggregate instead of one query per customer
  const stats = await Order.aggregate([
    { $match: { user: { $ne: null }, status: { $ne: "pending_payment" } } },
    { $group: { _id: "$user", orderCount: { $sum: 1 }, totalSpent: { $sum: "$total" } } },
  ]);
  const byUser = new Map(stats.map((x) => [String(x._id), x]));
  const customers = users.map((u) => ({
    ...u,
    orderCount: byUser.get(String(u._id))?.orderCount || 0,
    totalSpent: byUser.get(String(u._id))?.totalSpent || 0,
  }));
  return NextResponse.json({ customers });
}
