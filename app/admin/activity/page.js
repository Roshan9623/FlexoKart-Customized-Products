"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";

export default function ActivityPage() {
  const [logs, setLogs] = useState(null);
  const [area, setArea] = useState("");
  const load = () => fetch(`/api/admin/activity${area ? `?area=${area}` : ""}`).then((r) => r.json()).then((d) => setLogs(d.logs || []));
  useEffect(() => { load(); }, [area]); // eslint-disable-line

  const areas = [...new Set((logs || []).map((l) => l.area))];
  const purge = async () => {
    if (!confirm("90 din se purane logs delete karein?")) return;
    const d = await (await fetch("/api/admin/activity?days=90", { method: "DELETE" })).json();
    toast.success(`${d.deleted} logs delete hue`);
    load();
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h1 className="font-display text-2xl">Admin Activity Log</h1>
        <select value={area} onChange={(e) => setArea(e.target.value)} className="border border-[#DDE2D8] rounded-lg px-2 py-1 text-sm ml-auto bg-white">
          <option value="">Saare sections</option>
          {areas.map((a) => <option key={a}>{a}</option>)}
        </select>
        <button onClick={purge} className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1.5 bg-white">Purane logs delete</button>
      </div>
      <p className="text-xs text-gray-500 mb-3">Kisne kya kab badla - owner aur staff dono ke actions yahan record hote hain. (On/off: Features & Controls)</p>
      <div className="bg-white border border-[#DDE2D8] rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#F5F6F1] text-left text-gray-500"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">Action</th><th className="p-3">Section</th><th className="p-3">Item</th><th className="p-3">IP</th></tr></thead>
          <tbody>
            {logs?.map((l) => (
              <tr key={l._id} className="border-t border-[#EEF0EA]">
                <td className="p-3 whitespace-nowrap">{new Date(l.createdAt).toLocaleString("en-IN")}</td>
                <td className="p-3">{l.actorName}{l.isOwner && <span className="ml-1 text-[10px] bg-[#0F3D3E] text-white rounded px-1">owner</span>}<div className="text-xs text-gray-400">{l.actorEmail}</div></td>
                <td className="p-3">{l.action}</td>
                <td className="p-3">{l.area}</td>
                <td className="p-3 text-xs text-gray-500 max-w-[220px] truncate">{l.targetId || l.path}</td>
                <td className="p-3 text-xs text-gray-400">{l.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs?.length === 0 && <p className="text-center text-gray-400 py-10">Abhi koi activity nahi.</p>}
      </div>
    </AdminShell>
  );
}
