"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";

// lucide-react no longer ships brand icons, so simple inline SVGs are used here
const Facebook = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" {...props}>
    <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z" />
  </svg>
);
const Instagram = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);
const Youtube = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" {...props}>
    <path d="M22.5 6.2a2.8 2.8 0 0 0-2-2C18.7 3.7 12 3.7 12 3.7s-6.7 0-8.5.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1 12a29 29 0 0 0 .5 5.8 2.8 2.8 0 0 0 2 2c1.8.5 8.5.5 8.5.5s6.7 0 8.5-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 23 12a29 29 0 0 0-.5-5.8ZM9.8 15.5v-7l6 3.5-6 3.5Z" />
  </svg>
);
const Twitter = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" {...props}>
    <path d="M20 3h3l-7.8 8.9L24 21h-6.6l-5.2-6.8L6.2 21H3.1l8.3-9.5L2.5 3h6.8l4.7 6.2L20 3Zm-1.2 16.2h1.8L7.2 4.7H5.3l13.5 14.5Z" />
  </svg>
);

export default function Footer() {
  const settings = useSettings();
  const { t } = useLanguage();
  const social = settings?.socialLinks || {};
  const name = settings?.siteName || "Flexo Kart";
  const wa = (settings?.whatsappNumber || "").replace(/\D/g, "");

  const Col = ({ title, children }) => (
    <div>
      <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">{title}</h4>
      <ul className="flex flex-col gap-2.5 text-sm text-white/65">{children}</ul>
    </div>
  );
  const L = ({ href, children }) => (
    <li><Link href={href} className="hover:text-[var(--marigold)] transition-colors">{children}</Link></li>
  );

  return (
    <footer className="mt-20 relative overflow-hidden bg-[var(--pine-dark)] text-white">
      <div className="blob w-72 h-72 bg-[var(--pine)] -top-24 -left-20" />
      <div className="blob w-72 h-72 bg-[var(--coral)] -bottom-32 right-0 opacity-30" />

      <div className="container-gs relative pt-14 pb-8">
        {settings?.features?.quotes !== false && (
          <div className="rounded-3xl bg-white/10 border border-white/15 backdrop-blur p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-5 mb-12">
            <div>
              <h3 className="font-display text-xl md:text-2xl font-bold">Return gifts, bulk or customized order?</h3>
              <p className="text-white/70 text-sm mt-1">Batao kya chahiye — hum best rate aur design ke saath quote bhejenge.</p>
            </div>
            <div className="flex gap-3 shrink-0">
              <Link href="/request-quote" className="btn-accent px-6 py-3 text-sm">Get Quote</Link>
              {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="px-6 py-3 text-sm rounded-full border border-white/30 hover:bg-white/10 flex items-center gap-2"><MessageCircle size={16} /> WhatsApp</a>}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-9 h-9 rounded-xl btn-primary flex items-center justify-center font-bold font-display">{name.charAt(0)}</span>
              <span className="font-display text-xl font-bold">{name}</span>
            </div>
            <p className="text-white/60 text-sm leading-relaxed">{settings?.tagline || "Wholesale supply, made easy"}</p>
            <div className="flex gap-3 mt-5">
              {[[social.facebook, Facebook], [social.instagram, Instagram], [social.whatsapp, MessageCircle], [social.youtube, Youtube], [social.twitter, Twitter]].map(([href, Icon], i) =>
                href ? <a key={i} href={href} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-full bg-white/10 hover:bg-[var(--pine)] flex items-center justify-center transition-colors"><Icon size={16} /></a> : null
              )}
            </div>
          </div>

          <Col title="Shop">
            <L href="/category/all">All products</L>
            {settings?.features?.quotes !== false && <L href="/request-quote">Bulk / custom quote</L>}
            <L href="/request-product">{t("nav.request_product")}</L>
            <L href="/track-order">{t("nav.track_order")}</L>
            <L href="/account/orders">{t("footer.my_orders")}</L>
            <L href="/feedback">{t("footer.give_feedback")}</L>
          </Col>

          <Col title="Policies">
            <L href="/policies/wholesale">Wholesale & B2B</L>
            <L href="/policies/shipping">Shipping</L>
            <L href="/policies/refund">Returns & Refunds</L>
            <L href="/policies/terms">Terms of Service</L>
            <L href="/policies/privacy">Privacy</L>
            <L href="/policies/contact">Contact us</L>
          </Col>

          <Col title="Contact">
            {wa && <li>WhatsApp: <a className="text-white hover:text-[var(--marigold)]" href={`https://wa.me/${wa}`}>+{wa}</a></li>}
            <li>Mon–Sat, 10 AM – 7 PM</li>
          </Col>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 text-xs text-white/50 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} {name}. All rights reserved.</span>
          <span>Made for bulk buyers, gifting & everyday needs.</span>
        </div>
      </div>
    </footer>
  );
}
