"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";

export default function SignupPage() {
  const [form, setForm] = useState({ name: "", phone: "", password: "", businessName: "" });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success(data.pendingApproval ? "Account ban gaya! Approval ke baad aap order kar payenge." : "Account ban gaya!");
        router.push("/account/orders");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-gs py-16 max-w-sm mx-auto">
      <h1 className="font-display text-2xl mb-6 text-center">Create Account</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input placeholder="Business / Company name (optional)" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <button disabled={loading} className="bg-[var(--pine)] text-white py-3 rounded-full font-medium">
          {loading ? "Please wait..." : "Sign Up"}
        </button>
      </form>
      <p className="text-sm text-center mt-4 text-gray-500">
        Account hai? <Link href="/login" className="text-[var(--pine)] underline">Login</Link>
      </p>
    </div>
  );
}
