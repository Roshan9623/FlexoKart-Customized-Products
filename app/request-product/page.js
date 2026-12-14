"use client";
import { useState } from "react";
import toast from "react-hot-toast";

export default function RequestProductPage() {
  const [form, setForm] = useState({ name: "", phone: "", productName: "", details: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        setDone(true);
        toast.success("Request bhej di gayi!");
      }
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="container-gs py-20 text-center max-w-md mx-auto">
        <h1 className="font-display text-2xl mb-3">Dhanyavaad!</h1>
        <p className="text-gray-600">Aapki request mil gayi hai. Hum jald hi is product ko store me laane ki koshish karenge.</p>
      </div>
    );
  }

  return (
    <div className="container-gs py-12 max-w-md mx-auto">
      <h1 className="font-display text-2xl mb-2">Request a New Product</h1>
      <p className="text-gray-500 text-sm mb-6">Koi product nahi mil raha? Hume batayein, hum use store me laane ki koshish karenge.</p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Aapka naam" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input required placeholder="Product ka naam" value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <textarea placeholder="Aur details (optional)" value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2 min-h-[100px]" />
        <button disabled={loading} className="bg-[var(--pine)] text-white py-3 rounded-full font-medium">
          {loading ? "Bhej rahe hain..." : "Request Bhejein"}
        </button>
      </form>
    </div>
  );
}
