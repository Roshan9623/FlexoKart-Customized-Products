"use client";

import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { FIELD_TYPES } from "@/lib/customization";

const inp = "border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm w-full bg-white";

// quick-start fields so the owner doesn't build everything from scratch
const PRESETS = [
  { label: "Name / Text on product", f: { type: "text", label: "Name / text to print", placeholder: "e.g. Rahul Weds Priya", maxLength: 40, required: true } },
  { label: "Logo / Photo upload", f: { type: "image", label: "Upload your logo / photo", helpText: "JPG, PNG or PDF, max 3 MB", required: true, priceAdd: 0, priceMode: "flat" } },
  { label: "Colour", f: { type: "select", label: "Colour", required: true, options: [{ label: "Red", color: "#dc2626" }, { label: "Blue", color: "#2563eb" }, { label: "Black", color: "#111827" }, { label: "Green", color: "#16a34a" }] } },
  { label: "Printing type", f: { type: "select", label: "Printing type", required: true, options: [{ label: "Screen print", priceAdd: 0 }, { label: "Embroidery", priceAdd: 20 }, { label: "Laser engraving", priceAdd: 30 }] } },
  { label: "Packaging / Gift wrap", f: { type: "select", label: "Packaging", options: [{ label: "Standard", priceAdd: 0 }, { label: "Gift box", priceAdd: 25 }, { label: "Premium hamper", priceAdd: 60 }] } },
  { label: "Add-ons (multi)", f: { type: "multiselect", label: "Add-ons", options: [{ label: "Greeting card", priceAdd: 10 }, { label: "Ribbon", priceAdd: 5 }, { label: "Individual wrap", priceAdd: 8 }] } },
  { label: "Special instructions", f: { type: "textarea", label: "Special instructions", placeholder: "Koi extra requirement likhein", maxLength: 500 } },
  { label: "Delivery date needed", f: { type: "date", label: "Required by date" } },
];

const slug = (s) => String(s || "field").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "field";

