import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { getOrCreateSettings } from "@/lib/settings";

export async function GET() {
  const guard = await requireAdmin("inventory");
  if (guard) return guard;
  await connectDB();
  const settings = await getOrCreateSettings();
  const threshold = settings.inventory?.lowStockThreshold ?? 10;
  const products = await Product.find({})
    .select("title slug images stock price lowStockThreshold moq status")
    .sort({ stock: 1 })
    .lean();
  const rows = products.map((p) => {
    const limit = p.lowStockThreshold > 0 ? p.lowStockThreshold : threshold;
    return {
      _id: String(p._id), title: p.title, image: p.images?.[0] || "", stock: p.stock ?? 0, moq: p.moq || 1,
      status: p.status, limit,
      state: (p.stock ?? 0) <= 0 ? "out" : (p.stock ?? 0) <= limit ? "low" : "ok",
    };
  });
  return NextResponse.json({ threshold, rows });
}

// PATCH { id, stock?, lowStockThreshold?, add? }
export async function PATCH(req) {
  const guard = await requireAdmin("inventory");
  if (guard) return guard;
  await adminLog(req, "inventory");
  await connectDB();
  const b = await req.json();
  const set = {};
  if (b.stock !== undefined) set.stock = Math.max(0, parseInt(b.stock, 10) || 0);
  if (b.lowStockThreshold !== undefined) set.lowStockThreshold = Math.max(0, parseInt(b.lowStockThreshold, 10) || 0);
  if (b.add) {
    await Product.updateOne({ _id: b.id }, { $inc: { stock: parseInt(b.add, 10) || 0 } });
    return NextResponse.json({ ok: true });
  }
  await Product.updateOne({ _id: b.id }, { $set: set });
  return NextResponse.json({ ok: true });
}
