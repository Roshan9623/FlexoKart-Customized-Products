"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";

const inp = "border border-[#DDE2D8] rounded-lg px-3 py-2 w-full text-sm";
const card = "bg-white border border-[#DDE2D8] rounded-xl p-5 mb-5";

const FEATURES = [
  ["quotes", "Bulk Quote system", "Get Quote form, buttons aur banner dikhao"],
  ["quoteWhatsapp", "Quote via WhatsApp button", "Admin > Quotes me 'Send on WhatsApp' button"],
  ["customization", "Product customization options", "Customer ko product par naam/logo/colour/packaging chunne ka option"],
  ["buyerApproval", "Buyer approval", "Sirf approve kiye hue buyers hi order kar sakte hain"],
  ["guestCheckout", "Guest checkout", "Bina login ke order allow karo (band karoge to login zaroori)"],
  ["enforceMoq", "MOQ / qty-step enforce", "Minimum order quantity checkout par force karo"],
  ["lowStockAlerts", "Low stock alerts", "Dashboard par low/out of stock warning"],
  ["showStockOnProduct", "'Sirf N bache hain' product page par", "Low stock par customer ko urgency dikhao"],
  ["liveVisitors", "Live visitor tracking", "Dashboard me live count (heartbeat)"],
  ["trackAbandoned", "Abandoned checkout tracking", "Checkout me bhari details save karo"],
  ["activityLog", "Admin activity log", "Kisne kya badla record karo"],
];

export default function FeaturesPage() {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { fetch("/api/admin/settings").then((r) => r.json()).then((d) => setS(d.settings)); }, []);
  if (!s) return <AdminShell><p>Loading...</p></AdminShell>;

  const setIn = (k, sub, v) => setS((p) => ({ ...p, [k]: { ...(p[k] || {}), [sub]: v } }));
  const f = s.features || {};
  const on = (k, def = true) => (f[k] === undefined ? def : f[k]);

  const save = async () => {
    setSaving(true);
    try {
      const body = { features: s.features, inventory: s.inventory, quoteWhatsappTemplate: s.quoteWhatsappTemplate };
      const d = await (await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      d.error ? toast.error(d.error) : toast.success("Save ho gaya (live site par ~30 sec me)");
    } finally { setSaving(false); }
  };

  const Switch = ({ k, label, hint, def = true }) => (
    <label className="flex items-start gap-3 py-2 border-b border-[#EEF0EA] cursor-pointer">
      <input type="checkbox" className="mt-1 w-4 h-4" checked={on(k, def)} onChange={(e) => setIn("features", k, e.target.checked)} />
      <span><span className="block text-sm font-medium">{label}</span><span className="block text-xs text-gray-500">{hint}</span></span>
    </label>
  );

  return (
    <AdminShell>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl">Features & Controls</h1>
        <button onClick={save} disabled={saving} className="bg-[#0F3D3E] text-white px-6 py-2 rounded-full text-sm">{saving ? "Saving..." : "Save All"}</button>
      </div>

      <div className={card}>
        <h2 className="font-semibold mb-2">On / Off switches</h2>
        {FEATURES.map(([k, l, h]) => <Switch key={k} k={k} label={l} hint={h} def={!["buyerApproval", "showStockOnProduct"].includes(k)} />)}
      </div>

      <div className={card}>
        <h2 className="font-semibold mb-3">Inventory</h2>
        <label className="text-xs text-gray-500">Default low-stock limit (is se kam stock par alert)</label>
        <input type="number" min="0" className={`${inp} max-w-[200px]`} value={s.inventory?.lowStockThreshold ?? 10} onChange={(e) => setIn("inventory", "lowStockThreshold", Number(e.target.value))} />
        <p className="text-xs text-gray-400 mt-2">Kisi product ke liye alag limit: Inventory page me.</p>
      </div>

      <div className={card}>
        <h2 className="font-semibold mb-2">Quote WhatsApp message template</h2>
        <textarea rows={6} className={inp} value={s.quoteWhatsappTemplate || ""} onChange={(e) => setS({ ...s, quoteWhatsappTemplate: e.target.value })} />
        <p className="text-xs text-gray-400 mt-1">Variables: {"{name} {site} {product} {qty} {price} {note}"}</p>
      </div>
    </AdminShell>
  );
}
