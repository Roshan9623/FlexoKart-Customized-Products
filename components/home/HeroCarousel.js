"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import useSwipe from "@/lib/useSwipe";

const HEIGHTS = { sm: "h-[300px] md:h-[360px]", md: "h-[380px] md:h-[480px]", lg: "h-[440px] md:h-[600px]" };

// config (all admin controlled): style slide|fade|zoom|stack, autoplay,
// intervalSec, showArrows, showDots, height sm|md|lg. Each slide can be
// hidden (enabled=false) and aligned left|center|right.
export default function HeroCarousel({ slides: all, fallbackTagline, config = {} }) {
  const slides = (all || []).filter((s) => s.enabled !== false);
  const style = config.style || "slide";
  const autoplay = config.autoplay !== false;
  const interval = Math.max(2, Number(config.intervalSec) || 4.5) * 1000;
  const [active, setActive] = useState(0);
  const hasSlides = slides.length > 0;

  const next = useCallback(() => setActive((i) => (hasSlides ? (i + 1) % slides.length : 0)), [hasSlides, slides.length]);
  const prev = useCallback(() => setActive((i) => (hasSlides ? (i - 1 + slides.length) % slides.length : 0)), [hasSlides, slides.length]);
  const { handlers, dragX, dragging } = useSwipe({ onSwipeLeft: next, onSwipeRight: prev });

  useEffect(() => {
    if (!autoplay || !hasSlides || slides.length <= 1 || dragging) return;
    const id = setInterval(next, interval);
    return () => clearInterval(id);
  }, [autoplay, hasSlides, slides.length, next, active, dragging, interval]);

  if (!hasSlides) {
    return (
      <section className="relative mesh rounded-[28px] overflow-hidden">
        <div className="blob w-64 h-64 bg-white/30 -top-16 right-10" />
        <div className="relative px-6 md:px-14 py-14 md:py-24 max-w-2xl">
          <span className="chip !bg-white/20 !text-white mb-4">{fallbackTagline || "Bulk • Custom • Everyday"}</span>
          <h1 className="font-display text-3xl md:text-6xl font-extrabold text-white leading-[1.05] mb-4">Gifts, bags &amp; essentials — <span className="text-[var(--marigold)]">made your way.</span></h1>
          <p className="text-white/80 mb-7 md:text-lg">Bulk pricing, customization and fast dispatch across India.</p>
          <div className="flex gap-3 flex-wrap">
            <Link href="/category/all" className="btn-accent px-7 py-3.5">Shop Now</Link>
            <Link href="/request-quote" className="px-7 py-3.5 rounded-full border border-white/40 text-white hover:bg-white/10">Get Custom Quote</Link>
          </div>
        </div>
      </section>
    );
  }

  const content = (slide) => {
    const align = slide.align === "center" ? "items-center text-center mx-auto" : slide.align === "right" ? "items-end text-right ml-auto" : "items-start";
    return (
      <div className={`relative container-gs h-full flex flex-col justify-center max-w-lg ${slide.align === "center" ? "mx-auto" : ""} ${slide.align === "right" ? "ml-auto" : ""}`}>
        <div className={`flex flex-col ${align}`}>
          {slide.title && <h1 className="font-display text-2xl md:text-5xl font-extrabold text-white leading-[1.08] mb-3">{slide.title}</h1>}
          {slide.subtitle && <p className="text-white/80 mb-5 text-sm md:text-base line-clamp-3">{slide.subtitle}</p>}
          {slide.buttonText && slide.buttonLink && (
            <Link href={slide.buttonLink} className="btn-accent inline-block w-fit px-6 py-2.5 md:px-8 md:py-3.5">
              {slide.buttonText}
            </Link>
          )}
        </div>
      </div>
    );
  };
  const bg = (slide, zoom) => (
    <>
      {slide.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={slide.imageUrl} alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover select-none" style={zoom ? { transform: "scale(1.12)", transition: "transform 6s ease-out" } : undefined} />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--pine-dark)]/90 via-[var(--pine-dark)]/45 to-transparent" />
    </>
  );

  return (
    <section className={`relative ${HEIGHTS[config.height] || HEIGHTS.md} overflow-hidden bg-[var(--pine)] rounded-[28px]`} style={{ touchAction: "pan-y" }} {...handlers}>
      {style === "slide" ? (
        <div className="flex h-full" style={{ transform: `translateX(calc(${-active * 100}% + ${dragX}px))`, transition: dragging ? "none" : "transform 450ms ease" }}>
          {slides.map((slide, i) => (
            <div key={i} className="relative h-full min-w-full shrink-0">{bg(slide)}{content(slide)}</div>
          ))}
        </div>
      ) : (
        slides.map((slide, i) => {
          const on = i === active;
          const anim =
            style === "fade" ? { opacity: on ? 1 : 0, transition: "opacity 800ms ease" }
            : style === "zoom" ? { opacity: on ? 1 : 0, transform: on ? "scale(1)" : "scale(1.06)", transition: "opacity 800ms ease, transform 1200ms ease" }
            : { opacity: on ? 1 : 0, transform: on ? "translateY(0)" : "translateY(28px)", transition: "opacity 600ms ease, transform 600ms ease" }; // stack
          return (
            <div key={i} className="absolute inset-0" style={{ ...anim, pointerEvents: on ? "auto" : "none", zIndex: on ? 2 : 1 }}>
              {bg(slide, style === "zoom" && on)}{content(slide)}
            </div>
          );
        })
      )}

      {config.showArrows !== false && slides.length > 1 && (
        <>
          <button onClick={prev} aria-label="Previous" className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white items-center justify-center"><ChevronLeft /></button>
          <button onClick={next} aria-label="Next" className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white items-center justify-center"><ChevronRight /></button>
        </>
      )}
      {config.showDots !== false && slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {slides.map((_, i) => (
            <button key={i} onClick={() => setActive(i)} aria-label={`Slide ${i + 1}`} className={`h-2 rounded-full transition-all ${i === active ? "w-6 bg-[var(--marigold)]" : "w-2 bg-white/50"}`} />
          ))}
        </div>
      )}
    </section>
  );
}
