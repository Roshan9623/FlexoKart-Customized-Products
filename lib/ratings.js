// Combines the admin's manually-set "seed" rating (ratingBaseValue,
// ratingBaseCount) with any real customer reviews, so a brand-new product
// can still show a respectable rating, and a real review that comes in
// later blends into it rather than the admin's setting being silently
// overwritten by the first real review.
export function computeDisplayRating(ratingBaseValue, ratingBaseCount, realReviews) {
  const baseValue = ratingBaseValue ?? 4.5;
  const baseCount = ratingBaseCount ?? 0;
  const realCount = realReviews?.length || 0;
  const realSum = (realReviews || []).reduce((s, r) => s + (r.rating || 0), 0);

  const totalCount = baseCount + realCount;
  if (totalCount === 0) {
    return { ratingValue: baseValue, ratingCount: 0 };
  }
  const totalValue = baseValue * baseCount + realSum;
  return {
    ratingValue: +(totalValue / totalCount).toFixed(1),
    ratingCount: totalCount,
  };
}
