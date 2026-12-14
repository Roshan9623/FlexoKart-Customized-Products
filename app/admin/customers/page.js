"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";

const TABS = [["all", "All"], ["pending", "Pending approval"], ["approved", "Approved"], ["rejected", "Rejected"]];
const inp = "border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm w-full";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const router = useRouter();

  const load = () =>
    fetch("/api/admin/customers").then(async (res) => {
      if (res.status === 401) return router.push("/admin/login");
      const data = await res.json();
      setCustomers(data.customers || []);
    });
  useEffect(() => { load(); }, []); // eslint-disable-line

  const patch = async (id, body) => {
    await fetch(`/api/admin/customers/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setCustomers((l) => l.map((c) => (c._id === id ? { ...c, ...body } : c)));
    toast.success("Updated");
  };

  const shown = useMemo(() => customers.filter((c) => {
    if (tab !== "all" && (c.approvalStatus || "approved") !== tab) return false;
    const s = q.toLowerCase();
    return !s || [c.name, c.phone, c.businessName].some((v) => String(v || "").toLowerCase().includes(s));
  }), [customers, tab, q]);

  const pending = customers.filter((c) => c.approvalStatus === "pending").length;

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-4">Customers & Buyer Approval</h1>
      <div className="flex flex-wrap gap-2 items-center mb-4">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`text-sm px-3 py-1.5 rounded-full border ${tab === k ? "bg-[#0F3D3E] text-white border-[#0F3D3E]" : "border-[#DDE2D8] bg-white"}`}>
            {l}{k === "pending" && pending > 0 ? ` (${pending})` : ""}
          </button>
        ))}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name / phone / business" className="border border-[#DDE2D8] rounded-full px-4 py-1.5 text-sm ml-auto bg-white" />
      </div>
      <p className="text-xs text-gray-500 mb-3">Buyer approval on/off: Admin &gt; Features &amp; Controls.</p>

      <div className="bg-white rounded-xl border border-[#DDE2D8] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F6F1] text-left text-gray-500">
            <tr><th className="p-3">Buyer</th><th className="p-3">Phone</th><th className="p-3">Orders</th><th className="p-3">Spent</th><th className="p-3">Status</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {shown.map((c) => {
              const st = c.approvalStatus || "approved";
              return (
                <>
                  <tr key={c._id} className="border-t border-[#EEF0EA]">
                    <td className="p-3">{c.name}<div className="text-xs text-gray-400">{c.businessName}</div></td>
                    <td className="p-3">{c.phone}</td>
                    <td className="p-3">{c.orderCount}</td>
                    <td className="p-3">₹{c.totalSpent}</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${st === "approved" ? "bg-green-100 text-green-700" : st === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>{st}</span>
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {st !== "approved" && <button onClick={() => patch(c._id, { approvalStatus: "approved" })} className="text-xs bg-[#1F8A5F] text-white rounded-full px-3 py-1 mr-1">Approve</button>}
                      {st !== "rejected" && <button onClick={() => patch(c._id, { approvalStatus: "rejected" })} className="text-xs border border-[#E8583F] text-[#E8583F] rounded-full px-3 py-1 mr-1">Reject</button>}
                      <button onClick={() => setOpen(open === c._id ? null : c._id)} className="text-xs underline">Details</button>
                    </td>
                  </tr>
                  {open === c._id && (
                    <tr key={c._id + "d"} className="bg-[#FAFBF7]">
                      <td colSpan={6} className="p-3">
                        <div className="grid md:grid-cols-4 gap-3">
                          <div><label className="text-xs text-gray-500">Credit limit ₹</label><input type="number" className={inp} defaultValue={c.creditLimit || 0} onBlur={(e) => patch(c._id, { creditLimit: e.target.value })} /></div>
                          <div><label className="text-xs text-gray-500">Credit used / outstanding ₹</label><input type="number" className={inp} defaultValue={c.creditUsed || 0} onBlur={(e) => patch(c._id, { creditUsed: e.target.value })} /></div>
                          <div><label className="text-xs text-gray-500">Business name</label><input className={inp} defaultValue={c.businessName} onBlur={(e) => patch(c._id, { businessName: e.target.value })} /></div>
                          <div className="md:col-span-3"><label className="text-xs text-gray-500">Internal note</label><input className={inp} defaultValue={c.adminNote} onBlur={(e) => patch(c._id, { adminNote: e.target.value })} /></div>
                          <div><label className="text-xs text-gray-500">Tags (comma)</label><input className={inp} defaultValue={(c.tags || []).join(", ")} onBlur={(e) => patch(c._id, { tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} /></div>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">Credit limit/used abhi record-keeping ke liye hai (checkout par auto-block nahi karta).</p>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <p className="text-center text-gray-400 py-10">Koi customer nahi mila.</p>}
      </div>
    </AdminShell>
  );
}
