import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { categoryOrTagFilter } from "@/lib/categories";

// GET /api/products?category=Fashion&search=shoes&featured=true&deals=true&page=1&limit=24
export async function GET(req) {
  await connectDB();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const search = searchParams.get("search");
  const featured = searchParams.get("featured");
  const deals = searchParams.get("deals"); // has active countdown
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "24", 10);

  const query = { status: "active" };
  // Matches either the product's primary category OR one of its tags, so a
  // product tagged into multiple categories shows up under all of them.
  if (category) Object.assign(query, categoryOrTagFilter(category));
  if (featured === "true") query.featured = true;
  if (deals === "true") query["countdown.0"] = { $exists: true };
  if (search) query.$text = { $search: search };

  const [items, total] = await Promise.all([
    Product.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(query),
  ]);

  return NextResponse.json({ items, total, page, pages: Math.ceil(total / limit) });
}
