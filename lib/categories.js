import { unstable_cache } from "next/cache";
import Product from "./models/Product";

// Returns the full browsable "category" list - both the traditional
// single `category` field AND every tag used on any active product, since
// tags act as additional categories a product can appear under.
async function fetchAllCategoriesAndTags() {
  const [categories, tags] = await Promise.all([
    Product.distinct("category", { status: "active" }),
    Product.distinct("tags", { status: "active" }),
  ]);
  const combined = new Set([...categories, ...tags].filter(Boolean));
  return Array.from(combined).sort((a, b) => a.localeCompare(b));
}

export const getAllCategoriesAndTags = unstable_cache(
  fetchAllCategoriesAndTags,
  ["all-categories-and-tags"],
  { revalidate: 60 }
);

// Query filter matching "this product belongs to the given category" -
// either its primary category OR one of its tags.
export function categoryOrTagFilter(name) {
  return { $or: [{ category: name }, { tags: name }] };
}






// import Product from "./models/Product";

// // Returns the full browsable "category" list - both the traditional
// // single `category` field AND every tag used on any active product, since
// // tags act as additional categories a product can appear under.
// export async function getAllCategoriesAndTags() {
//   const [categories, tags] = await Promise.all([
//     Product.distinct("category", { status: "active" }),
//     Product.distinct("tags", { status: "active" }),
//   ]);
//   const combined = new Set([...categories, ...tags].filter(Boolean));
//   return Array.from(combined).sort((a, b) => a.localeCompare(b));
// }

// // Query filter matching "this product belongs to the given category" -
// // either its primary category OR one of its tags.
// export function categoryOrTagFilter(name) {
//   return { $or: [{ category: name }, { tags: name }] };
// }
