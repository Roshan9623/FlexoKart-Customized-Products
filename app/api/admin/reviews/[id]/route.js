import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Review from "@/lib/models/Review";
import Product from "@/lib/models/Product";
import { computeDisplayRating } from "@/lib/ratings";

async function recomputeProductRating(productId) {
  const product = await Product.findById(productId);
  if (!product) return;
  const realReviews = await Review.find({ product: productId, approved: true }).lean();
  const { ratingValue, ratingCount } = computeDisplayRating(
    product.ratingBaseValue,
    product.ratingBaseCount,
    realReviews
  );
  product.ratingValue = ratingValue;
  product.ratingCount = ratingCount;
  await product.save();
}

export async function PUT(req, { params }) {
  const guard = await requireAdmin("reviews");
  if (guard) return guard;
  await adminLog(req, "reviews");
  await connectDB();
  const { id } = await params;
  const body = await req.json();
  const review = await Review.findByIdAndUpdate(id, body, { new: true });
  if (review) await recomputeProductRating(review.product);
  return NextResponse.json({ review });
}

export async function DELETE(req, { params }) {
  const guard = await requireAdmin("reviews");
  if (guard) return guard;
  await adminLog(req, "reviews");
  await connectDB();
  const { id } = await params;
  const review = await Review.findById(id);
  await Review.findByIdAndDelete(id);
  if (review) await recomputeProductRating(review.product);
  return NextResponse.json({ ok: true });
}
