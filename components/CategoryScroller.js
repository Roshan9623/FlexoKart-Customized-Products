"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import Reveal from "./Reveal";

const EMOJI_MAP = {
  gift: "🎁", return: "🎁", bag: "👜", duffle: "👜", sattu: "🌾", food: "🥣", kitchen: "🍳", home: "🏠",
  fashion: "👗", fitness: "🏋️", kids: "🧸", baby: "🍼", accessor: "🎒", electronic: "🎧", outdoor: "🏕️", print: "🖨️", wedding: "💍",
};
function emojiFor(name) {
  const key = String(name).toLowerCase();
  for (const k in EMOJI_MAP) if (key.includes(k)) return EMOJI_MAP[k];
  return "🛍️";
}
const TINTS = ["--pine", "--marigold", "--coral", "--success"];

export default function CategoryScroller({ categories, categoryImages }) {
  const { t } = useLanguage();
  if (!categories?.length) return null;
  return (
    <section className="container-gs py-8">
      <Reveal>
        <h2 className="font-display text-xl md:text-2xl font-bold mb-6 section-title">{t("home.shop_by_category")}</h2>
        <div className="flex gap-4 overflow-x-auto scrollbar-none pb-3 pt-1">
          {categories.map((c, i) => {
            const img = categoryImages?.[c];
            const tint = TINTS[i % TINTS.length];
            return (
              <Link key={c} href={`/category/${encodeURIComponent(c)}`} prefetch className="group flex flex-col items-center gap-2.5 shrink-0 w-24 text-center">
                <div className="w-20 h-20 rounded-3xl flex items-center justify-center text-3xl overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-hover:rotate-3 group-hover:shadow-soft"
                  style={{ background: `color-mix(in srgb, var(${tint}) 16%, var(--card))`, border: `1px solid color-mix(in srgb, var(${tint}) 30%, transparent)` }}>
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt={c} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                  ) : emojiFor(c)}
                </div>
                <span className="text-xs font-medium leading-tight line-clamp-2">{c}</span>
              </Link>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
