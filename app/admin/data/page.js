"use client";

import { useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import toast from "react-hot-toast";
import { Download, Upload } from "lucide-react";

const ITEMS = [
  ["products", "Products"], ["orders", "Orders"], ["customers", "Customers"], ["coupons", "Coupons"],
  ["reviews", "Reviews"], ["quotes", "Quote Requests"], ["abandoned", "Abandoned Checkouts"],
  ["requests", "Product Requests"], ["feedback", "Feedback"], ["settings", "Site Settings"],
];

export default function DataPage() {
  const [busy, setBusy] = useState("");
  const [report, setReport] = useState(null);

  const upload = async (key, file) => {
    if (!file) return;
    setBusy(key);
    setReport(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/admin/data/${key}`, { method: "POST", body: fd });
      const data = await res.json();
      if (data.error) toast.error(data.error);
      else { setReport(data.result); toast.success("Import complete"); }
    } finally { setBusy(""); }
  };

  const Row = ({ k, label }) => (
    <div className="flex flex-wrap items-center gap-2 py-3 border-b border-[#EEF0EA]">
      <span className="font-medium w-44">{label}</span>
      {["xlsx", "csv", "json"].map((f) => (
        <a key={f} href={`/api/admin/data/${k}?format=${f}`} className="flex items-center gap-1 text-xs border border-[#DDE2D8] rounded-full px-3 py-1.5 hover:bg-[#F5F6F1]">
          <Download size={12} /> {f.toUpperCase()}
        </a>
      ))}
      <label className="flex items-center gap-1 text-xs bg-[#0F3D3E] text-white rounded-full px-3 py-1.5 cursor-pointer ml-auto">
        <Upload size={12} /> {busy === k ? "Importing..." : "Import"}
        <input type="file" accept=".json,.csv,.xlsx" className="hidden" onChange={(e) => { upload(k, e.target.files?.[0]); e.target.value = ""; }} />
      </label>
    </div>
  );

  return (
    <AdminShell>
      <h1 className="font-display text-2xl mb-2">Import / Export</h1>
      <p className="text-sm text-gray-500 mb-6">Har data Excel, CSV ya JSON me export karein. Import me pehle se maujood rows (slug/order no./phone/code ya ID se) update hongi, baaki nayi add hongi.</p>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 mb-6">
        <h2 className="font-semibold mb-1">Full Backup (sab kuch ek file me)</h2>
        <div className="flex flex-wrap gap-2 mt-2">
          <a href="/api/admin/data/all?format=json" className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1.5">Download JSON</a>
          <a href="/api/admin/data/all?format=xlsx" className="text-xs border border-[#DDE2D8] rounded-full px-3 py-1.5">Download Excel (multi-sheet)</a>
          <label className="text-xs bg-[#0F3D3E] text-white rounded-full px-3 py-1.5 cursor-pointer">
            {busy === "all" ? "Restoring..." : "Restore from file"}
            <input type="file" accept=".json,.xlsx" className="hidden" onChange={(e) => { upload("all", e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
      </div>

      <div className="bg-white border border-[#DDE2D8] rounded-xl p-5">
        {ITEMS.map(([k, l]) => <Row key={k} k={k} label={l} />)}
      </div>

      {report && (
        <div className="bg-white border border-[#DDE2D8] rounded-xl p-5 mt-6 text-sm">
          <h3 className="font-semibold mb-2">Import report</h3>
          {Object.entries(report).map(([k, r]) => (
            <div key={k} className="mb-2">
              <strong>{k}</strong>: {r.added} added, {r.updated} updated, {r.failed} failed
              {r.errors?.map((e, i) => <p key={i} className="text-xs text-[#E8583F]">{e}</p>)}
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
