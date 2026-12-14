import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Review from "@/lib/models/Review";
import Product from "@/lib/models/Product";
import { computeDisplayRating } from "@/lib/ratings";

export async function POST(req) {
  await connectDB();
  const { productId, name, rating, comment } = await req.json();
  if (!productId || !name || !rating || !comment) {
    return NextResponse.json({ error: "Sari details bharein." }, { status: 400 });
  }
  const review = await Review.create({ product: productId, name, rating, comment });

  // Blend the admin's seed rating with real approved reviews (see lib/ratings.js)
  const product = await Product.findById(productId);
  if (product) {
    const realReviews = await Review.find({ product: product._id, approved: true }).lean();
    const { ratingValue, ratingCount } = computeDisplayRating(
      product.ratingBaseValue,
      product.ratingBaseCount,
      realReviews
    );
    product.ratingValue = ratingValue;
    product.ratingCount = ratingCount;
    await product.save();
  }

  return NextResponse.json({ review });
}
