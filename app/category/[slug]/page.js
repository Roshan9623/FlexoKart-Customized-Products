import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { categoryOrTagFilter } from "@/lib/categories";
import ProductCard from "@/components/ProductCard";

// Page stays dynamic (no build-time DB dependency) - see app/page.js for why.
export const dynamic = "force-dynamic";

async function getProducts(slug, search) {
  await connectDB();
  const query = { status: "active" };
  // A product shows up under a category page if it's tagged with that name
  // OR its primary category matches - this is what makes "multiple tags"
  // on a product act like it belongs to multiple categories.
  if (slug && slug !== "all") Object.assign(query, categoryOrTagFilter(decodeURIComponent(slug)));
  if (search) query.$text = { $search: search };
  const products = await Product.find(query)
    .select("-description -seoDescription -seoTitle")
    .sort({ createdAt: -1 })
    .lean();
  return JSON.parse(JSON.stringify(products));
}

// Cache key includes slug + search so different category pages / searches
// each get their own 30-second cache entry instead of colliding.
const getCachedProducts = unstable_cache(getProducts, ["category-page-products"], {
  revalidate: 30,
});

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const { search } = await searchParams;
  const products = await getCachedProducts(slug, search || "");
  const title = slug === "all" ? (search ? `Results for "${search}"` : "All Products") : decodeURIComponent(slug);

  return (
    <div className="container-gs py-8">
      <h1 className="font-display text-2xl md:text-3xl mb-1">{title}</h1>
      <p className="text-gray-500 text-sm mb-6">{products.length} products</p>

      {products.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          Is category me abhi koi product available nahi hai.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {products.map((p) => (
            <div key={p._id} className="w-full">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
