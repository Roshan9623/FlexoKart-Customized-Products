"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useSettings } from "@/context/SettingsContext";

export default function RequestQuotePage() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}

function Inner() {
  const sp = useSearchParams();
  const settings = useSettings();
  const [form, setForm] = useState({
    name: "", businessName: "", phone: "", email: "", city: "",
    productTitle: sp.get("product") || "",
    productId: sp.get("pid") || "",
    qty: sp.get("qty") || "",
    message: "",
  });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const wa = (settings?.whatsappNumber || "919315122793").replace(/\D/g, "");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/quotes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else setDone(true);
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full border border-[var(--line)] bg-[var(--card)] rounded-lg px-3 py-2 mt-1";

  if (done)
    return (
      <div className="container-gs py-16 text-center max-w-lg">
        <div className="text-5xl mb-4">✅</div>
        <h1 className="font-display text-2xl mb-2">Quote request mil gayi!</h1>
        <p className="text-gray-600 mb-6">Hamari team jaldi hi aapko call/WhatsApp karegi.</p>
        <a href={`https://wa.me/${wa}`} className="inline-block bg-[var(--success)] text-white px-6 py-3 rounded-full">WhatsApp par baat karein</a>
      </div>
    );

  return (
    <div className="container-gs py-10 max-w-2xl reveal-in">
      <h1 className="font-display text-3xl mb-2">Bulk Quote Request</h1>
      <p className="text-gray-600 mb-6">Apni requirement batayein — best wholesale rate ke saath quote bheja jayega.</p>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <div><label className="text-sm">Aapka naam *</label><input required className={input} value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="text-sm">Phone / WhatsApp *</label><input required className={input} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        <div><label className="text-sm">Business name</label><input className={input} value={form.businessName} onChange={(e) => set("businessName", e.target.value)} /></div>
        <div><label className="text-sm">Email</label><input type="email" className={input} value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
        <div><label className="text-sm">City</label><input className={input} value={form.city} onChange={(e) => set("city", e.target.value)} /></div>
        <div className="col-span-2 md:col-span-1"><label className="text-sm">Product</label><input className={input} value={form.productTitle} onChange={(e) => set("productTitle", e.target.value)} /></div>
        <div className="col-span-2 md:col-span-1"><label className="text-sm">Quantity</label><input type="number" min="0" className={input} value={form.qty} onChange={(e) => set("qty", e.target.value)} /></div>
        <div className="col-span-2"><label className="text-sm">Message / requirement</label><textarea rows={4} className={input} value={form.message} onChange={(e) => set("message", e.target.value)} /></div>
        <button disabled={busy} className="col-span-2 bg-[var(--pine)] text-white py-3 rounded-full font-medium btn-glow">{busy ? "Bhej rahe hain..." : "Quote Mangein"}</button>
      </form>
    </div>
  );
}
