"use client";

import { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";

const inp = "border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm w-20";

export default function InventoryPage() {
  const [d, setD] = useState(null);
  const [filter, setFilter] = useState("alerts");
  const [q, setQ] = useState("");
  const load = () => fetch("/api/admin/inventory").then((r) => r.json()).then(setD);
  useEffect(() => { load(); }, []);

  const patch = async (body) => {
    await fetch("/api/admin/inventory", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    toast.success("Updated");
    load();
  };

  const rows = useMemo(() => (d?.rows || []).filter((r) => {
    if (filter === "alerts" && r.state === "ok") return false;
    if (filter === "out" && r.state !== "out") return false;
    return !q || r.title.toLowerCase().includes(q.toLowerCase());
  }), [d, filter, q]);

  if (!d) return <AdminShell><p>Loading...</p></AdminShell>;
  const low = d.rows.filter((r) => r.state === "low").length;
  const out = d.rows.filter((r) => r.state === "out").length;

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-4">Inventory & Low Stock</h1>
      <div className="grid grid-cols-3 gap-3 mb-4 max-w-xl">
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-3"><p className="text-xs text-gray-500">Low stock</p><p className="text-2xl font-semibold text-[#F2A93B]">{low}</p></div>
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-3"><p className="text-xs text-gray-500">Out of stock</p><p className="text-2xl font-semibold text-[#E8583F]">{out}</p></div>
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-3"><p className="text-xs text-gray-500">Default alert at</p><p className="text-2xl font-semibold">{d.threshold}</p></div>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {[["alerts", "Low + Out"], ["out", "Out of stock"], ["all", "Sab products"]].map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`text-sm px-3 py-1.5 rounded-full border ${filter === k ? "bg-[#0F3D3E] text-white border-[#0F3D3E]" : "border-[#DDE2D8] bg-white"}`}>{l}</button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product" className="border border-[#DDE2D8] rounded-full px-4 py-1.5 text-sm ml-auto bg-white" />
      </div>
      <div className="bg-white border border-[#DDE2D8] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F6F1] text-left text-gray-500"><tr><th className="p-3">Product</th><th className="p-3">Stock</th><th className="p-3">Alert at</th><th className="p-3">Quick add</th><th className="p-3">State</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id} className="border-t border-[#EEF0EA]">
                <td className="p-3 flex items-center gap-2">{r.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.image} alt="" className="w-9 h-9 rounded object-cover" />}<span className="truncate max-w-[260px]">{r.title}</span></td>
                <td className="p-3"><input type="number" min="0" defaultValue={r.stock} className={inp} onBlur={(e) => Number(e.target.value) !== r.stock && patch({ id: r._id, stock: e.target.value })} /></td>
                <td className="p-3"><input type="number" min="0" defaultValue={r.limit} className={inp} onBlur={(e) => Number(e.target.value) !== r.limit && patch({ id: r._id, lowStockThreshold: e.target.value })} /></td>
                <td className="p-3 whitespace-nowrap">{[10, 50, 100].map((n) => <button key={n} onClick={() => patch({ id: r._id, add: n })} className="text-xs border border-[#DDE2D8] rounded-full px-2 py-1 mr-1">+{n}</button>)}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded-full ${r.state === "out" ? "bg-red-100 text-red-700" : r.state === "low" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>{r.state}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="text-center text-gray-400 py-10">Sab theek hai, koi alert nahi 🎉</p>}
      </div>
    </AdminShell>
  );
}
