import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { computeDisplayRating } from "@/lib/ratings";

function slugify(str) {
  return str.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function GET(req) {
  const guard = await requireAdmin(["products", "inventory", "content", "settings", "marketing"]);
  if (guard) return guard;
  await connectDB();
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");
  const query = {};
  if (search) query.title = { $regex: search, $options: "i" };
  const products = await Product.find(query).select("+costPrice").sort({ createdAt: -1 }).lean();
  return NextResponse.json({ products });
}

export async function POST(req) {
  const guard = await requireAdmin("products");
  if (guard) return guard;
  await adminLog(req, "products");
  await connectDB();
  const body = await req.json();
  if (!body.slug) body.slug = slugify(body.title);

  // Brand-new product has no real reviews yet - display value = admin's seed.
  const { ratingValue, ratingCount } = computeDisplayRating(
    body.ratingBaseValue,
    body.ratingBaseCount,
    []
  );
  body.ratingValue = ratingValue;
  body.ratingCount = ratingCount;

  const product = await Product.create(body);
  return NextResponse.json({ product });
}
