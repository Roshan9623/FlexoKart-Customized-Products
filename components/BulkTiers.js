"use client";

// B2B volume pricing table: "50+ pcs => Rs 90 / pc". Click a row to set qty.
export default function BulkTiers({ product, onSelectQty }) {
  const tiers = [...(product.bulkTiers || [])].sort((a, b) => a.minQty - b.minQty);
  if (tiers.length === 0) return null;
  const unit = product.unitLabel || "pcs";
  const moq = product.moq || 1;
  return (
    <div className="border border-[var(--line)] rounded-2xl p-4 bg-[var(--card)] reveal-in">
      <h4 className="font-semibold mb-3 text-sm">📦 Bulk Pricing (jitna zyada, utna sasta)</h4>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onSelectQty?.(moq)}
          className="flex justify-between items-center border border-[var(--line)] rounded-lg px-3 py-2 text-sm hover:border-[var(--pine)] transition"
        >
          <span>{moq}+ {unit}</span>
          <span className="font-semibold">₹{product.price} / {unit}</span>
        </button>
        {tiers.map((t) => (
          <button
            type="button"
            key={t.minQty}
            onClick={() => onSelectQty?.(t.minQty)}
            className="flex justify-between items-center border border-[var(--marigold)] bg-[var(--marigold)]/10 rounded-xl px-3 py-2 text-sm hover:bg-[var(--marigold)]/20 transition"
          >
            <span>{t.label || `${t.minQty}+ ${unit}`}</span>
            <span className="font-semibold">₹{t.unitPrice} / {unit}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
