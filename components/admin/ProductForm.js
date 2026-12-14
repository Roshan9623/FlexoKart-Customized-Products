"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Plus, Trash2, Upload, X } from "lucide-react";
import CustomizationBuilder from "./CustomizationBuilder";
import { UNIT_OPTIONS } from "@/lib/customization";

const empty = {
  title: "",
  slug: "",
  category: "",
  tags: "",
  images: [],
  description: "",
  price: "",
  compareAtPrice: "",
  sku: "",
  stock: 100,
  status: "active",
  featured: false,
  ratingEnabled: true,
  ratingBaseValue: 4.5,
  ratingBaseCount: 0,
  comboTiers: [],
  moq: 1,
  qtyStep: 1,
  unitLabel: "pcs",
  bulkTiers: [],
  customization: { enabled: false, title: "Customize your product", note: "", fields: [] },
  leadTimeDays: 0,
  quoteOnly: false,
  brand: "",
  costPrice: 0,
  lowStockThreshold: 0,
  countdown: [],
  productType: "physical",
  digitalFileUrl: "",
  prepaidDiscountEligible: true,
  partialPaymentEligible: true,
  badges: { freeShipping: true, cod: true, securePayment: true, returnPolicy: true },
};

export default function ProductForm({ initial, productId }) {
  const [form, setForm] = useState(() => ({
    ...empty,
    ...initial,
    customization: { ...empty.customization, ...(initial?.customization || {}) },
    tags: initial?.tags?.join(", ") || "",
    images: initial?.images || [],
    ratingBaseValue: initial?.ratingBaseValue ?? 4.5,
    ratingBaseCount: initial?.ratingBaseCount ?? 0,
  }));
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const addImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    set("images", [...form.images, imageUrlInput.trim()]);
    setImageUrlInput("");
  };

  const removeImage = (i) => set("images", form.images.filter((_, idx) => idx !== i));

  const uploadImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else set("images", [...form.images, data.url]);
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const uploadDigitalFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        set("digitalFileUrl", data.url);
        toast.success("File upload ho gayi!");
      }
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  };

  const addCombo = () =>
    set("comboTiers", [...form.comboTiers, { quantity: 2, totalPrice: 0, label: "" }]);
  const updateCombo = (i, key, val) => {
    const list = [...form.comboTiers];
    list[i] = { ...list[i], [key]: val };
    set("comboTiers", list);
  };
  const removeCombo = (i) => set("comboTiers", form.comboTiers.filter((_, idx) => idx !== i));

  const addBulk = () => set("bulkTiers", [...form.bulkTiers, { minQty: 10, unitPrice: "", label: "" }]);
  const updateBulk = (i, key, val) => {
    const list = [...form.bulkTiers];
    list[i] = { ...list[i], [key]: val };
    set("bulkTiers", list);
  };
  const removeBulk = (i) => set("bulkTiers", form.bulkTiers.filter((_, idx) => idx !== i));

  const addCountdown = () =>
    set("countdown", [...form.countdown, { enabled: true, endsAt: "", label: "Deal ends in" }]);
  const updateCountdown = (i, key, val) => {
    const list = [...form.countdown];
    list[i] = { ...list[i], [key]: val };
    set("countdown", list);
  };
  const removeCountdown = (i) => set("countdown", form.countdown.filter((_, idx) => idx !== i));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
      stock: Number(form.stock),
      ratingBaseValue: Number(form.ratingBaseValue),
      ratingBaseCount: Number(form.ratingBaseCount),
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      moq: Math.max(0.001, Number(form.moq) || 1),
      qtyStep: Math.max(0.001, Number(form.qtyStep) || 1),
      customization: form.customization,
      leadTimeDays: Number(form.leadTimeDays) || 0,
      costPrice: Number(form.costPrice) || 0,
      lowStockThreshold: Number(form.lowStockThreshold) || 0,
      bulkTiers: form.bulkTiers
        .filter((b) => b.minQty && b.unitPrice !== "")
        .map((b) => ({ minQty: Number(b.minQty), unitPrice: Number(b.unitPrice), label: b.label || "" })),
      comboTiers: form.comboTiers.map((c) => ({
        quantity: Number(c.quantity),
        totalPrice: Number(c.totalPrice),
        label: c.label,
      })),
    };
    try {
      const url = productId ? `/api/admin/products/${productId}` : "/api/admin/products";
      const method = productId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success("Product save ho gaya!");
        router.push("/admin/products");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 max-w-3xl">
      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <h2 className="font-semibold">Basic Info</h2>
        <input required placeholder="Product Title" value={form.title} onChange={(e) => set("title", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <input placeholder="Slug (auto-generated if blank)" value={form.slug} onChange={(e) => set("slug", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <div className="grid grid-cols-2 gap-3">
          <input required placeholder="Category" value={form.category} onChange={(e) => set("category", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
          <input placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => set("tags", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        </div>
        <textarea placeholder="Description (HTML allowed)" value={form.description} onChange={(e) => set("description", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 min-h-[120px]" />

        <div>
          <label className="text-xs text-gray-500 block mb-2">Product Images</label>
          {form.images.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {form.images.map((img, i) => (
                <div key={i} className="relative w-20 h-20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="w-full h-full object-cover rounded-lg border border-[#DDE2D8]" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -top-2 -right-2 bg-[#E8583F] text-white rounded-full w-5 h-5 flex items-center justify-center"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              placeholder="Paste image URL"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              className="border border-[#DDE2D8] rounded-lg px-3 py-2 text-sm flex-1 min-w-[180px]"
            />
            <button type="button" onClick={addImageUrl} className="text-sm bg-[#0F3D3E] text-white px-4 rounded-lg">
              Add URL
            </button>
            <label className="flex items-center gap-2 border border-[#DDE2D8] bg-white px-4 py-2 rounded-lg text-sm cursor-pointer">
              <Upload size={14} /> {uploadingImage ? "Uploading..." : "Upload File"}
              <input type="file" accept="image/*" className="hidden" onChange={uploadImageFile} disabled={uploadingImage} />
            </label>
          </div>
          <p className="text-xs text-gray-400 mt-1">Uploaded files max 4MB. Bigger images ke liye URL paste karein.</p>
        </div>
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <h2 className="font-semibold">Product Type</h2>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={form.productType === "physical"} onChange={() => set("productType", "physical")} />
            Physical (shipped)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={form.productType === "digital"}
              onChange={() => {
                set("productType", "digital");
                set("badges", { ...form.badges, freeShipping: false, cod: false });
              }}
            />
            Digital (ebook / downloadable)
          </label>
        </div>
        {form.productType === "digital" && (
          <div>
            <label className="text-xs text-gray-500 block mb-2">
              Digital File — customer isko order complete hone ke baad download kar payega
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                placeholder="Paste file URL (Google Drive, Dropbox link, etc.)"
                value={form.digitalFileUrl}
                onChange={(e) => set("digitalFileUrl", e.target.value)}
                className="border border-[#DDE2D8] rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px]"
              />
              <label className="flex items-center gap-2 border border-[#DDE2D8] bg-white px-4 py-2 rounded-lg text-sm cursor-pointer">
                <Upload size={14} /> {uploadingFile ? "Uploading..." : "Upload File"}
                <input type="file" className="hidden" onChange={uploadDigitalFile} disabled={uploadingFile} />
              </label>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Uploaded files max 4MB — bade ebooks (PDF) ke liye Google Drive/Dropbox share link paste karna behtar hai.
            </p>
            <p className="text-xs text-amber-600 mt-1">
              Digital products checkout par shipping address nahi maangte, email zaroori hota hai, aur COD available nahi hota.
            </p>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <h2 className="font-semibold">Pricing & Stock</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">Selling Price (₹)</label>
            <input required type="number" value={form.price} onChange={(e) => set("price", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500">Compare-at / MRP (₹) — optional, shows % off</label>
            <input type="number" value={form.compareAtPrice} onChange={(e) => set("compareAtPrice", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500">SKU</label>
            <input value={form.sku} onChange={(e) => set("sku", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" />
          </div>
          {form.productType === "physical" && (
            <div>
              <label className="text-xs text-gray-500">Stock Quantity</label>
              <input type="number" value={form.stock} onChange={(e) => set("stock", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" />
            </div>
          )}
        </div>
        <div className="flex items-center gap-6 flex-wrap">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.status === "active"} onChange={(e) => set("status", e.target.checked ? "active" : "draft")} />
            Published (visible on site)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
            Featured on homepage
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.prepaidDiscountEligible} onChange={(e) => set("prepaidDiscountEligible", e.target.checked)} />
            Eligible for prepaid discount
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.partialPaymentEligible !== false} onChange={(e) => set("partialPaymentEligible", e.target.checked)} />
            Eligible for partial payment (advance + COD)
          </label>
        </div>
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <h2 className="font-semibold">Rating</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.ratingEnabled} onChange={(e) => set("ratingEnabled", e.target.checked)} />
          Show star rating on this product
        </label>
        {form.ratingEnabled && (
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <div>
              <label className="text-xs text-gray-500">Base Rating (1-5 stars)</label>
              <input type="number" step="0.1" min="0" max="5" value={form.ratingBaseValue} onChange={(e) => set("ratingBaseValue", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Base Review Count</label>
              <input type="number" min="0" value={form.ratingBaseCount} onChange={(e) => set("ratingBaseCount", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" />
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400">
          Real customer reviews jab aayenge, wo is base rating ke saath blend ho jayenge — is se koi
          nayi review overwrite nahi hogi.
        </p>
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <h2 className="font-semibold">B2B / Wholesale Settings</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="col-span-2 md:col-span-4 bg-[#F5F6F1] rounded-lg p-3">
            <label className="text-xs text-gray-500">Ye product kis unit me bikta hai? (Sattu = kg, Duffle bag = pcs)</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {UNIT_OPTIONS.map((u) => (
                <button type="button" key={u} onClick={() => { set("unitLabel", u); if (["kg", "litre"].includes(u) && Number(form.qtyStep) === 1) set("qtyStep", 0.5); if (!["kg", "litre"].includes(u) && Number(form.qtyStep) === 0.5) set("qtyStep", 1); }}
                  className={`px-3 py-1.5 rounded-full text-sm border ${form.unitLabel === u ? "bg-[#0F3D3E] text-white border-[#0F3D3E]" : "bg-white border-[#DDE2D8]"}`}>{u}</button>
              ))}
              <input value={UNIT_OPTIONS.includes(form.unitLabel) ? "" : form.unitLabel} placeholder="ya apna unit likho" onChange={(e) => set("unitLabel", e.target.value || "pcs")} className="border border-[#DDE2D8] rounded-full px-3 py-1.5 text-sm bg-white w-40" />
            </div>
            <p className="text-xs text-gray-500 mt-1">Selected: <strong>{form.unitLabel}</strong>. Price "₹ per {form.unitLabel}" dikhega. kg/litre me 0.5 jaisi quantity bhi allow hoti hai (Qty step badal sakte ho).</p>
          </div>
          <div><label className="text-xs text-gray-500">MOQ (min order, {form.unitLabel})</label>
            <input type="number" min="0.001" step="any" value={form.moq} onChange={(e) => set("moq", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-xs text-gray-500">Qty step (multiples of)</label>
            <input type="number" min="0.001" step="any" value={form.qtyStep} onChange={(e) => set("qtyStep", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-xs text-gray-500">Dispatch time (days)</label>
            <input type="number" min="0" value={form.leadTimeDays} onChange={(e) => set("leadTimeDays", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-xs text-gray-500">Cost price ₹ (sirf aapko dikhega)</label>
            <input type="number" min="0" value={form.costPrice} onChange={(e) => set("costPrice", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" /></div>
          <div><label className="text-xs text-gray-500">Low-stock alert (0 = site default)</label>
            <input type="number" min="0" value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" /></div>
          <div className="col-span-2"><label className="text-xs text-gray-500">Brand</label>
            <input value={form.brand} onChange={(e) => set("brand", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-3 py-2 w-full" /></div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.quoteOnly} onChange={(e) => set("quoteOnly", e.target.checked)} />
          Sirf "Get Quote" dikhao (Add to Cart band)
        </label>
        <div className="flex justify-between items-center mt-2">
          <h3 className="text-sm font-medium">Bulk Price Tiers (jitna zyada qty, utna sasta unit price)</h3>
          <button type="button" onClick={addBulk} className="flex items-center gap-1 text-xs bg-[#F2A93B] text-[#0A2B2C] px-3 py-1.5 rounded-full"><Plus size={14} /> Add Tier</button>
        </div>
        {form.bulkTiers.length === 0 && <p className="text-xs text-gray-400">Koi bulk tier nahi. Example: 50+ pcs = ₹90 per unit.</p>}
        {form.bulkTiers.map((b, i) => (
          <div key={i} className="grid grid-cols-4 gap-2 items-center">
            <input type="number" placeholder="Min qty" value={b.minQty} onChange={(e) => updateBulk(i, "minQty", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <input type="number" placeholder="Unit price ₹" value={b.unitPrice} onChange={(e) => updateBulk(i, "unitPrice", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <input placeholder="Label (optional)" value={b.label} onChange={(e) => updateBulk(i, "label", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <button type="button" onClick={() => removeBulk(i)}><Trash2 size={16} className="text-[#E8583F]" /></button>
          </div>
        ))}
      </div>

      <CustomizationBuilder value={form.customization} onChange={(v) => set("customization", v)} />

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold">Combo Offers (Buy More, Save More)</h2>
          <button type="button" onClick={addCombo} className="flex items-center gap-1 text-xs bg-[#F2A93B] text-[#0A2B2C] px-3 py-1.5 rounded-full">
            <Plus size={14} /> Add Tier
          </button>
        </div>
        {form.comboTiers.length === 0 && <p className="text-xs text-gray-400">Koi combo offer set nahi hai.</p>}
        {form.comboTiers.map((c, i) => (
          <div key={i} className="grid grid-cols-4 gap-2 items-center">
            <input type="number" placeholder="Qty" value={c.quantity} onChange={(e) => updateCombo(i, "quantity", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <input type="number" placeholder="Total ₹" value={c.totalPrice} onChange={(e) => updateCombo(i, "totalPrice", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <input placeholder="Label (optional)" value={c.label} onChange={(e) => updateCombo(i, "label", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <button type="button" onClick={() => removeCombo(i)}><Trash2 size={16} className="text-[#E8583F]" /></button>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold">Countdown Timers</h2>
          <button type="button" onClick={addCountdown} className="flex items-center gap-1 text-xs bg-[#F2A93B] text-[#0A2B2C] px-3 py-1.5 rounded-full">
            <Plus size={14} /> Add Countdown
          </button>
        </div>
        {form.countdown.length === 0 && <p className="text-xs text-gray-400">Koi countdown set nahi hai.</p>}
        {form.countdown.map((c, i) => (
          <div key={i} className="grid grid-cols-4 gap-2 items-center">
            <input placeholder="Label" value={c.label} onChange={(e) => updateCountdown(i, "label", e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm" />
            <input
              type="datetime-local"
              value={c.endsAt ? c.endsAt.slice(0, 16) : ""}
              onChange={(e) => updateCountdown(i, "endsAt", e.target.value)}
              className="border border-[#DDE2D8] rounded-lg px-2 py-1.5 text-sm col-span-2"
            />
            <button type="button" onClick={() => removeCountdown(i)}><Trash2 size={16} className="text-[#E8583F]" /></button>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 flex flex-col gap-2">
        <h2 className="font-semibold mb-2">Badges Shown on Product</h2>
        {["freeShipping", "cod", "securePayment", "returnPolicy"].map((k) => (
          <label key={k} className="flex items-center gap-2 text-sm capitalize">
            <input
              type="checkbox"
              checked={form.badges[k]}
              onChange={(e) => set("badges", { ...form.badges, [k]: e.target.checked })}
            />
            {k.replace(/([A-Z])/g, " $1")}
          </label>
        ))}
      </div>

      <button disabled={saving} className="bg-[#0F3D3E] text-white py-3 rounded-full font-medium">
        {saving ? "Saving..." : "Save Product"}
      </button>
    </form>
  );
}
