"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Clock,
  Tag,
  Users,
  Star,
  MessageSquareText,
  PackagePlus,
  Settings,
  CloudUpload,
  Radio,
  Languages,
  LogOut,
  Palette,
  HardDrive,
  ArrowDownUp,
  FileText,
  Menu,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";
import { BarChart3, Boxes, ShieldCheck, History, ToggleRight, UserCog } from "lucide-react";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, perm: "dashboard" },
  { href: "/admin/products", label: "Products", icon: Package, perm: "products" },
  { href: "/admin/inventory", label: "Inventory / Low Stock", icon: Boxes, perm: "inventory" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, perm: "orders" },
  { href: "/admin/quotes", label: "Quote Requests", icon: FileText, perm: "quotes" },
  { href: "/admin/abandoned", label: "Abandoned Checkouts", icon: Clock, perm: "orders" },
  { href: "/admin/customers", label: "Customers & Approval", icon: Users, perm: "customers" },
  { href: "/admin/reports", label: "Sales Reports", icon: BarChart3, perm: "reports" },
  { href: "/admin/coupons", label: "Coupons", icon: Tag, perm: "marketing" },
  { href: "/admin/broadcast", label: "Live Broadcast", icon: Radio, perm: "marketing" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, perm: "reviews" },
  { href: "/admin/requests", label: "Product Requests", icon: PackagePlus, perm: "reviews" },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquareText, perm: "reviews" },
  { href: "/admin/appearance", label: "Appearance & Content", icon: Palette, perm: "content" },
  { href: "/admin/features", label: "Features & Controls", icon: ToggleRight, perm: "settings" },
  { href: "/admin/settings", label: "Settings", icon: Settings, perm: "settings" },
  { href: "/admin/languages", label: "Languages", icon: Languages, perm: "settings" },
  { href: "/admin/translations", label: "Translations", icon: Languages, perm: "settings" },
  { href: "/admin/data", label: "Import / Export", icon: ArrowDownUp, perm: "data" },
  { href: "/admin/storage", label: "Storage Manager", icon: HardDrive, perm: "data" },
  { href: "/admin/backup", label: "Backup (Google Drive)", icon: CloudUpload, perm: "data" },
  { href: "/admin/activity", label: "Activity Log", icon: History, perm: "activity" },
  { href: "/admin/staff", label: "Staff & Roles", icon: UserCog, perm: "owner" },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState(null);
  useEffect(() => {
    fetch("/api/admin/me").then(async (r) => {
      if (r.status === 401) return router.push("/admin/login");
      setMe(await r.json());
    });
  }, []); // eslint-disable-line
  const visible = NAV.filter((i) => {
    if (!me) return i.perm === "dashboard";
    if (i.perm === "owner") return me.owner;
    return me.owner || me.perms.includes(i.perm);
  });

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  };

  return (
    <div className="min-h-screen flex bg-[#F5F6F1] text-[#16231F]">
      <aside className="w-64 shrink-0 bg-[#0A2B2C] text-white flex flex-col hidden md:flex">
        <div className="p-5 font-display text-xl border-b border-white/10">
          Flexo <span className="text-[#F2A93B]">Admin</span>
          {me && <div className="text-[11px] text-white/50 font-sans mt-1">{me.name}{me.owner ? " · owner" : " · staff"}</div>}
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {visible.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-5 py-2.5 text-sm ${
                  active ? "bg-white/10 text-[#F2A93B]" : "text-white/80 hover:bg-white/5"
                }`}
              >
                <item.icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-5 py-4 text-sm text-white/70 border-t border-white/10 hover:text-white"
        >
          <LogOut size={16} /> Logout
        </button>
      </aside>
      <div className="flex-1 min-w-0">
        <div className="md:hidden bg-[#0A2B2C] text-white p-4 flex items-center justify-between">
          <span className="font-display">Flexo Admin</span>
          <button onClick={() => setOpen((v) => !v)} aria-label="Menu">{open ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
        {open && (
          <div className="md:hidden bg-[#0A2B2C] text-white pb-3">
            {visible.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 px-5 py-2.5 text-sm ${pathname === item.href ? "text-[#F2A93B]" : "text-white/80"}`}>
                <item.icon size={16} /> {item.label}
              </Link>
            ))}
            <button onClick={logout} className="flex items-center gap-3 px-5 py-2.5 text-sm text-white/70"><LogOut size={16} /> Logout</button>
          </div>
        )}
        <div className="p-4 md:p-8">{children}</div>
      </div>
    </div>
  );
}
