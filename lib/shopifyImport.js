import Papa from "papaparse";

function slugify(str) {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Parses a Shopify "products_export.csv" and groups the multi-row-per-product
// format (extra image rows have the same Handle but blank Title) into one
// clean product object per Handle, ready to insert into MongoDB.
export function parseShopifyCsv(csvText) {
  const { data } = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const byHandle = new Map();

  for (const row of data) {
    const handle = row["Handle"];
    if (!handle) continue;

    if (!byHandle.has(handle)) {
      byHandle.set(handle, {
        handle,
        title: row["Title"] || "",
        description: row["Body (HTML)"] || "",
        category: row["Product Category"] || row["Type"] || "Uncategorized",
        tags: row["Tags"]
          ? row["Tags"].split(",").map((t) => t.trim()).filter(Boolean)
          : [],
        price: parseFloat(row["Variant Price"]) || 0,
        compareAtPrice: row["Variant Compare At Price"]
          ? parseFloat(row["Variant Compare At Price"])
          : undefined,
        sku: row["Variant SKU"] || "",
        stock: row["Variant Inventory Qty"]
          ? parseInt(row["Variant Inventory Qty"], 10)
          : 100,
        status: row["Status"] === "active" ? "active" : "draft",
        images: [],
        seoTitle: row["SEO Title"] || "",
        seoDescription: row["SEO Description"] || "",
      });
    }

    const product = byHandle.get(handle);
    if (row["Image Src"]) {
      product.images.push(row["Image Src"]);
    }
    // some rows may carry the price/title on a later line for weird exports
    if (!product.title && row["Title"]) product.title = row["Title"];
    if (!product.price && row["Variant Price"]) {
      product.price = parseFloat(row["Variant Price"]) || 0;
    }
  }

  const products = [];
  for (const p of byHandle.values()) {
    if (!p.title) continue; // skip pure image-only rows with no product info at all
    products.push({
      title: p.title,
      slug: slugify(p.handle || p.title),
      description: p.description,
      category: p.category,
      tags: p.tags,
      images: p.images,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      sku: p.sku,
      stock: isNaN(p.stock) ? 100 : p.stock,
      status: p.status,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
    });
  }
  return products;
}