export default function CustomizationBuilder({ value, onChange }) {
  const c = value || { enabled: false, title: "Customize your product", note: "", fields: [] };
  const fields = c.fields || [];
  const set = (patch) => onChange({ ...c, ...patch });
  const setField = (i, patch) => set({ fields: fields.map((f, k) => (k === i ? { ...f, ...patch } : f)) });
  const move = (i, d) => {
    const a = [...fields]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; set({ fields: a });
  };
  const addField = (f) => {
    const base = { key: "", label: "New option", type: "text", required: false, placeholder: "", helpText: "", maxLength: 0, maxSelect: 0, priceAdd: 0, priceMode: "per_unit", options: [], ...f };
    let key = slug(base.label); let n = 2;
    while (fields.some((x) => x.key === key)) key = `${slug(base.label)}_${n++}`;
    set({ fields: [...fields, { ...base, key }] });
  };
  const setOpt = (i, oi, patch) => setField(i, { options: fields[i].options.map((o, k) => (k === oi ? { ...o, ...patch } : o)) });

  return (
    <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">🎨 Customization Options (return gifts, printed items...)</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!c.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Is product par customization on karo</label>
      </div>

      {c.enabled && (
        <>
          <div className="grid md:grid-cols-2 gap-3">
            <div><label className="text-xs text-gray-500">Section title (customer ko dikhega)</label><input className={inp} value={c.title || ""} onChange={(e) => set({ title: e.target.value })} /></div>
            <div><label className="text-xs text-gray-500">Note (e.g. "Customized items non-returnable, 5-7 din extra")</label><input className={inp} value={c.note || ""} onChange={(e) => set({ note: e.target.value })} /></div>
          </div>

          <div>
            <p className="text-xs text-gray-500 mb-1">Quick add:</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => <button type="button" key={p.label} onClick={() => addField(p.f)} className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1 hover:bg-[#F5F6F1]">+ {p.label}</button>)}
              <button type="button" onClick={() => addField({})} className="text-xs bg-[#F2A93B] text-[#0A2B2C] rounded-full px-3 py-1 flex items-center gap-1"><Plus size={12} /> Custom field</button>
            </div>
          </div>

          {fields.map((f, i) => (
            <div key={f.key + i} className="border border-[#EEF0EA] rounded-lg p-3 bg-[#FAFBF7]">
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                <div className="md:col-span-2"><label className="text-xs text-gray-500">Label</label><input className={inp} value={f.label} onChange={(e) => setField(i, { label: e.target.value })} /></div>
                <div className="md:col-span-2"><label className="text-xs text-gray-500">Type</label>
                  <select className={inp} value={f.type} onChange={(e) => setField(i, { type: e.target.value })}>{FIELD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
                <label className="text-sm flex items-center gap-1 pb-2"><input type="checkbox" checked={!!f.required} onChange={(e) => setField(i, { required: e.target.checked })} /> Required</label>
                <div className="flex gap-2 justify-end pb-2">
                  <button type="button" onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
                  <button type="button" onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
                  <button type="button" onClick={() => set({ fields: fields.filter((_, k) => k !== i) })}><Trash2 size={15} className="text-[#E8583F]" /></button>
                </div>
              </div>

              {["text", "textarea", "number", "date", "image"].includes(f.type) && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-2">
                  {["text", "textarea"].includes(f.type) && <div><label className="text-xs text-gray-500">Max characters</label><input type="number" min="0" className={inp} value={f.maxLength || 0} onChange={(e) => setField(i, { maxLength: Number(e.target.value) })} /></div>}
                  {["text", "textarea", "number"].includes(f.type) && <div className="md:col-span-2"><label className="text-xs text-gray-500">Placeholder</label><input className={inp} value={f.placeholder || ""} onChange={(e) => setField(i, { placeholder: e.target.value })} /></div>}
                  <div><label className="text-xs text-gray-500">Extra charge ₹ (0 = free)</label><input type="number" min="0" className={inp} value={f.priceAdd || 0} onChange={(e) => setField(i, { priceAdd: Number(e.target.value) })} /></div>
                  <div><label className="text-xs text-gray-500">Charge type</label>
                    <select className={inp} value={f.priceMode || "per_unit"} onChange={(e) => setField(i, { priceMode: e.target.value })}><option value="per_unit">Per unit</option><option value="flat">One-time (flat)</option></select></div>
                </div>
              )}

              {["select", "multiselect"].includes(f.type) && (
                <div className="mt-2">
                  <p className="text-xs text-gray-500 mb-1">Options (price add-on ₹ aur swatch colour optional)</p>
                  {(f.options || []).map((o, oi) => (
                    <div key={oi} className="grid grid-cols-12 gap-2 mb-1 items-center">
                      <input className={`${inp} col-span-4`} placeholder="Option name" value={o.label} onChange={(e) => setOpt(i, oi, { label: e.target.value })} />
                      <input type="number" min="0" className={`${inp} col-span-2`} placeholder="+₹" value={o.priceAdd || 0} onChange={(e) => setOpt(i, oi, { priceAdd: Number(e.target.value) })} />
                      <select className={`${inp} col-span-3`} value={o.priceMode || "per_unit"} onChange={(e) => setOpt(i, oi, { priceMode: e.target.value })}><option value="per_unit">per unit</option><option value="flat">one-time</option></select>
                      <input type="color" className="col-span-2 h-8 w-full rounded border border-[#DDE2D8]" value={o.color || "#ffffff"} onChange={(e) => setOpt(i, oi, { color: e.target.value })} title="Swatch colour (optional)" />
                      <button type="button" className="col-span-1" onClick={() => setField(i, { options: f.options.filter((_, k) => k !== oi) })}><Trash2 size={14} className="text-[#E8583F]" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => setField(i, { options: [...(f.options || []), { label: "", priceAdd: 0, priceMode: "per_unit", color: "" }] })} className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1 mt-1">+ Add option</button>
                  {f.type === "multiselect" && <span className="text-xs text-gray-500 ml-3">Max select (0 = no limit): <input type="number" min="0" className="border border-[#DDE2D8] rounded px-1 w-14" value={f.maxSelect || 0} onChange={(e) => setField(i, { maxSelect: Number(e.target.value) })} /></span>}
                </div>
              )}

              <div className="mt-2"><label className="text-xs text-gray-500">Help text (optional)</label><input className={inp} value={f.helpText || ""} onChange={(e) => setField(i, { helpText: e.target.value })} /></div>
            </div>
          ))}
          {fields.length === 0 && <p className="text-xs text-gray-400">Abhi koi option nahi — upar se Quick add karein.</p>}
        </>
      )}
    </div>
  );
}
