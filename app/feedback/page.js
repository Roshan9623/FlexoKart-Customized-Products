"use client";
import { useState } from "react";
import toast from "react-hot-toast";

export default function FeedbackPage() {
  const [form, setForm] = useState({ name: "", phone: "", message: "", rating: 5 });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        setDone(true);
        toast.success("Feedback bhej diya, dhanyavaad!");
      }
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="container-gs py-20 text-center max-w-md mx-auto">
        <h1 className="font-display text-2xl mb-3">Dhanyavaad! 🙏</h1>
        <p className="text-gray-600">Aapka feedback hume behtar banane me madad karega.</p>
      </div>
    );
  }

  return (
    <div className="container-gs py-12 max-w-md mx-auto">
      <h1 className="font-display text-2xl mb-2">Feedback Dein</h1>
      <p className="text-gray-500 text-sm mb-6">Aapka experience kaisa raha? Hume zaroor batayein.</p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Aapka naam" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input placeholder="Phone / Email (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <select value={form.rating} onChange={(e) => setForm({ ...form, rating: +e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2">
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Star{n > 1 ? "s" : ""}</option>)}
        </select>
        <textarea required placeholder="Apna feedback likhein..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2 min-h-[120px]" />
        <button disabled={loading} className="bg-[var(--pine)] text-white py-3 rounded-full font-medium">
          {loading ? "Bhej rahe hain..." : "Feedback Bhejein"}
        </button>
      </form>
    </div>
  );
}
