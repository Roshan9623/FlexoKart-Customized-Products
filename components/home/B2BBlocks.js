"use client";

import Link from "next/link";
import { BadgePercent, Palette, Truck, ShieldCheck, Star, Scale, Sparkles, Gift } from "lucide-react";
import Reveal from "@/components/Reveal";

export function TrustStrip() {
  const items = [
    { icon: BadgePercent, title: "Bulk Pricing", text: "Jitna zyada, utna sasta", tint: "--pine" },
    { icon: Palette, title: "Customization", text: "Naam, logo, colour, packing", tint: "--coral" },
    { icon: Truck, title: "Pan-India Dispatch", text: "Fast & tracked shipping", tint: "--marigold" },
    { icon: ShieldCheck, title: "Secure & Genuine", text: "Safe payment, quality assured", tint: "--success" },
  ];
  return (
    <section className="container-gs py-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {items.map((it, i) => (
          <Reveal key={it.title} delay={i * 90}>
            <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-4 flex gap-3 items-center card-hover h-full">
              <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: `color-mix(in srgb, var(${it.tint}) 15%, transparent)`, color: `var(${it.tint})` }}>
                <it.icon size={22} />
              </span>
              <div>
                <p className="font-semibold text-sm leading-tight">{it.title}</p>
                <p className="text-xs text-[var(--muted)] mt-0.5">{it.text}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// two big promo tiles under the hero
export function PromoTiles({ quotesOn = true }) {
  return (
    <section className="container-gs pt-2 pb-4">
      <div className="grid md:grid-cols-2 gap-4">
        <Reveal>
          <Link href="/category/all" className="group relative block overflow-hidden rounded-3xl p-7 md:p-9 text-white mesh min-h-[180px]">
            <Gift className="absolute -right-4 -bottom-4 w-36 h-36 opacity-20 group-hover:rotate-12 transition-transform duration-500" />
            <span className="chip !bg-white/20 !text-white">Return gifts</span>
            <h3 className="font-display text-2xl md:text-3xl font-extrabold mt-3 mb-1">Customized Return Gifts</h3>
            <p className="text-white/80 text-sm max-w-xs">Naam, logo aur packing ke saath — shaadi, birthday, corporate sab ke liye.</p>
            <span className="inline-block mt-4 font-semibold underline underline-offset-4">Explore →</span>
          </Link>
        </Reveal>
        {quotesOn && (
          <Reveal delay={120}>
            <Link href="/request-quote" className="group relative block overflow-hidden rounded-3xl p-7 md:p-9 bg-[var(--card)] border border-[var(--line)] min-h-[180px] shadow-soft">
              <Scale className="absolute -right-4 -bottom-4 w-36 h-36 text-[var(--pine)] opacity-10 group-hover:-rotate-12 transition-transform duration-500" />
              <span className="chip">Wholesale</span>
              <h3 className="font-display text-2xl md:text-3xl font-extrabold mt-3 mb-1">Bulk <span className="grad-text">price quote</span></h3>
              <p className="text-[var(--muted)] text-sm max-w-xs">Kg ya pcs me badi quantity? Special rate paane ke liye requirement bhejein.</p>
              <span className="inline-block mt-4 font-semibold text-[var(--pine)] underline underline-offset-4">Request quote →</span>
            </Link>
          </Reveal>
        )}
      </div>
    </section>
  );
}

export function QuoteBanner() {
  return (
    <section className="container-gs py-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] p-8 md:p-14 text-white mesh flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="blob w-56 h-56 bg-white/25 -top-12 -left-8" />
          <div className="relative">
            <h3 className="font-display text-2xl md:text-4xl font-extrabold mb-2">Bade ya customized order ki zaroorat hai?</h3>
            <p className="text-white/80 max-w-xl">Apni requirement batayein — design, quantity aur budget ke hisaab se best quote paayein.</p>
          </div>
          <Link href="/request-quote" className="relative btn-accent px-8 py-4 shrink-0 btn-glow flex items-center gap-2"><Sparkles size={18} /> Get Quote</Link>
        </div>
      </Reveal>
    </section>
  );
}

export function Testimonials({ data }) {
  const items = (data?.items || []).filter((x) => x.visible !== false && x.text);
  if (data?.show === false || items.length === 0) return null;
  return (
    <section className="container-gs py-10">
      <Reveal><h2 className="font-display text-xl md:text-2xl font-bold mb-6 section-title">{data.title || "Customer reviews"}</h2></Reveal>
      <div className="grid md:grid-cols-3 gap-4 md:gap-5">
        {items.map((r, i) => (
          <Reveal key={i} delay={i * 100}>
            <div className="relative bg-[var(--card)] border border-[var(--line)] rounded-3xl p-6 card-hover h-full">
              <span className="absolute top-3 right-5 text-6xl leading-none font-display text-[var(--pine)] opacity-15">“</span>
              <div className="flex gap-0.5 text-[var(--marigold)] mb-3">
                {Array.from({ length: Math.round(r.rating || 5) }).map((_, k) => <Star key={k} size={16} fill="currentColor" />)}
              </div>
              <p className="text-sm leading-relaxed mb-4">{r.text}</p>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full btn-primary flex items-center justify-center text-sm font-bold">{(r.name || "?").charAt(0)}</span>
                <div>
                  <p className="text-sm font-semibold leading-tight">{r.name}</p>
                  {r.company && <p className="text-xs text-[var(--muted)]">{r.company}</p>}
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
