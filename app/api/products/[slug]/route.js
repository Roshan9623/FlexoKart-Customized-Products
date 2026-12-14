import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import Review from "@/lib/models/Review";
import { getPublicSettings } from "@/lib/settings";
import { categoryOrTagFilter } from "@/lib/categories";

export async function GET(req, { params }) {
  await connectDB();
  const { slug } = await params;
  const product = await Product.findOne({ slug, status: "active" }).lean();
  if (!product) {
    return NextResponse.json({ error: "Product nahi mila." }, { status: 404 });
  }
  const settings = await getPublicSettings();
  let reviews = [];
  if (settings?.showReviews) {
    reviews = await Review.find({ product: product._id, approved: true })
      .sort({ createdAt: -1 })
      .lean();
  }
  // related products - matches category OR any shared tag
  const related = await Product.find({
    ...categoryOrTagFilter(product.category),
    _id: { $ne: product._id },
    status: "active",
  })
    .limit(8)
    .lean();

  return NextResponse.json({ product, reviews, related, settings });
}
