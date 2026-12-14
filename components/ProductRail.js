"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";
import Reveal from "./Reveal";
import { useLanguage } from "@/context/LanguageContext";

// style: rail (swipe row) | grid | marquee (auto-scrolling belt) | spotlight (big snap cards)
export default function ProductRail({ title, titleKey, emoji, products, viewAllHref, style = "rail" }) {
  const { t } = useLanguage();
  if (!products || products.length === 0) return null;
  const heading = titleKey ? `${emoji ? emoji + " " : ""}${t(titleKey)}` : title;

  let body;
  if (style === "grid") {
    body = (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {products.map((p) => (
          <div key={p._id} className="card-hover"><ProductCard product={p} /></div>
        ))}
      </div>
    );
  } else if (style === "marquee") {
    const loop = [...products, ...products];
    body = (
      <div className="marquee-wrap overflow-hidden">
        <div className="marquee-track gap-3">
          {loop.map((p, i) => (
            <div key={`${p._id}-${i}`} className="shrink-0 w-[168px] sm:w-[200px] mr-3"><ProductCard product={p} /></div>
          ))}
        </div>
      </div>
    );
  } else if (style === "spotlight") {
    body = (
      <div className="flex gap-4 overflow-x-auto scrollbar-none pb-2 snap-x snap-mandatory">
        {products.map((p) => (
          <div key={p._id} className="shrink-0 w-[260px] sm:w-[320px] snap-center card-hover"><ProductCard product={p} /></div>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
        {products.map((p) => (
          <div key={p._id} className="shrink-0 w-[168px] sm:w-[200px] card-hover"><ProductCard product={p} /></div>
        ))}
      </div>
    );
  }

  return (
    <section className="container-gs py-8">
      <Reveal>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl md:text-2xl font-bold section-title">{heading}</h2>
          {viewAllHref && (
            <Link href={viewAllHref} prefetch={true} className="chip hover:brightness-95">
              {t("home.view_all")} <ChevronRight size={16} />
            </Link>
          )}
        </div>
        {body}
      </Reveal>
    </section>
  );
}
