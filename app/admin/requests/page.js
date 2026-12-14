"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState([]);
  const router = useRouter();

  const load = async () => {
    const res = await fetch("/api/admin/requests");
    if (res.status === 401) return router.push("/admin/login");
    const data = await res.json();
    setRequests(data.requests || []);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    await fetch(`/api/admin/requests/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Product Requests</h1>
      <div className="flex flex-col gap-3">
        {requests.map((r) => (
          <div key={r._id} className="bg-white border border-[#DDE2D8] rounded-xl p-4 flex justify-between gap-3">
            <div>
              <p className="font-semibold">{r.productName}</p>
              <p className="text-sm text-gray-600">{r.details}</p>
              <p className="text-xs text-gray-400 mt-1">{r.name} · {r.phone}</p>
            </div>
            <select
              value={r.status}
              onChange={(e) => updateStatus(r._id, e.target.value)}
              className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm h-fit"
            >
              <option value="new">New</option>
              <option value="seen">Seen</option>
              <option value="added">Added to Store</option>
            </select>
          </div>
        ))}
        {requests.length === 0 && <p className="text-center text-gray-400 py-10">Koi product request nahi hai.</p>}
      </div>
    </AdminShell>
  );
}
