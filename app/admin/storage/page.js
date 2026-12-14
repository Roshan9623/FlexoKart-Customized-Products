"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";

const mb = (b) => (b / 1024 / 1024).toFixed(b > 1048576 * 10 ? 1 : 2);

export default function AdminStorage() {
  const [d, setD] = useState(null);
  const load = () => fetch("/api/admin/storage").then((r) => r.json()).then(setD);
  useEffect(() => { load(); }, []);

  const del = async (f) => {
    const warn = f.usedBy.length ? `\n\nDhyan: ye file ${f.usedBy.join(", ")} me use ho rahi hai. Delete karne par wahan image toot jayegi.` : "";
    if (!confirm(`"${f.name}" (${mb(f.size)} MB) delete karein?${warn}`)) return;
    await fetch(`/api/admin/storage?id=${f.id}`, { method: "DELETE" });
    toast.success("Delete ho gaya");
    load();
  };
  const post = async (body, msg) => {
    if (!confirm(msg)) return;
    const r = await (await fetch("/api/admin/storage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
    toast.success(`${r.deleted ?? 0} item delete hue`);
    load();
  };

  if (!d) return <AdminShell><p>Loading...</p></AdminShell>;
  const pct = Math.min(100, (d.usedBytes / d.limitBytes) * 100);
  const color = pct > 85 ? "#E8583F" : pct > 60 ? "#F2A93B" : "#1F8A5F";

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-6">Storage Manager</h1>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span><strong>{mb(d.usedBytes)} MB</strong> use hua / {mb(d.limitBytes)} MB</span>
          <span><strong>{mb(Math.max(0, d.limitBytes - d.usedBytes))} MB</strong> bacha hai</span>
        </div>
        <div className="h-4 bg-[#EEF0EA] rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: color }} />
        </div>
        <p className="text-xs text-gray-500 mt-2">Uploaded files: {mb(d.mediaBytes)} MB · Limit badalne ke liye Vercel env <code>STORAGE_LIMIT_MB</code> set karein (Atlas free = 512).</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-5">
          <h2 className="font-semibold mb-3">Kaun kitni MB le raha hai (collections)</h2>
          {d.collections.map((c) => (
            <div key={c.name} className="flex justify-between text-sm py-1.5 border-b border-[#EEF0EA]">
              <span>{c.name} <span className="text-gray-400">({c.count})</span></span>
              <strong>{mb(c.bytes)} MB</strong>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={() => post({ action: "purge_visits", days: 30 }, "30 din se purane visit records delete karein?")} className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1.5">Purane visits delete (30+ din)</button>
            <button onClick={() => post({ action: "delete_unused" }, "Wo saari uploaded files delete hongi jo kahin use nahi ho rahi. Continue?")} className="text-xs bg-[#E8583F] text-white rounded-full px-3 py-1.5">Unused files delete</button>
          </div>
        </div>

        <div className="bg-white border border-[#DDE2D8] rounded-xl p-5">
          <h2 className="font-semibold mb-3">Uploaded files (sabse badi pehle)</h2>
          <div className="max-h-[480px] overflow-y-auto">
            {d.files.length === 0 && <p className="text-sm text-gray-400">Koi uploaded file nahi.</p>}
            {d.files.map((f) => (
              <div key={f.id} className="flex items-center gap-3 py-2 border-b border-[#EEF0EA]">
                {f.type?.startsWith("image/") && /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/media/${f.id}`} alt="" className="w-10 h-10 object-cover rounded" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">{f.name || f.id}</p>
                  <p className="text-xs text-gray-400">{f.usedBy.length ? f.usedBy.join(", ") : "Kahin use nahi ho rahi"}</p>
                </div>
                <strong className="text-sm">{mb(f.size)} MB</strong>
                <button onClick={() => del(f)}><Trash2 size={16} className="text-[#E8583F]" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
