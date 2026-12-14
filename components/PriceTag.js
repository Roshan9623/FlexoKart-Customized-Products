"use client";
import { calcDiscountPercent, getPrepaidPrice } from "@/lib/pricing";
import { useSettings } from "@/context/SettingsContext";

// `price` is always the COD price set on the product (unchanged meaning).
// When the admin has set a site-wide prepaid discount, the BIG price shown
// is the prepaid (online payment) price, with the COD price shown smaller
// underneath - same pattern as Meesho/Flipkart.
export default function PriceTag({ price, compareAtPrice, size = "base", prepaidDiscountEligible = true, unit = "" }) {
  const settings = useSettings();
  const prepaidPrice = getPrepaidPrice(price, settings, prepaidDiscountEligible);
  const hasPrepaidDiscount = prepaidPrice < price;
  const displayPrice = hasPrepaidDiscount ? prepaidPrice : price;

  const off = calcDiscountPercent(displayPrice, compareAtPrice);
  const priceClass = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className={`font-bold ${priceClass}`}>₹{displayPrice}{unit && <span className="text-xs font-medium text-[var(--muted)]"> /{unit}</span>}</span>
        {off > 0 && (
          <>
            <span className="text-gray-400 line-through text-sm">₹{compareAtPrice}</span>
            <span className="text-[var(--success)] text-sm font-medium">{off}% off</span>
          </>
        )}
      </div>
      {hasPrepaidDiscount && (
        <span className="text-xs text-gray-500">COD Price: ₹{price}</span>
      )}
    </div>
  );
}
