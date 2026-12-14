"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, ShoppingBag, User, Sparkles } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSettings } from "@/context/SettingsContext";

// App-style bottom navigation, phones only.
export default function MobileTabBar() {
  const path = usePathname() || "/";
  const { count } = useCart();
  const settings = useSettings();
  if (path.startsWith("/admin")) return null;

  const tabs = [
    { href: "/", label: "Home", icon: Home },
    { href: "/category/all", label: "Shop", icon: LayoutGrid },
    ...(settings?.features?.quotes !== false ? [{ href: "/request-quote", label: "Quote", icon: Sparkles }] : []),
    { href: "/cart", label: "Cart", icon: ShoppingBag, badge: count },
    { href: "/login", label: "Account", icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 glass border-t border-[var(--line)]">
      <div className="flex justify-around px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        {tabs.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} className={`relative flex flex-col items-center gap-0.5 text-[11px] font-medium px-3 py-1 rounded-xl transition-colors ${active ? "text-[var(--pine)]" : "text-[var(--muted)]"}`}>
              <t.icon size={21} strokeWidth={active ? 2.4 : 1.8} />
              {t.label}
              {t.badge > 0 && <span className="absolute top-0 right-1.5 bg-[var(--coral)] text-white text-[9px] font-bold rounded-full min-w-4 h-4 px-1 flex items-center justify-center">{t.badge}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
