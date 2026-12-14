import { unstable_cache } from "next/cache";
import { connectDB } from "@/lib/db";
import Product from "@/lib/models/Product";
import { getPublicSettings } from "@/lib/settings";
import { getAllCategoriesAndTags, categoryOrTagFilter } from "@/lib/categories";
import CategoryScroller from "@/components/CategoryScroller";
import ProductRail from "@/components/ProductRail";
import HeroCarousel from "@/components/home/HeroCarousel";
import RequestCta from "@/components/home/RequestCta";
import { TrustStrip, PromoTiles, QuoteBanner, Testimonials } from "@/components/home/B2BBlocks";

// The page itself stays fully dynamic (server-rendered per request) so a
// deploy/build NEVER depends on the database being reachable at build time.
// Speed instead comes from unstable_cache below, which caches the actual
// query RESULTS for 30 seconds - repeat visits within that window skip the
// database entirely, which is what actually made the site feel slow before.
export const dynamic = "force-dynamic";

const DEFAULT_SECTIONS = [
  { type: "deals", title: "Deals of the Day", enabled: true },
  { type: "featured", title: "Featured Picks", enabled: true },
  { type: "new_arrivals", title: "New Arrivals", enabled: true },
];

// Listing views only render card-level info - excluding these potentially
// large fields (CSV-imported descriptions can be huge, sometimes with
// embedded images) keeps listing pages fast and well under any cache limits.
const LISTING_EXCLUDE = "-description -seoDescription -seoTitle";

async function queryForSection(section) {
  const base = { status: "active" };
  if (section.type === "deals") {
    return Product.find({ ...base, "countdown.0": { $exists: true } }).select(LISTING_EXCLUDE).limit(12).lean();
  }
  if (section.type === "featured") {
    return Product.find({ ...base, featured: true }).select(LISTING_EXCLUDE).limit(12).lean();
  }
  if (section.type === "custom") {
    const ids = (section.productIds || []).filter(Boolean);
    const found = await Product.find({ ...base, _id: { $in: ids } }).select(LISTING_EXCLUDE).lean();
    const order = new Map(ids.map((id, i) => [String(id), i]));
    return found.sort((a, b) => order.get(String(a._id)) - order.get(String(b._id)));
  }
  if (section.type === "category" && section.categoryName) {
    return Product.find({ ...base, ...categoryOrTagFilter(section.categoryName) })
      .select(LISTING_EXCLUDE)
      .limit(12)
      .lean();
  }
  // "new_arrivals" and any unknown/misconfigured section fall back to latest
  return Product.find(base).select(LISTING_EXCLUDE).sort({ createdAt: -1 }).limit(16).lean();
}

const getCachedHomeData = unstable_cache(
  async () => {
    await connectDB();
    const settings = await getPublicSettings();
    const sections = (settings.homeSections?.length ? settings.homeSections : DEFAULT_SECTIONS).filter(
      (s) => s.enabled
    );

    const [categories, ...sectionProducts] = await Promise.all([
      getAllCategoriesAndTags(),
      ...sections.map((section) => queryForSection(section)),
    ]);

    // One JSON round-trip over the WHOLE returned object - not just the
    // products array - guarantees everything handed to Client Components
    // below (settings.heroSlides, categories, etc.) is plain, serializable
    // data with no stray Mongoose/BSON instances (ObjectId, etc.) hiding in
    // a nested field. See lib/settings.js for the full explanation of why
    // that specific crash can happen even after .lean()/.toObject().
    return JSON.parse(
      JSON.stringify({
        categories,
        settings,
        sections: sections.map((section, i) => ({
          ...section,
          products: sectionProducts[i],
        })),
      })
    );
  },
  ["home-page-data"],
  { revalidate: 30 }
);

const SECTION_DEFAULT_KEYS = {
  deals: { titleKey: "home.deals_of_day", emoji: "⏰" },
  featured: { titleKey: "home.featured_picks", emoji: "⭐" },
  new_arrivals: { titleKey: "home.new_arrivals", emoji: "🆕" },
};

export default async function HomePage() {
  const { categories, sections, settings } = await getCachedHomeData();

  return (
    <div>
      <div className="container-gs pt-4 md:pt-6">
        <HeroCarousel slides={settings?.heroSlides} fallbackTagline={settings?.tagline} config={settings?.heroConfig} />
      </div>

      {settings?.b2b?.showTrustStrip !== false && <TrustStrip />}

      <PromoTiles quotesOn={settings?.features?.quotes !== false} />

      <CategoryScroller categories={categories} categoryImages={settings?.categoryImages} />

      {sections.map((section, i) => {
        const defaults = SECTION_DEFAULT_KEYS[section.type];
        return (
          <ProductRail
            key={i}
            style={section.style || "rail"}
            title={section.type === "category" || section.type === "custom" ? section.title || section.categoryName : undefined}
            titleKey={section.type !== "category" && section.type !== "custom" ? defaults?.titleKey : undefined}
            emoji={defaults?.emoji}
            products={section.products}
            viewAllHref={
              section.type === "category"
                ? `/category/${encodeURIComponent(section.categoryName)}`
                : "/category/all"
            }
          />
        );
      })}

      {settings?.b2b?.showQuoteBanner !== false && settings?.features?.quotes !== false && <QuoteBanner />}
      <Testimonials data={settings?.testimonials} />
      {settings?.showRequestProductCta !== false && <RequestCta />}
    </div>
  );
}
