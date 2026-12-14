"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Minus, Plus, ShieldCheck, Truck, MessageCircle } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { getUnitPriceForQty, calcEstimatedDelivery, validateQty } from "@/lib/pricing";
import { resolveCustomization, roundQty, fmtQty } from "@/lib/customization";
import PriceTag from "@/components/PriceTag";
import RatingStars from "@/components/RatingStars";
import CountdownTimer from "@/components/CountdownTimer";
import ComboOffer from "@/components/ComboOffer";
import BulkTiers from "@/components/BulkTiers";
import CustomizationForm from "@/components/CustomizationForm";
import Badges from "@/components/Badges";
import ProductRail from "@/components/ProductRail";
import { useLanguage } from "@/context/LanguageContext";
import useSwipe from "@/lib/useSwipe";

// Descriptions are admin-pasted HTML, often with many large images: make them lazy.
function addLazyLoadingToImages(html) {
  if (!html) return html;
  return html.replace(/<img(?![^>]*\bloading=)([^>]*)>/gi, '<img loading="lazy" decoding="async"$1>');
}

export default function ProductDetailClient({ product, reviews, related, settings }) {
  const [activeImage, setActiveImage] = useState(0);
  const lazyDescription = useMemo(() => addLazyLoadingToImages(product.description), [product.description]);
  const moq = Math.max(0.001, Number(product.moq) || 1);
  const step = Math.max(0.001, Number(product.qtyStep) || 1);
  const unit = product.unitLabel || "pcs";
  const [qty, setQty] = useState(roundQty(moq));
  const [custom, setCustom] = useState({}); // customer's customization answers

  const imageCount = product.images?.length || 0;
  const { handlers: swipeHandlers, dragX, dragging } = useSwipe({
    onSwipeLeft: () => setActiveImage((i) => Math.min(i + 1, imageCount - 1)),
    onSwipeRight: () => setActiveImage((i) => Math.max(i - 1, 0)),
  });
  const { addItem, setBuyNowItem } = useCart();
  const router = useRouter();
  const { t } = useLanguage();

  const customOn = product.customization?.enabled && settings?.features?.customization !== false;
  const submitted = Object.entries(custom).map(([key, value]) => ({ key, value }));
  const live = customOn ? resolveCustomization(product, submitted, { lenient: true }) : { entries: [], perUnit: 0, flat: 0 };

  const { unitPrice: tierPrice, lineTotal: baseTotal } = getUnitPriceForQty(product, qty);
  const unitPrice = +(tierPrice + live.perUnit).toFixed(2);
  const lineTotal = +(baseTotal + live.perUnit * qty + live.flat).toFixed(2);

  const delivery = settings?.showEstimatedDelivery && calcEstimatedDelivery(settings.estimatedDeliveryDaysMin, settings.estimatedDeliveryDaysMax);

  const normalizeQty = (raw) => {
    let q = Math.max(moq, Number(raw) || moq);
    const steps = Math.round((q - moq) / step);
    q = moq + steps * step;
    return roundQty(Math.min(q, product.stock > 0 ? Math.max(product.stock, moq) : 99999));
  };

  // validates quantity + customization; returns entries or null (and shows the error)
  const prepare = () => {
    if (settings?.features?.enforceMoq !== false) {
      const qErr = validateQty(product, qty);
      if (qErr) { toast.error(qErr); return null; }
    }
    if (!customOn) return [];
    const r = resolveCustomization(product, submitted);
    if (r.error) { toast.error(r.error); document.getElementById("customization-box")?.scrollIntoView({ behavior: "smooth", block: "center" }); return null; }
    return r.entries;
  };

  const handleAddToCart = () => {
    const entries = prepare();
    if (!entries) return;
    addItem(product, qty, entries);
    toast.success("Cart me add ho gaya!");
  };
  const handleBuyNow = () => {
    const entries = prepare();
    if (!entries) return;
    setBuyNowItem(product, qty, entries);
    router.push("/checkout?buyNow=1");
  };

  const wa = (settings?.whatsappNumber || "").replace(/\D/g, "");

  return (
    <div className="container-gs py-6 md:py-10">
      <div className="grid md:grid-cols-2 gap-8 lg:gap-14">
        {/* ---------- gallery ---------- */}
        <div className="min-w-0 md:sticky md:top-32 h-fit">
          <div className="relative aspect-square bg-[var(--card)] border border-[var(--line)] rounded-3xl overflow-hidden mb-3 shadow-soft" style={{ touchAction: "pan-y" }} {...swipeHandlers}>
            <div className="flex h-full" style={{ transform: `translateX(calc(${-activeImage * 100}% + ${dragX}px))`, transition: dragging ? "none" : "transform 300ms ease" }}>
              {(product.images || []).map((img, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={img} alt={product.title} draggable={false} className="w-full h-full min-w-full object-cover shrink-0 select-none" />
              ))}
            </div>
            {imageCount > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 glass rounded-full px-2.5 py-1.5">
                {product.images.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === activeImage ? "w-5 bg-[var(--pine)]" : "w-1.5 bg-[var(--muted)]/50"}`} />)}
              </div>
            )}
          </div>
          {imageCount > 1 && (
            <div className="flex gap-2 overflow-x-auto scrollbar-none" style={{ flexWrap: "nowrap" }}>
              {product.images.map((img, i) => (
                <button key={i} onClick={() => setActiveImage(i)} className={`rounded-2xl overflow-hidden border-2 transition-all ${activeImage === i ? "border-[var(--pine)] scale-105" : "border-transparent opacity-70"}`} style={{ width: 68, height: 68, minWidth: 68, flexShrink: 0 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" width={68} height={68} className="w-full h-full object-cover block" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- info ---------- */}
        <div className="flex flex-col gap-5 min-w-0">
          <div>
            <span className="chip mb-2">{product.category}</span>
            <h1 className="font-display text-2xl md:text-4xl font-extrabold leading-tight">{product.title}</h1>
          </div>

          {product.ratingEnabled && <RatingStars value={product.ratingValue} count={product.ratingCount} size={18} showValue={!!settings?.showRatingNumber} />}

          <div className="flex items-end gap-3 flex-wrap">
            <PriceTag price={unitPrice} compareAtPrice={product.compareAtPrice} size="lg" unit={unit} prepaidDiscountEligible={product.prepaidDiscountEligible} />
          </div>

          <CountdownTimer countdowns={product.countdown} />

          {/* quantity */}
          <div className="rounded-2xl bg-[var(--card)] border border-[var(--line)] p-4 flex flex-wrap items-center gap-4 justify-between">
            <div>
              <p className="text-sm font-semibold">{t("product.quantity")} <span className="text-[var(--muted)] font-normal">({unit})</span></p>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Min. {fmtQty(moq)} {unit}{step !== 1 && <> · {fmtQty(step)} {unit} ke step me</>}
                {product.leadTimeDays > 0 && <> · Dispatch {product.leadTimeDays} din</>}
              </p>
            </div>
            <div className="flex items-center bg-[var(--paper)] border border-[var(--line)] rounded-full">
              <button onClick={() => setQty((q) => normalizeQty(q - step))} className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-[var(--line)]" aria-label="Kam karein"><Minus size={16} /></button>
              <input type="number" inputMode="decimal" step="any" value={qty} onChange={(e) => setQty(e.target.value)} onBlur={(e) => setQty(normalizeQty(e.target.value))}
                className="w-16 text-center bg-transparent font-semibold outline-none" />
              <button onClick={() => setQty((q) => normalizeQty(Number(q) + step))} className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-[var(--line)]" aria-label="Zyada karein"><Plus size={16} /></button>
            </div>
          </div>

          {customOn && (
            <div id="customization-box">
              <CustomizationForm config={product.customization} values={custom} onChange={setCustom} unit={unit} />
            </div>
          )}

          {settings?.features?.showStockOnProduct && product.stock <= (product.lowStockThreshold || settings?.inventory?.lowStockThreshold || 10) && (
            <p className="text-sm text-[var(--coral)] font-semibold">{product.stock > 0 ? `Sirf ${fmtQty(product.stock)} ${unit} bache hain` : "Out of stock"}</p>
          )}

          {/* total */}
          <div className="rounded-2xl p-4 border border-[var(--pine)]/25 bg-[color-mix(in_srgb,var(--pine)_6%,var(--card))]">
            <div className="flex justify-between items-baseline">
              <span className="text-sm text-[var(--muted)]">{fmtQty(qty)} {unit} × ₹{unitPrice}{live.flat > 0 && ` + ₹${live.flat} one-time`}</span>
              <span className="font-display text-2xl font-extrabold text-[var(--pine)]">₹{lineTotal}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {!product.quoteOnly && (
              <>
                <button onClick={handleAddToCart} className="flex-1 min-w-[140px] btn-ghost py-3.5">{t("product.add_to_cart")}</button>
                <button onClick={handleBuyNow} className="flex-1 min-w-[140px] btn-accent py-3.5">{t("product.buy_now")}</button>
              </>
            )}
            {settings?.features?.quotes !== false && (
              <a href={`/request-quote?product=${encodeURIComponent(product.title)}&qty=${qty}&pid=${product._id}`} className="flex-1 min-w-[140px] text-center btn-primary py-3.5">Get Bulk Quote</a>
            )}
          </div>

          {wa && (
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, mujhe "${product.title}" ke baare me puchna hai (${fmtQty(qty)} ${unit}).`)}`} target="_blank" rel="noreferrer"
              className="flex items-center gap-2 text-sm font-medium text-[#1a9a50] hover:underline w-fit"><MessageCircle size={17} /> WhatsApp par poochein</a>
          )}

          <BulkTiers product={product} onSelectQty={(q) => setQty(normalizeQty(q))} />
          <ComboOffer comboTiers={product.comboTiers} unitPrice={product.price} onSelectQty={setQty} />

          <div className="grid grid-cols-2 gap-3 text-xs">
            {delivery && product.productType !== "digital" && (
              <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--line)] rounded-xl p-3"><Truck size={18} className="text-[var(--pine)]" /> {t("product.estimated_delivery")}: <strong>{delivery.label}</strong></div>
            )}
            <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--line)] rounded-xl p-3"><ShieldCheck size={18} className="text-[var(--success)]" /> Secure checkout & genuine quality</div>
          </div>
          {product.productType === "digital" && <p className="text-sm text-[var(--success)] font-medium">📥 Instant download after purchase — no shipping needed</p>}

          <Badges badges={product.badges} />

          {product.description && (
            <div className="prose prose-sm max-w-none mt-2 bg-[var(--card)] border border-[var(--line)] rounded-2xl p-5" dangerouslySetInnerHTML={{ __html: lazyDescription }} />
          )}
        </div>
      </div>

      {settings?.showReviews && <ReviewsSection productId={product._id} reviews={reviews} />}
      <ProductRail title={t("product.related_products")} products={related} />
    </div>
  );
}

function ReviewsSection({ productId, reviews }) {
  const { t } = useLanguage();
  const [list, setList] = useState(reviews);
  const [form, setForm] = useState({ name: "", rating: 5, comment: "" });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.comment) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, ...form }),
      });
      const data = await res.json();
      if (data.review) {
        setList((prev) => [data.review, ...prev]);
        setForm({ name: "", rating: 5, comment: "" });
        toast.success("Review submit ho gaya, dhanyavaad!");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-14 border-t border-[var(--line)] pt-10 grid md:grid-cols-2 gap-10">
      <div>
        <h2 className="font-display text-2xl font-bold mb-4">{t("product.reviews_title")}</h2>
        {list.length === 0 && <p className="text-gray-500">Abhi koi review nahi hai. Pehla review aap dein!</p>}
        <div className="flex flex-col gap-4">
          {list.map((r) => (
            <div key={r._id} className="border border-[var(--line)] bg-[var(--card)] rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium">{r.name}</span>
                <RatingStars value={r.rating} size={14} />
              </div>
              <p className="text-sm text-gray-600">{r.comment}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-display text-xl mb-4">{t("product.write_review")}</h3>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            required
            placeholder="Aapka naam"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="border border-[var(--line)] rounded-lg px-3 py-2"
          />
          <select
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: +e.target.value })}
            className="border border-[var(--line)] rounded-lg px-3 py-2"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} Star{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
          <textarea
            required
            placeholder="Apna experience likhein..."
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            className="border border-[var(--line)] rounded-lg px-3 py-2 min-h-[100px]"
          />
          <button
            disabled={submitting}
            className="btn-primary py-3 disabled:opacity-60"
          >
            {submitting ? "..." : t("product.submit_review")}
          </button>
        </form>
      </div>
    </section>
  );
}
