"use client";

import Link from "next/link";
import { Palette } from "lucide-react";
import RatingStars from "./RatingStars";
import PriceTag from "./PriceTag";
import { calcDiscountPercent, getPrepaidPrice } from "@/lib/pricing";
import { useSettings } from "@/context/SettingsContext";

export default function ProductCard({ product }) {
  const settings = useSettings();
  const hasActiveDeal = (product.countdown || []).some((c) => c.enabled && c.endsAt && new Date(c.endsAt) > new Date());
  const prepaidPrice = getPrepaidPrice(product.price, settings, product.prepaidDiscountEligible);
  const off = calcDiscountPercent(prepaidPrice, product.compareAtPrice);
  const customizable = product.customization?.enabled && settings?.features?.customization !== false;
  const unit = product.unitLabel || "pcs";
  const bulkFrom = product.bulkTiers?.length ? Math.min(...product.bulkTiers.map((t) => t.unitPrice)) : null;

  return (
    <Link
      href={`/product/${product.slug}`}
      prefetch={true}
      className="group flex flex-col bg-[var(--card)] border border-[var(--line)] rounded-2xl overflow-hidden transition-all duration-300 hover:border-[var(--pine)]/40 h-full w-full"
    >
      <div className="relative aspect-square bg-[var(--paper)] overflow-hidden">
        {product.images?.[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.images[0]} alt={product.title} loading="lazy" decoding="async" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
        )}
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
          {off > 0 && <span className="bg-[var(--coral)] text-white text-[11px] font-bold px-2 py-0.5 rounded-full">{off}% OFF</span>}
          {customizable && <span className="bg-[var(--card)]/90 text-[var(--pine)] text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 backdrop-blur"><Palette size={10} /> Customizable</span>}
        </div>
        {hasActiveDeal && <span className="absolute top-2 right-2 bg-[var(--marigold)] text-[#1b1230] text-[10px] font-bold px-2 py-0.5 rounded-full">DEAL</span>}
        <span className="absolute inset-x-2 bottom-2 translate-y-12 group-hover:translate-y-0 transition-transform duration-300 btn-primary text-center text-xs py-2">View details</span>
      </div>
      <div className="p-3 flex flex-col gap-1.5 flex-1">
        <p className="text-sm font-medium line-clamp-2 leading-snug min-h-[2.5em]">{product.title}</p>
        {product.ratingEnabled && <RatingStars value={product.ratingValue} count={product.ratingCount} size={12} showValue={!!settings?.showRatingNumber} />}
        <div className="mt-auto">
          <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} size="sm" unit={unit} prepaidDiscountEligible={product.prepaidDiscountEligible} />
          {bulkFrom !== null && <p className="text-[11px] text-[var(--success)] font-semibold mt-0.5">Bulk: from ₹{bulkFrom}/{unit}</p>}
          {product.moq > 1 && <p className="text-[11px] text-[var(--muted)]">Min. {product.moq} {unit}</p>}
        </div>
      </div>
    </Link>
  );
}
