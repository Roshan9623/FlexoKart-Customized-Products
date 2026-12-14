import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";

// Apply (or clear) a % discount across one or many products at once.
// action: "apply" | "clear"
export async function POST(req) {
  const guard = await requireAdmin("products");
  if (guard) return guard;
  await adminLog(req, "products");
  await connectDB();
  const { productIds, discountPercent, action } = await req.json();

  if (!productIds?.length) {
    return NextResponse.json({ error: "Koi product select nahi kiya." }, { status: 400 });
  }

  const products = await Product.find({ _id: { $in: productIds } });

  for (const product of products) {
    if (action === "clear") {
      if (product.compareAtPrice) {
        product.price = product.compareAtPrice;
        product.compareAtPrice = undefined;
      }
    } else {
      // "apply": snapshot the current price as MRP the first time a discount is applied
      const mrp = product.compareAtPrice && product.compareAtPrice > product.price
        ? product.compareAtPrice
        : product.price;
      product.compareAtPrice = mrp;
      product.price = Math.round(mrp * (1 - discountPercent / 100));
    }
    await product.save();
  }

  return NextResponse.json({ updated: products.length });
}
