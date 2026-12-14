import mongoose from "mongoose";
import AbandonedCheckout from "@/lib/models/AbandonedCheckout";
import Product from "@/lib/models/Product";
import Order from "@/lib/models/Order";
import { getUnitPriceForQty } from "@/lib/pricing";

const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Customer is considered "still on the page" if they typed in the last 10 min
export const ACTIVE_WINDOW_MS = 10 * 60 * 1000;
// Same browser, idle longer than this => treated as a brand-new attempt
export const NEW_ATTEMPT_AFTER_MS = 30 * 60 * 1000;

// Public endpoint input -> safe, size-limited fields. Never trust the client.
export async function sanitizeDraft(body = {}) {
  const a = body.address || {};
  const fields = {
    name: str(a.fullName, 100),
    phone: str(a.phone, 20).replace(/[^\d+]/g, ""),
    email: str(a.email, 120),
    businessName: str(a.businessName, 150),
    address1: str(a.address1, 250),
    address2: str(a.address2, 250),
    landmark: str(a.landmark, 150),
    city: str(a.city, 80),
    pincode: str(a.pincode, 12),
    state: str(a.state, 80),
    country: str(a.country, 60),
    gender: str(body.gender, 20),
    paymentMethod: ["cod", "prepaid", "partial"].includes(body.paymentMethod) ? body.paymentMethod : "",
    couponCode: str(body.couponCode, 40),
    buyNow: !!body.buyNow,
  };

  // Re-read product title/price from the DB so the admin sees trustworthy data
  const items = [];
  let cartValue = 0;
  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  for (const it of rawItems) {
    if (!it?.productId || !mongoose.isValidObjectId(it.productId)) continue;
    const qty = Math.min(99999, Math.max(0.001, Math.round((Number(it.qty) || 1) * 1000) / 1000));
    const product = await Product.findById(it.productId).lean();
    if (!product) continue;
    const { unitPrice, lineTotal } = getUnitPriceForQty(product, qty);
    const extra = (Array.isArray(it.custom) ? it.custom : []).reduce((s, c) => s + (Number(c?.priceAdd) || 0) * (c?.priceMode === "flat" ? 1 : qty), 0);
    cartValue += lineTotal + extra;
    const customText = (Array.isArray(it.custom) ? it.custom : []).map((c) => `${String(c?.label || "").slice(0, 40)}: ${String(c?.display || "").slice(0, 80)}`).join("; ").slice(0, 400);
    items.push({
      productId: String(product._id),
      title: product.title,
      image: product.images?.[0] || "",
      price: unitPrice,
      qty,
      unitLabel: product.unitLabel || "pcs",
      custom: customText,
    });
  }
  fields.items = items;
  fields.cartValue = cartValue;
  return fields;
}

export function hasAnyDetail(f) {
  return !!(f.name || f.phone || f.email || f.address1 || f.address2 || f.landmark || f.city || f.pincode || f.state);
}

// Create or update the draft for this session. Silently ignores a session
// whose order was already completed.
export async function saveDraft(sessionId, fields, extra = {}) {
  if (!sessionId || typeof sessionId !== "string" || sessionId.length > 80) return;
  try {
    // Every checkout ATTEMPT is its own record. If this browser comes back
    // after a gap (>30 min) with the same session id, the old record is kept
    // untouched and a NEW record is created - so the admin sees ALL attempts,
    // not just the latest one.
    const existing = await AbandonedCheckout.findOne({ sessionId }).lean();
    if (existing && !existing.converted) {
      const idle = Date.now() - new Date(existing.lastActivityAt).getTime();
      if (idle > NEW_ATTEMPT_AFTER_MS) {
        sessionId = `${sessionId.slice(0, 60)}~${Date.now().toString(36)}`;
      }
    } else if (existing && existing.converted) {
      return;
    }
    await AbandonedCheckout.findOneAndUpdate(
      { sessionId, converted: false },
      { $set: { ...fields, ...extra, lastActivityAt: new Date() }, $setOnInsert: { sessionId } },
      { upsert: true }
    );
  } catch (err) {
    if (err?.code !== 11000) throw err;
  }
}

// Called when an order is really confirmed (COD tap / Razorpay paid).
export async function markRecovered(order) {
  try {
    if (!order.draftId) return;
    // Only THIS attempt (and its time-split children) is marked recovered.
    // Earlier abandoned attempts of the same person stay visible.
    const base = String(order.draftId).slice(0, 60);
    await AbandonedCheckout.updateMany(
      { converted: false, sessionId: { $in: [order.draftId] } },
      { $set: { converted: true, convertedAt: new Date() } }
    );
  } catch {
    // never block order confirmation because of this
  }
}

// Unified list for the admin page + dashboard count.
export async function getAbandonedList() {
  const drafts = await AbandonedCheckout.find({ converted: false })
    .sort({ lastActivityAt: -1 })
    .limit(300)
    .lean();

  const now = Date.now();
  const entries = drafts.map((d) => ({
    id: String(d._id),
    source: "draft",
    name: d.name,
    phone: d.phone,
    email: d.email,
    businessName: d.businessName,
    address1: d.address1,
    address2: d.address2,
    landmark: d.landmark,
    city: d.city,
    state: d.state,
    pincode: d.pincode,
    items: d.items || [],
    total: d.cartValue,
    paymentMethod: d.paymentMethod,
    stage: d.stage,
    followUpStatus: d.followUpStatus,
    adminNote: d.adminNote,
    lastActivityAt: d.lastActivityAt,
    active: now - new Date(d.lastActivityAt).getTime() < ACTIVE_WINDOW_MS,
  }));

  // Older "pending_payment" orders (created before this feature existed, or
  // whose draft is missing) are shown too so nothing is lost.
  const draftPhones = new Set(drafts.map((d) => d.phone).filter(Boolean));
  const pending = await Order.find({ status: "pending_payment" })
    .sort({ createdAt: -1 })
    .limit(300)
    .lean();
  for (const o of pending) {
    if (o.address?.phone && draftPhones.has(o.address.phone)) continue;
    entries.push({
      id: String(o._id),
      source: "order",
      name: o.address?.fullName || "",
      phone: o.address?.phone || "",
      email: o.address?.email || "",
      address1: o.address?.address1 || "",
      address2: o.address?.address2 || "",
      landmark: o.address?.landmark || "",
      city: o.address?.city || "",
      state: o.address?.state || "",
      pincode: o.address?.pincode || "",
      items: (o.items || []).map((i) => ({ title: i.title, image: i.image, price: i.price, qty: i.qty })),
      total: o.total,
      paymentMethod: o.paymentMethod,
      stage: "payment_started",
      followUpStatus: "",
      adminNote: "",
      lastActivityAt: o.createdAt,
      active: now - new Date(o.createdAt).getTime() < ACTIVE_WINDOW_MS,
    });
  }

  entries.sort((a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt));
  return entries;
}

