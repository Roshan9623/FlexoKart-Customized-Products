// Payment-method rules. PURE functions only (no DB / no server imports), so the
// exact same code runs in the browser (to show the right options) and on the
// server (to enforce them - never trust the browser).

export const DEFAULT_PAYMENT_OPTIONS = {
  cod: { enabled: true, allowedProductIds: [] },
  prepaid: { enabled: true, allowedProductIds: [] },
  partial: {
    enabled: false,
    allowedProductIds: [],
    discountAmount: 0,
    advanceType: "percent", // "percent" | "fixed"
    advanceValue: 30,
  },
};

// Fill in anything missing (old settings documents don't have this block yet)
export function normalizePaymentOptions(raw) {
  const r = raw || {};
  const ids = (v) => (Array.isArray(v) ? v.map(String) : []);
  const num = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : d);
  return {
    cod: {
      enabled: r.cod?.enabled !== false,
      allowedProductIds: ids(r.cod?.allowedProductIds),
    },
    prepaid: {
      enabled: r.prepaid?.enabled !== false,
      allowedProductIds: ids(r.prepaid?.allowedProductIds),
    },
    partial: {
      enabled: r.partial?.enabled === true,
      allowedProductIds: ids(r.partial?.allowedProductIds),
      discountAmount: Math.max(0, num(r.partial?.discountAmount, 0)),
      advanceType: r.partial?.advanceType === "fixed" ? "fixed" : "percent",
      advanceValue: Math.max(0, num(r.partial?.advanceValue, 30)),
    },
  };
}

// Rule for ONE method on ONE product:
//   switch ON  -> available on every product
//   switch OFF -> available only on products the admin added to the special list
function methodOnForProduct(cfg, productId) {
  return cfg.enabled || cfg.allowedProductIds.includes(String(productId));
}

// Which payment methods can be used for this cart?
// A method is offered only if EVERY product in the cart allows it.
//   - Digital products: never COD, never partial (nothing is delivered in cash)
//   - Partial: also respects the per-product "Eligible for partial payment" box
export function getAvailableMethods(rawOptions, products) {
  const opts = normalizePaymentOptions(rawOptions);
  if (!products || products.length === 0) return { cod: false, prepaid: false, partial: false };
  const every = (fn) => products.every(fn);
  return {
    cod: every((p) => p.productType !== "digital" && methodOnForProduct(opts.cod, p._id)),
    prepaid: every((p) => methodOnForProduct(opts.prepaid, p._id)),
    partial: every(
      (p) =>
        p.productType !== "digital" &&
        p.partialPaymentEligible !== false &&
        methodOnForProduct(opts.partial, p._id)
    ),
  };
}

// Works out the partial-payment split for an order.
//   subtotal / couponDiscount / shippingFee : the order numbers
//   cfg : the `partial` block of payment options
// Returns { valid, discount, total, advance, balance }
//   advance = pay online now, balance = pay in cash on delivery
export function calcPartialSplit({ subtotal, couponDiscount = 0, shippingFee = 0 }, cfg) {
  const base = Math.max(0, subtotal - couponDiscount);
  const discount = Math.min(Math.max(0, cfg?.discountAmount || 0), base);
  const total = Math.max(0, +(base - discount + shippingFee).toFixed(2));

  let advance =
    cfg?.advanceType === "fixed"
      ? Math.round(cfg?.advanceValue || 0)
      : Math.round((total * (cfg?.advanceValue || 0)) / 100);
  advance = Math.max(1, advance);

  // If the advance would be the whole amount (or more) there is nothing left
  // to pay on delivery - that is just a prepaid order, so don't offer partial.
  const valid = total >= 2 && advance < total;
  return { valid, discount, total, advance: valid ? advance : 0, balance: valid ? +(total - advance).toFixed(2) : 0 };
}
