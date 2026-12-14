"use client";

import { useLanguage } from "@/context/LanguageContext";

// "Buy more, save more" panel shown to the right of / below the product info.
export default function ComboOffer({ comboTiers, unitPrice, onSelectQty }) {
  const { t } = useLanguage();
  if (!comboTiers || comboTiers.length === 0) return null;
  const sorted = [...comboTiers].sort((a, b) => a.quantity - b.quantity);

  return (
    <div className="border border-[var(--line)] rounded-xl p-4 bg-[var(--card)]">
      <h4 className="font-semibold mb-3 text-sm">🎁 {t("product.combo_offer_title")}</h4>
      <div className="flex flex-col gap-2">
        <button
          onClick={() => onSelectQty?.(1)}
          className="flex justify-between items-center border border-[var(--line)] rounded-lg px-3 py-2 text-sm hover:border-[var(--pine)] transition-colors"
        >
          <span>Buy 1</span>
          <span className="font-semibold">₹{unitPrice}</span>
        </button>
        {sorted.map((t) => (
          <button
            key={t.quantity}
            onClick={() => onSelectQty?.(t.quantity)}
            className="flex justify-between items-center border border-[var(--marigold)] bg-[var(--marigold)]/10 rounded-lg px-3 py-2 text-sm hover:bg-[var(--marigold)]/20 transition-colors"
          >
            <span>{t.label || `Buy ${t.quantity}`}</span>
            <span className="font-semibold">
              ₹{t.totalPrice}{" "}
              <span className="text-xs text-gray-500 font-normal">
                (₹{(t.totalPrice / t.quantity).toFixed(0)}/pc)
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
