"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import ProductPicker from "@/components/admin/ProductPicker";
import toast from "react-hot-toast";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";

const HERO_STYLES = [["slide", "Slide (swipe)"], ["fade", "Fade"], ["zoom", "Zoom"], ["stack", "Rise up"]];
const THEMES = ["light", "dark", "ocean", "royal", "sunset", "emerald"];
const STYLES = [["rail", "Swipe row"], ["grid", "Grid"], ["marquee", "Auto-scroll belt"], ["spotlight", "Big spotlight cards"]];
const TYPES = [["deals", "Deals of the Day"], ["featured", "Featured"], ["new_arrivals", "New Arrivals"], ["category", "Category / Tag"], ["custom", "Hand-picked products"]];
const inp = "border border-[#DDE2D8] rounded-lg px-3 py-2 w-full text-sm";
const card = "bg-white border border-[#DDE2D8] rounded-xl p-5 mb-5";

export default function Appearance() {
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetch("/api/admin/settings").then((r) => r.json()).then((d) => setS(d.settings)); }, []);
  if (!s) return <AdminShell><p>Loading...</p></AdminShell>;

  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
  const setIn = (k, sub, v) => setS((p) => ({ ...p, [k]: { ...(p[k] || {}), [sub]: v } }));

  const upload = async (file, key) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const d = await (await fetch("/api/admin/upload", { method: "POST", body: fd })).json();
    if (d.url) { set(key, d.url); toast.success("Upload ho gaya — Save karna mat bhoolna"); } else toast.error(d.error || "Upload fail");
  };

  const sections = s.homeSections || [];
  const updSec = (i, patch) => set("homeSections", sections.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const moveSec = (i, d) => {
    const a = [...sections]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; set("homeSections", a);
  };
  const hero = s.heroSlides || [];
  const updHero = (i, patch) => set("heroSlides", hero.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const uploadHero = async (i, file) => {
    if (!file) return;
    const fd = new FormData(); fd.append("file", file);
    const d = await (await fetch("/api/admin/upload", { method: "POST", body: fd })).json();
    if (d.url) updHero(i, { imageUrl: d.url }); else toast.error(d.error || "Upload fail");
  };
  const items = s.testimonials?.items || [];
  const updT = (i, patch) => setIn("testimonials", "items", items.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  const save = async () => {
    setSaving(true);
    try {
      const body = {
        siteName: s.siteName, tagline: s.tagline, logoUrl: s.logoUrl, faviconUrl: s.faviconUrl,
        whatsappNumber: String(s.whatsappNumber || "").replace(/\D/g, ""),
        metaPixelId: s.metaPixelId, theme: s.theme, b2b: s.b2b, testimonials: s.testimonials,
        homeSections: sections, showReviews: s.showReviews,
        heroSlides: s.heroSlides || [], heroConfig: s.heroConfig,
      };
      const d = await (await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
      d.error ? toast.error(d.error) : toast.success("Save ho gaya (live site par ~30 sec me dikhega)");
    } finally { setSaving(false); }
  };

  return (
    <AdminShell>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl">Website Appearance & Content</h1>
        <button onClick={save} disabled={saving} className="bg-[#0F3D3E] text-white px-6 py-2 rounded-full text-sm">{saving ? "Saving..." : "Save All"}</button>
      </div>

      <div className={card}>
        <h2 className="font-semibold mb-3">Brand</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <div><label className="text-xs text-gray-500">Website name</label><input className={inp} value={s.siteName || ""} onChange={(e) => set("siteName", e.target.value)} /></div>
          <div><label className="text-xs text-gray-500">Tagline</label><input className={inp} value={s.tagline || ""} onChange={(e) => set("tagline", e.target.value)} /></div>
          <div><label className="text-xs text-gray-500">WhatsApp number (country code ke saath)</label><input className={inp} value={s.whatsappNumber || ""} onChange={(e) => set("whatsappNumber", e.target.value)} /></div>
          <div><label className="text-xs text-gray-500">Meta (Facebook) Pixel ID</label><input className={inp} value={s.metaPixelId || ""} onChange={(e) => set("metaPixelId", e.target.value)} /></div>
          {[["logoUrl", "Logo"], ["faviconUrl", "Favicon (browser tab icon)"]].map(([k, l]) => (
            <div key={k}>
              <label className="text-xs text-gray-500">{l}</label>
              <div className="flex items-center gap-3">
                {s[k] && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s[k]} alt="" className="w-10 h-10 object-contain border border-[#DDE2D8] rounded" />}
                <input type="file" accept="image/*" className="text-xs" onChange={(e) => upload(e.target.files?.[0], k)} />
                {s[k] && <button className="text-xs text-[#E8583F]" onClick={() => set(k, "")}>Remove</button>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={card}>
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Hero Banner Slider</h2>
          <button onClick={() => set("heroSlides", [...hero, { title: "", subtitle: "", imageUrl: "", buttonText: "Shop Now", buttonLink: "/category/all", align: "left", enabled: true }])} className="flex items-center gap-1 text-xs bg-[#F2A93B] text-[#0A2B2C] px-3 py-1.5 rounded-full"><Plus size={14} /> Add slide</button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
          <div><label className="text-xs text-gray-500">Animation style</label>
            <select className={inp} value={s.heroConfig?.style || "slide"} onChange={(e) => setIn("heroConfig", "style", e.target.value)}>{HERO_STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label className="text-xs text-gray-500">Height</label>
            <select className={inp} value={s.heroConfig?.height || "md"} onChange={(e) => setIn("heroConfig", "height", e.target.value)}><option value="sm">Small</option><option value="md">Medium</option><option value="lg">Large</option></select></div>
          <div><label className="text-xs text-gray-500">Speed (sec)</label>
            <input type="number" min="2" step="0.5" className={inp} value={s.heroConfig?.intervalSec ?? 4.5} onChange={(e) => setIn("heroConfig", "intervalSec", Number(e.target.value))} /></div>
          <label className="flex items-center gap-2 text-sm mt-5"><input type="checkbox" checked={s.heroConfig?.autoplay !== false} onChange={(e) => setIn("heroConfig", "autoplay", e.target.checked)} /> Autoplay</label>
          <div className="flex flex-col gap-1 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={s.heroConfig?.showArrows !== false} onChange={(e) => setIn("heroConfig", "showArrows", e.target.checked)} /> Arrows</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={s.heroConfig?.showDots !== false} onChange={(e) => setIn("heroConfig", "showDots", e.target.checked)} /> Dots</label>
          </div>
        </div>
        {hero.map((h, i) => (
          <div key={i} className="border border-[#EEF0EA] rounded-lg p-3 mb-3 grid md:grid-cols-6 gap-2 items-center">
            <div className="flex items-center gap-2 md:col-span-2">
              {h.imageUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={h.imageUrl} alt="" className="w-16 h-10 object-cover rounded" />}
              <input type="file" accept="image/*" className="text-xs w-full" onChange={(e) => uploadHero(i, e.target.files?.[0])} />
            </div>
            <input className={inp} placeholder="Title" value={h.title || ""} onChange={(e) => updHero(i, { title: e.target.value })} />
            <input className={inp} placeholder="Subtitle" value={h.subtitle || ""} onChange={(e) => updHero(i, { subtitle: e.target.value })} />
            <input className={inp} placeholder="Button text" value={h.buttonText || ""} onChange={(e) => updHero(i, { buttonText: e.target.value })} />
            <input className={inp} placeholder="Button link (/category/all)" value={h.buttonLink || ""} onChange={(e) => updHero(i, { buttonLink: e.target.value })} />
            <select className={inp} value={h.align || "left"} onChange={(e) => updHero(i, { align: e.target.value })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select>
            <label className="text-sm flex items-center gap-1"><input type="checkbox" checked={h.enabled !== false} onChange={(e) => updHero(i, { enabled: e.target.checked })} /> Show</label>
            <div className="flex gap-2 justify-end md:col-span-4">
              <button onClick={() => { if (i > 0) { const a = [...hero]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set("heroSlides", a); } }}><ArrowUp size={16} /></button>
              <button onClick={() => { if (i < hero.length - 1) { const a = [...hero]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; set("heroSlides", a); } }}><ArrowDown size={16} /></button>
              <button onClick={() => set("heroSlides", hero.filter((_, k) => k !== i))}><Trash2 size={16} className="text-[#E8583F]" /></button>
            </div>
          </div>
        ))}
        {hero.length === 0 && <p className="text-xs text-gray-400">Koi slide nahi — homepage par default banner dikhega.</p>}
      </div>

      <div className={card}>
        <h2 className="font-semibold mb-3">Themes (colour modes)</h2>
        <div className="grid md:grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs text-gray-500">Default theme (naye visitors ko ye dikhega)</label>
            <select className={inp} value={s.theme?.defaultTheme || "light"} onChange={(e) => setIn("theme", "defaultTheme", e.target.value)}>
              {THEMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm mt-5">
            <input type="checkbox" checked={s.theme?.showSwitcher !== false} onChange={(e) => setIn("theme", "showSwitcher", e.target.checked)} />
            Visitors ko theme switcher dikhao
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          {THEMES.map((t) => {
            const on = (s.theme?.enabled || THEMES).includes(t);
            return (
              <label key={t} className="flex items-center gap-1 text-sm capitalize">
                <input type="checkbox" checked={on} onChange={(e) => setIn("theme", "enabled", e.target.checked ? [...new Set([...(s.theme?.enabled || THEMES), t])] : (s.theme?.enabled || THEMES).filter((x) => x !== t))} /> {t}
              </label>
            );
          })}
        </div>
      </div>

      <div className={card}>
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Homepage Sliders / Sections</h2>
          <button onClick={() => set("homeSections", [...sections, { type: "custom", title: "New Section", style: "rail", productIds: [], enabled: true }])} className="flex items-center gap-1 text-xs bg-[#F2A93B] text-[#0A2B2C] px-3 py-1.5 rounded-full"><Plus size={14} /> Add section</button>
        </div>
        {sections.map((sec, i) => (
          <div key={i} className="border border-[#EEF0EA] rounded-lg p-3 mb-3">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 items-center">
              <select className={inp} value={sec.type} onChange={(e) => updSec(i, { type: e.target.value })}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <input className={inp} placeholder="Title" value={sec.title || ""} onChange={(e) => updSec(i, { title: e.target.value })} />
              <select className={inp} value={sec.style || "rail"} onChange={(e) => updSec(i, { style: e.target.value })}>{STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={sec.enabled !== false} onChange={(e) => updSec(i, { enabled: e.target.checked })} /> Show</label>
              <div className="flex gap-2 justify-end">
                <button onClick={() => moveSec(i, -1)}><ArrowUp size={16} /></button>
                <button onClick={() => moveSec(i, 1)}><ArrowDown size={16} /></button>
                <button onClick={() => set("homeSections", sections.filter((_, k) => k !== i))}><Trash2 size={16} className="text-[#E8583F]" /></button>
              </div>
            </div>
            {sec.type === "category" && <input className={`${inp} mt-2`} placeholder="Category ya tag ka naam" value={sec.categoryName || ""} onChange={(e) => updSec(i, { categoryName: e.target.value })} />}
            {sec.type === "custom" && <div className="mt-2"><ProductPicker selectedIds={sec.productIds || []} onChange={(ids) => updSec(i, { productIds: ids })} /></div>}
          </div>
        ))}
        <p className="text-xs text-gray-400">Hero banner slides Settings page me hain. Yahan product sliders ki style, order aur products control hote hain.</p>
      </div>

      <div className={card}>
        <h2 className="font-semibold mb-3">B2B Options</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <div><label className="text-xs text-gray-500">Minimum order value ₹ (0 = no minimum)</label><input type="number" min="0" className={inp} value={s.b2b?.minOrderValue ?? 0} onChange={(e) => setIn("b2b", "minOrderValue", Number(e.target.value))} /></div>
          <div><label className="text-xs text-gray-500">Price note</label><input className={inp} value={s.b2b?.priceNote || ""} onChange={(e) => setIn("b2b", "priceNote", e.target.value)} /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.b2b?.showTrustStrip !== false} onChange={(e) => setIn("b2b", "showTrustStrip", e.target.checked)} /> Trust strip (Bulk price / Customization / Dispatch)</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.b2b?.showQuoteBanner !== false} onChange={(e) => setIn("b2b", "showQuoteBanner", e.target.checked)} /> "Get Bulk Quote" banner</label>
        </div>
      </div>

      <div className={card}>
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-semibold">Homepage Reviews / Testimonials</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.testimonials?.show !== false} onChange={(e) => setIn("testimonials", "show", e.target.checked)} /> Section dikhao</label>
        </div>
        <input className={`${inp} mb-3`} value={s.testimonials?.title || ""} onChange={(e) => setIn("testimonials", "title", e.target.value)} placeholder="Section title" />
        {items.map((r, i) => (
          <div key={i} className="grid grid-cols-2 md:grid-cols-6 gap-2 mb-2 items-start">
            <input className={inp} placeholder="Name" value={r.name} onChange={(e) => updT(i, { name: e.target.value })} />
            <input className={inp} placeholder="Company, City" value={r.company} onChange={(e) => updT(i, { company: e.target.value })} />
            <textarea className={`${inp} md:col-span-2`} rows={2} placeholder="Review" value={r.text} onChange={(e) => updT(i, { text: e.target.value })} />
            <input type="number" min="1" max="5" className={inp} value={r.rating} onChange={(e) => updT(i, { rating: Number(e.target.value) })} />
            <div className="flex items-center gap-3">
              <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={r.visible !== false} onChange={(e) => updT(i, { visible: e.target.checked })} /> Show</label>
              <button onClick={() => setIn("testimonials", "items", items.filter((_, k) => k !== i))}><Trash2 size={16} className="text-[#E8583F]" /></button>
            </div>
          </div>
        ))}
        <button onClick={() => setIn("testimonials", "items", [...items, { name: "", company: "", text: "", rating: 5, visible: true }])} className="flex items-center gap-1 text-xs bg-[#F2A93B] text-[#0A2B2C] px-3 py-1.5 rounded-full"><Plus size={14} /> Add review</button>
        <label className="flex items-center gap-2 text-sm mt-4"><input type="checkbox" checked={s.showReviews !== false} onChange={(e) => set("showReviews", e.target.checked)} /> Product pages par customer reviews dikhao (har review ko hide karna: Admin &gt; Reviews)</label>
      </div>
    </AdminShell>
  );
}
