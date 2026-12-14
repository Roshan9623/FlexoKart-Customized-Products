import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import User from "@/lib/models/User";
import Quote from "@/lib/models/Quote";

// GET /api/admin/reports?from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req) {
  const guard = await requireAdmin("reports");
  if (guard) return guard;
  await connectDB();
  const sp = new URL(req.url).searchParams;
  const to = sp.get("to") ? new Date(sp.get("to") + "T23:59:59.999Z") : new Date();
  const from = sp.get("from") ? new Date(sp.get("from") + "T00:00:00.000Z") : new Date(Date.now() - 30 * 86400000);

  // real orders only (not abandoned payment attempts) and not cancelled
  const match = { createdAt: { $gte: from, $lte: to }, status: { $nin: ["pending_payment", "abandoned", "cancelled"] } };
  const orders = await Order.find(match).select("createdAt total subtotal discount shippingFee items paymentMethod status address user").lean();

  let revenue = 0, discounts = 0, cost = 0, units = 0;
  const byDay = {}, byProduct = {}, byBuyer = {}, byPayment = {}, byStatus = {}, byState = {};
  for (const o of orders) {
    revenue += o.total || 0;
    discounts += (o.discount || 0) + (o.prepaidDiscount || 0) + (o.partialDiscount || 0);
    const day = new Date(o.createdAt).toISOString().slice(0, 10);
    byDay[day] = byDay[day] || { day, revenue: 0, orders: 0 };
    byDay[day].revenue += o.total || 0;
    byDay[day].orders += 1;

    byPayment[o.paymentMethod] = (byPayment[o.paymentMethod] || 0) + 1;
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    const st = o.address?.state || "Unknown";
    byState[st] = (byState[st] || 0) + (o.total || 0);

    const buyerKey = o.address?.phone || String(o.user || "guest");
    const b = (byBuyer[buyerKey] ||= { name: o.address?.businessName || o.address?.fullName || buyerKey, phone: o.address?.phone || "", orders: 0, spent: 0 });
    b.orders += 1; b.spent += o.total || 0;

    for (const it of o.items || []) {
      units += it.qty;
      const lineRev = it.price * it.qty + (it.flatAdd || 0);
      const lineCost = (it.costPrice || 0) * it.qty;
      cost += lineCost;
      const p = (byProduct[String(it.product)] ||= { title: it.title, qty: 0, revenue: 0, profit: 0, hasCost: false });
      p.qty += it.qty; p.revenue += lineRev;
      if (it.costPrice) { p.hasCost = true; p.profit += lineRev - lineCost; }
    }
  }

  const [newCustomers, quotes] = await Promise.all([
    User.countDocuments({ createdAt: { $gte: from, $lte: to } }),
    Quote.find({ createdAt: { $gte: from, $lte: to } }).select("status").lean(),
  ]);
  const quoteStats = quotes.reduce((a, q) => ((a[q.status] = (a[q.status] || 0) + 1), a), {});

  const r = (n) => Math.round(n * 100) / 100;
  const series = [];
  for (let d = new Date(from); d <= to; d = new Date(d.getTime() + 86400000)) {
    const k = d.toISOString().slice(0, 10);
    series.push({ day: k, revenue: r(byDay[k]?.revenue || 0), orders: byDay[k]?.orders || 0 });
  }

  return NextResponse.json({
    range: { from, to },
    totals: {
      orders: orders.length, revenue: r(revenue), aov: orders.length ? r(revenue / orders.length) : 0,
      units, discounts: r(discounts),
      estProfit: r(revenue - cost), hasCostData: cost > 0, newCustomers,
    },
    series,
    topProducts: Object.values(byProduct).sort((a, b) => b.revenue - a.revenue).slice(0, 15).map((p) => ({ ...p, revenue: r(p.revenue), profit: r(p.profit) })),
    topBuyers: Object.values(byBuyer).sort((a, b) => b.spent - a.spent).slice(0, 15).map((p) => ({ ...p, spent: r(p.spent) })),
    byPayment, byStatus,
    byState: Object.entries(byState).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([state, amount]) => ({ state, amount: r(amount) })),
    quotes: quoteStats,
  });
}
