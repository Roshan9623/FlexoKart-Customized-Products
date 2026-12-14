"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2, ShoppingBag, Palette } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { getUnitPriceForQty } from "@/lib/pricing";
import { customExtra, fmtQty, roundQty } from "@/lib/customization";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";

export default function CartPage() {
  const { items, updateQty, removeItem, loaded } = useCart();
  const router = useRouter();
  const { t } = useLanguage();
  const settings = useSettings();

  if (!loaded) return null;

  if (items.length === 0) {
    return (
      <div className="container-gs py-20 text-center">
        <div className="w-24 h-24 rounded-full bg-[var(--pine)]/10 text-[var(--pine)] flex items-center justify-center mx-auto mb-5 float-slow"><ShoppingBag size={40} /></div>
        <h1 className="font-display text-2xl font-bold mb-2">{t("cart.empty_title")}</h1>
        <p className="text-[var(--muted)] mb-6">Shopping shuru karein aur products yahan dikhenge.</p>
        <Link href="/category/all" className="btn-primary px-8 py-3 inline-block">{t("home.shop_now")}</Link>
      </div>
    );
  }

  const lines = items.map((item) => {
    const base = getUnitPriceForQty({ price: item.price, comboTiers: item.comboTiers, bulkTiers: item.bulkTiers }, item.qty);
    const extra = customExtra(item.custom, item.qty);
    return { ...item, tierUsed: base.tierUsed, unitPrice: +(base.unitPrice + extra.perUnit).toFixed(2), lineTotal: +(base.lineTotal + extra.total).toFixed(2) };
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  const prepaidDiscount = settings?.prepaidDiscountAmount || 0;
  const allPrepaidEligible = items.every((i) => i.prepaidDiscountEligible !== false);
  const showPrepaidHint = prepaidDiscount > 0 && allPrepaidEligible;

  return (
    <div className="container-gs py-8 grid md:grid-cols-3 gap-8">
      <div className="md:col-span-2 flex flex-col gap-4">
        <h1 className="font-display text-2xl md:text-3xl font-extrabold mb-1">{t("cart.title")} <span className="text-[var(--muted)] text-lg font-medium">({items.length})</span></h1>
        {lines.map((item) => {
          const step = Number(item.qtyStep) || 1;
          const moq = Number(item.moq) || 1;
          const unit = item.unitLabel || "pcs";
          return (
            <div key={item.lineId || item.productId} className="flex gap-4 bg-[var(--card)] border border-[var(--line)] rounded-3xl p-4 card-hover">
              {item.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.title} className="w-24 h-24 object-cover rounded-2xl" />
              )}
              <div className="flex-1 min-w-0">
                <Link href={`/product/${item.slug}`} className="font-semibold line-clamp-2 hover:text-[var(--pine)]">{item.title}</Link>
                <p className="text-xs text-[var(--muted)] mt-0.5">₹{item.unitPrice} / {unit}</p>
                {item.tierUsed && <p className="text-xs text-[var(--success)] font-semibold mt-0.5">{item.tierUsed.label || "Bulk price"} applied</p>}

                {item.custom?.length > 0 && (
                  <div className="mt-2 bg-[var(--pine)]/5 border border-[var(--pine)]/15 rounded-xl px-3 py-2 text-xs flex flex-col gap-0.5">
                    <span className="font-semibold text-[var(--pine)] flex items-center gap-1"><Palette size={12} /> Customization</span>
                    {item.custom.map((c) => (
                      <span key={c.key} className="text-[var(--muted)]"><strong className="text-[var(--ink)]">{c.label}:</strong> {c.type === "image" ? "file attached" : c.display}{c.priceAdd > 0 && ` (+₹${c.priceAdd}${c.priceMode === "flat" ? " once" : "/" + unit})`}</span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center bg-[var(--paper)] border border-[var(--line)] rounded-full">
                    <button onClick={() => { const q = roundQty(item.qty - step); updateQty(item.lineId, q < moq - 1e-9 ? 0 : q); }} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[var(--line)]"><Minus size={14} /></button>
                    <span className="min-w-14 text-center text-sm font-semibold">{fmtQty(item.qty)} {unit}</span>
                    <button onClick={() => updateQty(item.lineId, roundQty(item.qty + step))} className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[var(--line)]"><Plus size={14} /></button>
                  </div>
                  <span className="font-display font-bold text-lg">₹{item.lineTotal}</span>
                </div>
              </div>
              <button onClick={() => removeItem(item.lineId)} className="self-start text-[var(--muted)] hover:text-[var(--coral)] p-1"><Trash2 size={18} /></button>
            </div>
          );
        })}
      </div>

      <div className="bg-[var(--card)] border border-[var(--line)] rounded-3xl p-6 h-fit md:sticky md:top-32 shadow-soft">
        <h2 className="font-display font-bold text-lg mb-4">{t("cart.order_summary")}</h2>
        <div className="flex justify-between text-sm mb-2"><span>{t("cart.subtotal")}</span><span className="font-semibold">₹{subtotal}</span></div>
        {showPrepaidHint && (
          <div className="flex justify-between text-sm mb-2 text-[var(--success)] font-semibold"><span>Prepaid (Online) price</span><span>₹{Math.max(0, subtotal - prepaidDiscount)}</span></div>
        )}
        <p className="text-xs text-[var(--muted)] mb-5">Shipping aur discount checkout par calculate hoga.</p>
        <button onClick={() => router.push("/checkout")} className="w-full btn-accent py-3.5">{t("cart.checkout")}</button>
        <Link href="/category/all" className="block text-center text-sm text-[var(--pine)] font-medium mt-3 hover:underline">← Aur shopping karein</Link>
      </div>
    </div>
  );
}
