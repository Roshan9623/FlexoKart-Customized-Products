"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Palette, Upload, X, Check } from "lucide-react";

// Renders the owner-defined customization fields of a product.
// values: { [fieldKey]: string | string[] }  -  parent owns the state.
export default function CustomizationForm({ config, values, onChange, unit = "pcs" }) {
  const [uploading, setUploading] = useState("");
  if (!config?.enabled || !(config.fields || []).length) return null;

  const set = (key, v) => onChange({ ...values, [key]: v });

  const upload = async (f, file) => {
    if (!file) return;
    setUploading(f.key);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const d = await (await fetch("/api/customization/upload", { method: "POST", body: fd })).json();
      if (d.url) set(f.key, d.url);
      else toast.error(d.error || "Upload fail");
    } catch {
      toast.error("Upload fail ho gaya");
    } finally {
      setUploading("");
    }
  };

  const priceTag = (add, mode) =>
    add > 0 ? <span className="text-[11px] font-semibold text-[var(--success)]"> +₹{add}{mode === "flat" ? " once" : `/${unit}`}</span> : null;

  return (
    <div className="rounded-3xl border border-[var(--pine)]/25 bg-[color-mix(in_srgb,var(--pine)_5%,var(--card))] p-5 md:p-6 reveal-in">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-9 h-9 rounded-xl btn-primary flex items-center justify-center"><Palette size={18} /></span>
        <h3 className="font-display text-lg font-bold">{config.title || "Customize your product"}</h3>
      </div>
      {config.note && <p className="text-xs text-[var(--muted)] mb-4">{config.note}</p>}

      <div className="flex flex-col gap-5 mt-3">
        {config.fields.map((f) => {
          const v = values[f.key];
          return (
            <div key={f.key}>
              <label className="text-sm font-semibold flex items-center gap-1">
                {f.label}{f.required && <span className="text-[var(--coral)]">*</span>}
                {["text", "textarea", "number", "date", "image"].includes(f.type) && priceTag(f.priceAdd, f.priceMode)}
              </label>
              {f.helpText && <p className="text-xs text-[var(--muted)] mb-1.5">{f.helpText}</p>}

              {f.type === "text" && (
                <div>
                  <input value={v || ""} maxLength={f.maxLength || 150} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)}
                    className="w-full border border-[var(--line)] bg-[var(--card)] rounded-xl px-4 py-2.5 mt-1" />
                  {f.maxLength > 0 && <p className="text-[11px] text-[var(--muted)] text-right mt-0.5">{(v || "").length}/{f.maxLength}</p>}
                </div>
              )}
              {f.type === "textarea" && (
                <div>
                  <textarea rows={3} value={v || ""} maxLength={f.maxLength || 1000} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)}
                    className="w-full border border-[var(--line)] bg-[var(--card)] rounded-xl px-4 py-2.5 mt-1" />
                  {f.maxLength > 0 && <p className="text-[11px] text-[var(--muted)] text-right">{(v || "").length}/{f.maxLength}</p>}
                </div>
              )}
              {f.type === "number" && (
                <input type="number" value={v || ""} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)}
                  className="w-full border border-[var(--line)] bg-[var(--card)] rounded-xl px-4 py-2.5 mt-1" />
              )}
              {f.type === "date" && (
                <input type="date" value={v || ""} onChange={(e) => set(f.key, e.target.value)}
                  className="border border-[var(--line)] bg-[var(--card)] rounded-xl px-4 py-2.5 mt-1" />
              )}

              {f.type === "select" && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {f.options.map((o) => {
                    const on = v === o.label;
                    return (
                      <button type="button" key={o.label} onClick={() => set(f.key, on && !f.required ? "" : o.label)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm transition-all ${on ? "border-[var(--pine)] bg-[var(--pine)] text-white shadow-soft" : "border-[var(--line)] bg-[var(--card)] hover:border-[var(--pine)]"}`}>
                        {o.color && o.color !== "#ffffff" && <span className="w-4 h-4 rounded-full border border-black/20" style={{ background: o.color }} />}
                        {o.label}
                        {o.priceAdd > 0 && <span className={`text-[11px] font-semibold ${on ? "text-white/90" : "text-[var(--success)]"}`}>+₹{o.priceAdd}{o.priceMode === "flat" ? "" : ""}</span>}
                        {on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {f.type === "multiselect" && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {f.options.map((o) => {
                    const arr = Array.isArray(v) ? v : [];
                    const on = arr.includes(o.label);
                    const full = f.maxSelect > 0 && arr.length >= f.maxSelect && !on;
                    return (
                      <button type="button" key={o.label} disabled={full}
                        onClick={() => set(f.key, on ? arr.filter((x) => x !== o.label) : [...arr, o.label])}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm transition-all disabled:opacity-40 ${on ? "border-[var(--pine)] bg-[var(--pine)] text-white shadow-soft" : "border-[var(--line)] bg-[var(--card)] hover:border-[var(--pine)]"}`}>
                        {o.label}
                        {o.priceAdd > 0 && <span className={`text-[11px] font-semibold ${on ? "text-white/90" : "text-[var(--success)]"}`}>+₹{o.priceAdd}</span>}
                        {on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {f.type === "image" && (
                <div className="mt-2">
                  {v ? (
                    <div className="flex items-center gap-3 bg-[var(--card)] border border-[var(--line)] rounded-xl p-2 w-fit">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={v} alt="" className="w-14 h-14 object-cover rounded-lg bg-[var(--paper)]" onError={(e) => (e.currentTarget.style.display = "none")} />
                      <span className="text-sm text-[var(--success)] font-medium flex items-center gap-1"><Check size={14} /> Uploaded</span>
                      <button type="button" onClick={() => set(f.key, "")} className="p-1.5 hover:text-[var(--coral)]"><X size={16} /></button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 border-2 border-dashed border-[var(--pine)]/40 rounded-2xl px-4 py-5 cursor-pointer hover:bg-[var(--pine)]/5 transition-colors text-sm text-[var(--pine)] font-medium">
                      <Upload size={18} /> {uploading === f.key ? "Uploading..." : "Photo / logo upload karein"}
                      <input type="file" accept="image/*,application/pdf" className="hidden" disabled={uploading === f.key}
                        onChange={(e) => { upload(f, e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
