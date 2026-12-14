import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import DEFAULT_POLICIES from "@/lib/defaultPolicies.json";

// Page stays dynamic (no build-time DB dependency) - see app/page.js.
export const dynamic = "force-dynamic";

const TITLES = {
  shipping: "Shipping Policy",
  refund: "Refund Policy",
  privacy: "Privacy Policy",
  terms: "Terms of Service",
  contact: "Contact Us",
  wholesale: "Wholesale & B2B Policy",
};

// Policy text rarely changes - cache for 5 minutes.
const getCachedSettings = unstable_cache(
  async () => {
    await connectDB();
    return getPublicSettings();
  },
  ["policy-page-settings"],
  { revalidate: 300 }
);

export default async function PolicyPage({ params }) {
  const { type } = await params;
  if (!TITLES[type]) notFound();

  const settings = await getCachedSettings();
  const content = settings?.policies?.[type] || DEFAULT_POLICIES[type] || "Policy coming soon.";

  return (
    <div className="container-gs py-12 max-w-3xl mx-auto">
      <h1 className="font-display text-3xl mb-6">{TITLES[type]}</h1>
      <p className="text-gray-700 leading-relaxed whitespace-pre-line">{content}</p>
    </div>
  );
}
