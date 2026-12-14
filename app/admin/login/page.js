"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else {
        toast.success("Welcome back!");
        router.push("/admin/dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A2B2C]">
      <form onSubmit={submit} className="bg-white rounded-2xl p-8 w-full max-w-sm">
        <h1 className="font-display text-2xl mb-1 text-center">Flexo Kart</h1>
        <p className="text-center text-gray-500 text-sm mb-6">Admin Panel Login</p>
        <div className="flex flex-col gap-3">
          <input required type="email" placeholder="Admin Email" value={email} onChange={(e) => setEmail(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2" />
          <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2" />
          <button disabled={loading} className="bg-[#0F3D3E] text-white py-3 rounded-full font-medium mt-2">
            {loading ? "Please wait..." : "Login"}
          </button>
        </div>
      </form>
    </div>
  );
}
