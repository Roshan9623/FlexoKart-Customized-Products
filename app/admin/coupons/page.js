"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import AdminShell from "@/components/admin/AdminShell";
import { Plus, Trash2 } from "lucide-react";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: "", type: "percent", value: 10, minOrderAmount: 0 });
  const router = useRouter();

  const load = async () => {
    const res = await fetch("/api/admin/coupons");
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setCoupons(data.coupons || []);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data.error) toast.error(data.error);
    else {
      toast.success("Coupon ban gaya!");
      setForm({ code: "", type: "percent", value: 10, minOrderAmount: 0 });
      load();
    }
  };

  const toggleActive = async (c) => {
    await fetch(`/api/admin/coupons/${c._id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !c.active }),
    });
    load();
  };

  const remove = async (id) => {
    if (!confirm("Coupon delete karna hai?")) return;
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Coupon delete nahi ho paya, dobara try karein.");
        return;
      }
      load();
    } catch {
      toast.error("Coupon delete nahi ho paya, dobara try karein.");
    }
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Coupons</h1>

      <form onSubmit={create} className="bg-white border border-[#DDE2D8] rounded-xl p-5 grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <input required placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2">
          <option value="percent">% Percent</option>
          <option value="flat">₹ Flat</option>
        </select>
        <input type="number" placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: +e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <input type="number" placeholder="Min Order ₹" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: +e.target.value })} className="border border-[#DDE2D8] rounded-lg px-3 py-2" />
        <button className="bg-[#0F3D3E] text-white rounded-lg px-3 py-2 flex items-center justify-center gap-1">
          <Plus size={16} /> Create
        </button>
      </form>

      <div className="bg-white rounded-xl border border-[#DDE2D8] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F6F1] text-left text-gray-500">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Type</th>
              <th className="p-3">Value</th>
              <th className="p-3">Min Order</th>
              <th className="p-3">Used</th>
              <th className="p-3">Active</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c._id} className="border-t border-[#EEF0EA]">
                <td className="p-3 font-medium">{c.code}</td>
                <td className="p-3">{c.type}</td>
                <td className="p-3">{c.type === "percent" ? `${c.value}%` : `₹${c.value}`}</td>
                <td className="p-3">₹{c.minOrderAmount}</td>
                <td className="p-3">{c.usageCount}</td>
                <td className="p-3">
                  <button onClick={() => toggleActive(c)} className={`text-xs px-3 py-1 rounded-full ${c.active ? "bg-[#1F8A5F]/15 text-[#1F8A5F]" : "bg-gray-100 text-gray-500"}`}>
                    {c.active ? "Active" : "Inactive"}
                  </button>
                </td>
                <td className="p-3"><button onClick={() => remove(c._id)}><Trash2 size={16} className="text-[#E8583F]" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {coupons.length === 0 && <p className="text-center text-gray-400 py-10">Koi coupon nahi hai.</p>}
      </div>
    </AdminShell>
  );
}
