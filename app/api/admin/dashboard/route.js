import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import Visit from "@/lib/models/Visit";
import ProductRequest from "@/lib/models/ProductRequest";
import Feedback from "@/lib/models/Feedback";
import { getAbandonedList } from "@/lib/abandoned";
import LiveSession from "@/lib/models/LiveSession";
import Quote from "@/lib/models/Quote";
import Product from "@/lib/models/Product";
import { getOrCreateSettings } from "@/lib/settings";

export async function GET() {
  const guard = await requireAdmin("dashboard");
  if (guard) return guard;

  await connectDB();
  const today = new Date().toISOString().slice(0, 10);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    visitorsToday,
    ordersToday,
    salesTodayAgg,
    abandonedCount,
    totalOrders,
    totalSalesAgg,
    pendingRequests,
    newFeedback,
    recentOrders,
    statusBreakdown,
  ] = await Promise.all([
    Visit.countDocuments({ day: today }),
    Order.countDocuments({ createdAt: { $gte: startOfToday }, status: { $ne: "pending_payment" } }),
    Order.aggregate([
      { $match: { createdAt: { $gte: startOfToday }, status: { $ne: "pending_payment" } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    getAbandonedList().then((list) => list.length),
    Order.countDocuments({ status: { $ne: "pending_payment" } }),
    Order.aggregate([
      { $match: { status: { $ne: "pending_payment" } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    ProductRequest.countDocuments({ status: "new" }),
    Feedback.countDocuments({ createdAt: { $gte: startOfToday } }),
    Order.find({ status: { $ne: "pending_payment" } }).sort({ createdAt: -1 }).limit(8).lean(),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  // sales by city (for analytics)
  const salesByCity = await Order.aggregate([
    { $match: { status: { $ne: "pending_payment" } } },
    { $group: { _id: "$city", total: { $sum: "$total" }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
    { $limit: 10 },
  ]);

  const salesByMonth = await Order.aggregate([
    { $match: { status: { $ne: "pending_payment" } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        total: { $sum: "$total" },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const salesByGender = await Order.aggregate([
    { $match: { status: { $ne: "pending_payment" } } },
    { $group: { _id: "$gender", total: { $sum: "$total" }, count: { $sum: 1 } } },
  ]);

  const liveSince = new Date(Date.now() - 2 * 60 * 1000);
  const [liveNow, livePages, newQuotes] = await Promise.all([
    LiveSession.countDocuments({ lastSeen: { $gte: liveSince } }),
    LiveSession.aggregate([
      { $match: { lastSeen: { $gte: liveSince } } },
      { $group: { _id: "$page", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Quote.countDocuments({ status: "new" }),
  ]);

  const st = await getOrCreateSettings();
  let lowStock = [];
  if (st.features?.lowStockAlerts !== false) {
    const th = st.inventory?.lowStockThreshold ?? 10;
    const ps = await Product.find({}).select("title stock lowStockThreshold").sort({ stock: 1 }).limit(60).lean();
    lowStock = ps
      .filter((p) => (p.stock ?? 0) <= (p.lowStockThreshold > 0 ? p.lowStockThreshold : th))
      .slice(0, 8)
      .map((p) => ({ id: String(p._id), title: p.title, stock: p.stock ?? 0 }));
  }

  return NextResponse.json({
    lowStock,
    liveNow,
    livePages,
    newQuotes,
    visitorsToday,
    ordersToday,
    salesToday: salesTodayAgg[0]?.total || 0,
    abandonedCount,
    totalOrders,
    totalSales: totalSalesAgg[0]?.total || 0,
    pendingRequests,
    newFeedback,
    recentOrders,
    statusBreakdown,
    salesByCity,
    salesByMonth,
    salesByGender,
  });
}
