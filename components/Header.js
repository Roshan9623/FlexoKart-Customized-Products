"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Search, User, Menu, X, PackageSearch, Globe, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { useSettings } from "@/context/SettingsContext";
import ThemeSwitcher from "@/components/ThemeSwitcher";

function LanguageSwitcher({ mobile }) {
  const { languages, lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  if (languages.length <= 1) return null;
  return (
    <div className={mobile ? "" : "relative"}>
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1 text-sm hover:text-[var(--pine)]">
        <Globe size={18} />
        <span className="uppercase">{lang}</span>
      </button>
      {open && (
        <div className={mobile ? "mt-2 flex flex-col gap-1" : "absolute right-0 mt-3 w-40 bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] rounded-xl shadow-soft overflow-hidden z-50"}>
          {languages.map((l) => (
            <button key={l.code} onClick={() => { setLang(l.code); setOpen(false); }}
              className={`text-left px-3 py-2 text-sm hover:bg-[var(--paper)] ${lang === l.code ? "font-semibold text-[var(--pine)]" : ""}`}>
              {l.nativeName || l.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { count } = useCart();
  const { t } = useLanguage();
  const settings = useSettings();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then((d) => setCategories(d.categories || [])).catch(() => {});
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (search.trim()) router.push(`/category/all?search=${encodeURIComponent(search)}`);
  };

  const name = settings?.siteName || "Flexo Kart";
  const quotesOn = settings?.features?.quotes !== false;

  return (
    <header className="sticky top-0 z-40 glass border-b border-[var(--line)]">
      <div className="container-gs flex items-center gap-3 md:gap-5 py-3">
        <button className="md:hidden p-1.5 -ml-1.5 rounded-lg hover:bg-[var(--paper)]" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          {settings?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.logoUrl} alt={name} className="h-9 w-auto" />
          ) : (
            <>
              <span className="w-9 h-9 rounded-xl btn-primary flex items-center justify-center text-lg font-bold font-display">{name.charAt(0)}</span>
              <span className="font-display text-xl font-bold tracking-tight hidden sm:block">{name}</span>
            </>
          )}
        </Link>

        <form onSubmit={submitSearch} className="hidden md:flex flex-1 max-w-2xl items-center bg-[var(--paper)] border border-[var(--line)] focus-within:border-[var(--pine)] rounded-full pl-5 pr-1.5 py-1.5 transition-colors">
          <Search size={17} className="text-[var(--muted)] shrink-0" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("nav.search_placeholder")} className="flex-1 bg-transparent px-3 py-1.5 outline-none text-sm" />
          <button type="submit" className="btn-primary text-sm px-5 py-2">Search</button>
        </form>

        <nav className="hidden md:flex items-center gap-1 ml-auto text-sm">
          <Link href="/track-order" prefetch className="flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-[var(--paper)]"><PackageSearch size={18} /> {t("nav.track_order")}</Link>
          <Link href="/login" prefetch className="flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-[var(--paper)]"><User size={18} /> {t("nav.account")}</Link>
          <ThemeSwitcher />
          <LanguageSwitcher />
          {quotesOn && <Link href="/request-quote" className="btn-accent px-4 py-2 ml-1 flex items-center gap-1.5"><Sparkles size={15} /> Get Quote</Link>}
          <Link href="/cart" prefetch className="relative ml-1 w-11 h-11 rounded-full bg-[var(--pine)] text-white flex items-center justify-center hover:brightness-110 transition" aria-label="Cart">
            <ShoppingBag size={19} />
            {count > 0 && <span className="absolute -top-1 -right-1 bg-[var(--coral)] text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center pop">{count}</span>}
          </Link>
        </nav>

        <Link href="/cart" prefetch className="md:hidden relative ml-auto w-10 h-10 rounded-full bg-[var(--pine)] text-white flex items-center justify-center">
          <ShoppingBag size={18} />
          {count > 0 && <span className="absolute -top-1 -right-1 bg-[var(--coral)] text-white text-[10px] font-bold rounded-full min-w-4 h-4 px-1 flex items-center justify-center">{count}</span>}
        </Link>
      </div>

      <form onSubmit={submitSearch} className="md:hidden container-gs pb-3">
        <div className="flex items-center bg-[var(--paper)] border border-[var(--line)] rounded-full pl-4 pr-1.5 py-1">
          <Search size={16} className="text-[var(--muted)]" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("nav.search_placeholder")} className="flex-1 bg-transparent px-2 py-2 outline-none text-sm" />
        </div>
      </form>

      {/* category pills */}
      <div className="hidden md:block border-t border-[var(--line)]">
        <div className="container-gs flex gap-2 py-2 text-sm overflow-x-auto scrollbar-none">
          <Link href="/category/all" prefetch className="chip whitespace-nowrap">All products</Link>
          {categories.map((c) => (
            <Link key={c} href={`/category/${encodeURIComponent(c)}`} prefetch className="whitespace-nowrap px-3 py-1 rounded-full hover:bg-[var(--paper)] hover:text-[var(--pine)] transition-colors">{c}</Link>
          ))}
          <Link href="/request-product" prefetch className="whitespace-nowrap px-3 py-1 rounded-full text-[var(--pine)] font-medium hover:bg-[var(--paper)] ml-auto">{t("nav.request_product")}</Link>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--card)] px-4 py-4 flex flex-col gap-3 text-sm max-h-[70vh] overflow-y-auto">
          <Link href="/category/all" onClick={() => setMenuOpen(false)} className="font-semibold">All products</Link>
          {categories.map((c) => (
            <Link key={c} href={`/category/${encodeURIComponent(c)}`} prefetch onClick={() => setMenuOpen(false)}>{c}</Link>
          ))}
          <hr className="border-[var(--line)]" />
          <Link href="/request-product" onClick={() => setMenuOpen(false)}>{t("nav.request_product")}</Link>
          <Link href="/track-order" onClick={() => setMenuOpen(false)}>{t("nav.track_order")}</Link>
          <Link href="/login" onClick={() => setMenuOpen(false)}>{t("nav.account")}</Link>
          {quotesOn && <Link href="/request-quote" onClick={() => setMenuOpen(false)} className="btn-accent text-center py-2.5">Get Bulk Quote</Link>}
          <ThemeSwitcher mobile />
          <LanguageSwitcher mobile />
        </div>
      )}
    </header>
  );
}
