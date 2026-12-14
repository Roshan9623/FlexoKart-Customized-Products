import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { getOrCreateSettings } from "@/lib/settings";
import { getAvailableMethods, normalizePaymentOptions } from "@/lib/paymentRules";

// Tells the checkout page which payment methods it may show for this cart.
// (The /api/checkout route enforces the same rules again - this is only for
// showing the right options.) The admin's special product lists are NOT sent
// to the browser, only the final yes/no per method.
export async function POST(req) {
  try {
    await connectDB();
    const { items } = await req.json();
    const ids = (Array.isArray(items) ? items : [])
      .map((i) => i?.productId)
      .filter((id) => mongoose.isValidObjectId(id));
    const products = await Product.find({ _id: { $in: ids } })
      .select("productType partialPaymentEligible")
      .lean();

    const settings = await getOrCreateSettings();
    const opts = normalizePaymentOptions(settings.paymentOptions);
    const methods = getAvailableMethods(opts, products);

    return NextResponse.json({
      methods,
      partial: {
        discountAmount: opts.partial.discountAmount,
        advanceType: opts.partial.advanceType,
        advanceValue: opts.partial.advanceValue,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
