"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success("Login ho gaya!");
        router.push("/account/orders");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-gs py-16 max-w-sm mx-auto">
      <h1 className="font-display text-2xl mb-6 text-center">Login</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input required placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="border border-[var(--line)] rounded-lg px-3 py-2" />
        <button disabled={loading} className="bg-[var(--pine)] text-white py-3 rounded-full font-medium">
          {loading ? "Please wait..." : "Login"}
        </button>
      </form>
      <p className="text-sm text-center mt-4 text-gray-500">
        Naya account? <Link href="/signup" className="text-[var(--pine)] underline">Sign up</Link>
      </p>
      <p className="text-xs text-center mt-6 text-gray-400">
        Bina login ke bhi order kar sakte hain — <Link href="/category/all" className="underline">Guest Checkout</Link>
      </p>
    </div>
  );
}
