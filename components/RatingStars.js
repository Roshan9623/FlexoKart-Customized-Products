"use client";
import { Star } from "lucide-react";

// Renders each star with a precise 0-100% fill (not just full/empty), so a
// value like 4.5 actually shows 4 full stars + one HALF star, instead of
// always rounding down to whole stars.
export default function RatingStars({ value = 0, count, size = 14, showValue = false }) {
  const clamped = Math.max(0, Math.min(5, value || 0));
  return (
    <div className="flex items-center gap-1">
      {showValue && <span className="text-xs font-medium text-gray-700">{clamped.toFixed(1)}</span>}
      <div className="flex text-[var(--marigold)]">
        {[1, 2, 3, 4, 5].map((n) => {
          const fillPercent = Math.round(Math.max(0, Math.min(1, clamped - (n - 1))) * 100);
          return (
            <span key={n} className="relative inline-block" style={{ width: size, height: size }}>
              <Star size={size} fill="none" strokeWidth={1.5} className="absolute inset-0 text-gray-300" />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fillPercent}%` }}>
                <Star size={size} fill="currentColor" strokeWidth={1.5} />
              </span>
            </span>
          );
        })}
      </div>
      {typeof count === "number" && (
        <span className="text-xs text-gray-500">({count})</span>
      )}
    </div>
  );
}
