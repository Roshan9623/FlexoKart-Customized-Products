import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import Review from "@/lib/models/Review";
import { getPublicSettings } from "@/lib/settings";
import { categoryOrTagFilter } from "@/lib/categories";
import ProductDetailClient from "./ProductDetailClient";

// Page stays dynamic (no build-time DB dependency) - speed instead comes
// from unstable_cache below. See app/page.js for the full explanation.
export const dynamic = "force-dynamic";

async function getData(slug) {
  await connectDB();

  // product + settings don't depend on each other - fetch together instead
  // of one-after-another to cut the page's DB round-trip time roughly in half.
  const [product, settings] = await Promise.all([
    Product.findOne({ slug, status: "active" }).lean(),
    getPublicSettings(),
  ]);
  if (!product) return null;

  const [reviews, related] = await Promise.all([
    settings?.showReviews
      ? Review.find({ product: product._id, approved: true }).sort({ createdAt: -1 }).lean()
      : Promise.resolve([]),
    Product.find({
      ...categoryOrTagFilter(product.category),
      _id: { $ne: product._id },
      status: "active",
    })
      .select("-description -seoDescription -seoTitle")
      .limit(8)
      .lean(),
  ]);

  return JSON.parse(JSON.stringify({ product, reviews, related, settings }));
}

// Cached for 15 seconds per slug - checkout always re-validates the real
// price/stock fresh from the database, so a cached display page can never
// cause a wrong charge.
const getCachedData = unstable_cache(getData, ["product-page-data"], { revalidate: 15 });

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const data = await getCachedData(slug);
  if (!data) notFound();

  return <ProductDetailClient {...data} />;
}
