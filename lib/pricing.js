// Given a product and a quantity, work out the best applicable price
// using the admin-defined comboTiers (e.g. "buy 2 for 350").
export function getUnitPriceForQty(product, qty) {
  // B2B volume tiers take priority: unit price drops as quantity grows.
  if (product.bulkTiers && product.bulkTiers.length > 0) {
    const tier = [...product.bulkTiers]
      .sort((a, b) => b.minQty - a.minQty)
      .find((t) => qty >= t.minQty);
    const unitPrice = tier ? tier.unitPrice : product.price;
    return { unitPrice, tierUsed: tier || null, lineTotal: +(unitPrice * qty).toFixed(2) };
  }
  if (!product.comboTiers || product.comboTiers.length === 0) {
    return { unitPrice: product.price, tierUsed: null, lineTotal: product.price * qty };
  }
  // pick the highest tier whose quantity is <= qty (best matching discount)
  const sorted = [...product.comboTiers].sort((a, b) => b.quantity - a.quantity);
  const tier = sorted.find((t) => qty >= t.quantity);
  if (!tier) {
    return { unitPrice: product.price, tierUsed: null, lineTotal: product.price * qty };
  }
  const timesTierFits = Math.floor(qty / tier.quantity);
  const remainder = qty % tier.quantity;
  const lineTotal = timesTierFits * tier.totalPrice + remainder * product.price;
  return {
    unitPrice: +(lineTotal / qty).toFixed(2),
    tierUsed: tier,
    lineTotal: +lineTotal.toFixed(2),
  };
}

// The price an admin sets on a product (product.price) is treated as the
// Cash-on-Delivery price. Prepaid (online payment) orders get the site-wide
// prepaidDiscountAmount knocked off automatically - this is what's shown as
// the "main" price everywhere, Meesho-style, with the COD price shown
// smaller underneath.
//
// `eligible` mirrors the per-product "prepaid discount eligible" checkbox in
// the admin ProductForm (same rule checkout uses: only an explicit `false`
// turns the discount off). A product with that box unticked shows its plain
// price everywhere - so the price a customer sees on the product page always
// matches what checkout charges.
export function getPrepaidPrice(price, settings, eligible = true) {
  if (eligible === false) return price;
  const discount = settings?.prepaidDiscountAmount || 0;
  return Math.max(0, +(price - discount).toFixed(2));
}

export function calcDiscountPercent(price, compareAtPrice) {
  if (!compareAtPrice || compareAtPrice <= price) return 0;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}

export function calcEstimatedDelivery(minDays = 3, maxDays = 5) {
  const now = new Date();
  const min = new Date(now);
  min.setDate(now.getDate() + minDays);
  const max = new Date(now);
  max.setDate(now.getDate() + maxDays);
  const fmt = (d) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return { minDate: min, maxDate: max, label: `${fmt(min)} - ${fmt(max)}` };
}

export function generateOrderNumber() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `FK${Date.now().toString().slice(-8)}${rand}`;
}

// Minimum order quantity / step rules (works for pcs AND kg etc, decimals ok).
// Returns an error string or "".
export function validateQty(product, qty) {
  const unit = product.unitLabel || "pcs";
  const moq = Math.max(0.001, Number(product.moq) || 1);
  const step = Math.max(0.001, Number(product.qtyStep) || 1);
  if (!(qty > 0)) return `"${product.title}" ki quantity sahi nahi hai.`;
  if (qty + 1e-9 < moq) return `"${product.title}" ka minimum order ${moq} ${unit} hai.`;
  const steps = (qty - moq) / step;
  if (step !== 1 && Math.abs(steps - Math.round(steps)) > 1e-6)
    return `"${product.title}" ${step} ${unit} ke multiple me hi milta hai (minimum ${moq}).`;
  return "";
}
