import { NextResponse } from "next/server";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import Review from "@/lib/models/Review";
import { computeDisplayRating } from "@/lib/ratings";

export async function GET(req, { params }) {
  const guard = await requireAdmin("products");
  if (guard) return guard;
  await connectDB();
  const { id } = await params;
  const product = await Product.findById(id).select("+costPrice").lean();
  return NextResponse.json({ product });
}

export async function PUT(req, { params }) {
  const guard = await requireAdmin("products");
  if (guard) return guard;
  await adminLog(req, "products");
  await connectDB();
  const { id } = await params;
  const body = await req.json();

  // If the admin changed the "seed" rating fields, recompute the displayed
  // rating by blending them with any real approved reviews.
  if (body.ratingBaseValue !== undefined || body.ratingBaseCount !== undefined) {
    const realReviews = await Review.find({ product: id, approved: true }).lean();
    const { ratingValue, ratingCount } = computeDisplayRating(
      body.ratingBaseValue,
      body.ratingBaseCount,
      realReviews
    );
    body.ratingValue = ratingValue;
    body.ratingCount = ratingCount;
  }

  const product = await Product.findByIdAndUpdate(id, body, { new: true });
  return NextResponse.json({ product });
}

export async function DELETE(req, { params }) {
  const guard = await requireAdmin("products");
  if (guard) return guard;
  await adminLog(req, "products");
  await connectDB();
  const { id } = await params;
  await Product.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
