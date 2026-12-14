import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { parseShopifyCsv } from "@/lib/shopifyImport";

export async function POST(req) {
  const guard = await requireAdmin("products");
  if (guard) return guard;
  await adminLog(req, "products");

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file) {
      return NextResponse.json({ error: "CSV file attach nahi hui." }, { status: 400 });
    }
    const text = await file.text();
    const parsed = parseShopifyCsv(text);

    await connectDB();
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const p of parsed) {
      if (!p.price || p.price <= 0) {
        skipped++;
        continue;
      }
      const existing = await Product.findOne({ slug: p.slug });
      if (existing) {
        await Product.updateOne({ slug: p.slug }, { $set: p });
        updated++;
      } else {
        await Product.create(p);
        created++;
      }
    }

    return NextResponse.json({ created, updated, skipped, total: parsed.length });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
