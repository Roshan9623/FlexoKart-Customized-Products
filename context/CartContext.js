"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { makeLineId, roundQty } from "@/lib/customization";

const CartContext = createContext(null);

const STORAGE_KEY = "fk_cart_v2";
const BUY_NOW_KEY = "fk_buynow_item";

// custom = [{ key, label, type, value, display, priceAdd, priceMode }] chosen by the customer
function toCartLine(product, qty, custom = []) {
  return {
    lineId: makeLineId(product._id, custom),
    productId: product._id,
    title: product.title,
    slug: product.slug,
    image: product.images?.[0] || "",
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    comboTiers: product.comboTiers || [],
    bulkTiers: product.bulkTiers || [],
    moq: product.moq || 1,
    qtyStep: product.qtyStep || 1,
    unitLabel: product.unitLabel || "pcs",
    stock: product.stock,
    productType: product.productType || "physical",
    prepaidDiscountEligible: product.prepaidDiscountEligible !== false,
    custom,
    qty: roundQty(qty),
  };
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {}
  }, [items, loaded]);

  const addItem = useCallback((product, qty = 1, custom = []) => {
    const line = toCartLine(product, qty, custom);
    setItems((prev) => {
      const existing = prev.find((i) => i.lineId === line.lineId);
      if (existing) return prev.map((i) => (i.lineId === line.lineId ? { ...i, qty: roundQty(i.qty + qty) } : i));
      return [...prev, line];
    });
  }, []);

  const updateQty = useCallback((lineId, qty) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.lineId !== lineId)
        : prev.map((i) => (i.lineId === lineId ? { ...i, qty: Math.max(roundQty(qty), i.moq || 1) } : i))
    );
  }, []);

  const removeItem = useCallback((lineId) => setItems((prev) => prev.filter((i) => i.lineId !== lineId)), []);
  const clearCart = useCallback(() => setItems([]), []);

  // "Buy Now" is a separate one-off checkout that never touches the shared cart.
  const setBuyNowItem = useCallback((product, qty = 1, custom = []) => {
    try { window.sessionStorage.setItem(BUY_NOW_KEY, JSON.stringify(toCartLine(product, qty, custom))); } catch {}
  }, []);
  const getBuyNowItem = useCallback(() => {
    try {
      const raw = window.sessionStorage.getItem(BUY_NOW_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }, []);
  const clearBuyNowItem = useCallback(() => {
    try { window.sessionStorage.removeItem(BUY_NOW_KEY); } catch {}
  }, []);

  // badge shows number of different lines (2.5 kg sattu + 10 bags = 2), not total units
  const count = items.length;

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, removeItem, clearCart, count, loaded, setBuyNowItem, getBuyNowItem, clearBuyNowItem }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
